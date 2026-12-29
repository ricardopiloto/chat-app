use crate::common::{must_cookie, TestApp};
use axum::http::StatusCode;
use base64::Engine;
use chat_backend::db;
use chrono::{Duration, TimeZone, Utc};
use serde_json::json;
use uuid::Uuid;

fn b64(data: &str) -> String {
    base64::engine::general_purpose::STANDARD.encode(data.as_bytes())
}

async fn two_members(app: &TestApp, include_history: bool) -> (String, String, String) {
    let (_, _, alice) = app.register("alice", "password1", None).await;
    let alice = must_cookie(alice);
    let (_, server, _) = app
        .request(
            "POST",
            "/api/servers",
            Some(crate::common::create_server_body("Mesa")),
            Some(&alice),
        )
        .await;
    let server_id = server["id"].as_str().unwrap().to_string();
    let (_, ch, _) = app
        .request(
            "POST",
            &format!("/api/servers/{server_id}/channels"),
            Some(json!({ "name": "geral", "type": "text" })),
            Some(&alice),
        )
        .await;
    let channel_id = ch["id"].as_str().unwrap().to_string();
    let (_, inv, _) = app
        .request(
            "POST",
            &format!("/api/servers/{server_id}/invites"),
            Some(json!({ "include_history": include_history })),
            Some(&alice),
        )
        .await;
    let code = inv["code"].as_str().unwrap().to_string();
    app.request(
        "POST",
        &format!("/api/channels/{channel_id}/messages"),
        Some(json!({ "content_ciphertext": b64("secret-hello") })),
        Some(&alice),
    )
    .await;
    let (_, _, bob) = app.register("bob", "password1", Some(&code)).await;
    (alice, must_cookie(bob), channel_id)
}

#[tokio::test]
async fn history_hidden_when_invite_excludes_it() {
    let app = TestApp::new().await;
    let (_alice, bob, channel_id) = two_members(&app, false).await;
    let (status, list, _) = app
        .request(
            "GET",
            &format!("/api/channels/{channel_id}/messages"),
            None,
            Some(&bob),
        )
        .await;
    assert_eq!(status, StatusCode::OK, "{list}");
    assert!(list.as_array().unwrap().is_empty());
}

#[tokio::test]
async fn history_visible_when_invite_includes_it() {
    let app = TestApp::new().await;
    let (_alice, bob, channel_id) = two_members(&app, true).await;
    let (status, list, _) = app
        .request(
            "GET",
            &format!("/api/channels/{channel_id}/messages"),
            None,
            Some(&bob),
        )
        .await;
    assert_eq!(status, StatusCode::OK, "{list}");
    assert_eq!(list.as_array().unwrap().len(), 1);
}

#[tokio::test]
async fn outsider_history_is_forbidden_missing_channel_stays_not_found() {
    let app = TestApp::new().await;
    let (alice, _bob, channel_id) = two_members(&app, true).await;

    let (status, _, _) = app
        .request(
            "GET",
            &format!("/api/channels/{channel_id}/messages"),
            None,
            None,
        )
        .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    let missing = "00000000-0000-0000-0000-000000000000";
    let (status, _, _) = app
        .request(
            "GET",
            &format!("/api/channels/{missing}/messages"),
            None,
            Some(&alice),
        )
        .await;
    assert_eq!(status, StatusCode::NOT_FOUND);

    let (_, beta, _) = app
        .request(
            "POST",
            "/api/servers",
            Some(crate::common::create_server_body("Beta")),
            Some(&alice),
        )
        .await;
    let beta_id = beta["id"].as_str().unwrap();
    let (_, inv, _) = app
        .request(
            "POST",
            &format!("/api/servers/{beta_id}/invites"),
            Some(json!({})),
            Some(&alice),
        )
        .await;
    let (status, _, cara) = app
        .register("cara", "password1", Some(inv["code"].as_str().unwrap()))
        .await;
    assert_eq!(status, StatusCode::CREATED);
    let cara = must_cookie(cara);

    let (status, body, _) = app
        .request(
            "POST",
            &format!("/api/channels/{channel_id}/messages"),
            Some(json!({ "content_ciphertext": b64("nope") })),
            Some(&cara),
        )
        .await;
    assert_eq!(status, StatusCode::FORBIDDEN, "{body}");
}

#[tokio::test]
async fn no_cursor_returns_200_newest_messages() {
    let app = TestApp::new().await;
    let (_, _, cookie) = app.register("alice", "password1", None).await;
    let cookie = must_cookie(cookie);
    let (_, me, _) = app.request("GET", "/api/auth/me", None, Some(&cookie)).await;
    let account_id = Uuid::parse_str(me["id"].as_str().unwrap()).unwrap();
    let (_, server, _) = app.request("POST", "/api/servers", Some(crate::common::create_server_body("Mesa")), Some(&cookie)).await;
    let server_id = server["id"].as_str().unwrap();
    let (_, channel, _) = app.request("POST", &format!("/api/servers/{server_id}/channels"), Some(json!({"name": "geral", "type": "text"})), Some(&cookie)).await;
    let channel_id = Uuid::parse_str(channel["id"].as_str().unwrap()).unwrap();
    let start = Utc.with_ymd_and_hms(2026, 1, 1, 0, 0, 0).unwrap();
    let mut expected = Vec::new();
    for index in 0..205 {
        let id = Uuid::new_v4();
        let content = format!("message-{index:03}");
        db::message::create(&app.pool, id, channel_id, account_id, content.as_bytes(), start + Duration::seconds(index), None, false).await.unwrap();
        expected.push((id.to_string(), b64(&content)));
    }

    let (status, body, _) = app.request("GET", &format!("/api/channels/{channel_id}/messages"), None, Some(&cookie)).await;
    assert_eq!(status, StatusCode::OK, "{body}");
    let messages = body.as_array().unwrap();
    assert_eq!(messages.len(), 200);
    let actual: Vec<_> = messages.iter().map(|message| (message["id"].as_str().unwrap().to_string(), message["content_ciphertext"].as_str().unwrap().to_string())).collect();
    assert_eq!(actual, expected[5..]);

    let mut pages = vec![body.as_array().unwrap().clone()];
    loop {
        let oldest = pages.last().unwrap().first().unwrap();
        let before = oldest["created_at"].as_str().unwrap().replace('+', "%2B");
        let (status, body, _) = app.request("GET", &format!("/api/channels/{channel_id}/messages?before={before}"), None, Some(&cookie)).await;
        assert_eq!(status, StatusCode::OK, "{body}");
        let page = body.as_array().unwrap();
        if page.is_empty() {
            break;
        }
        pages.push(page.clone());
    }
    let walk: Vec<_> = pages.into_iter().rev().flatten().map(|message| (message["id"].as_str().unwrap().to_string(), message["content_ciphertext"].as_str().unwrap().to_string())).collect();
    assert_eq!(walk, expected);
}

#[tokio::test]
async fn composite_cursor_walk_crosses_timestamp_tie_without_gaps() {
    let app = TestApp::new().await;
    let (_, _, cookie) = app.register("alice", "password1", None).await;
    let cookie = must_cookie(cookie);
    let (_, me, _) = app.request("GET", "/api/auth/me", None, Some(&cookie)).await;
    let account_id = Uuid::parse_str(me["id"].as_str().unwrap()).unwrap();
    let (_, server, _) = app.request("POST", "/api/servers", Some(crate::common::create_server_body("Mesa")), Some(&cookie)).await;
    let server_id = server["id"].as_str().unwrap();
    let (_, channel, _) = app.request("POST", &format!("/api/servers/{server_id}/channels"), Some(json!({"name": "geral", "type": "text"})), Some(&cookie)).await;
    let channel_id = Uuid::parse_str(channel["id"].as_str().unwrap()).unwrap();
    let start = Utc.with_ymd_and_hms(2026, 1, 1, 0, 0, 0).unwrap();
    let mut expected = Vec::new();
    for index in 0..201 {
        let id = Uuid::from_u128(index as u128 + 1);
        let content = format!("tied-message-{index:03}");
        let timestamp = start + Duration::seconds(if index < 2 { 0 } else { index - 1 });
        db::message::create(&app.pool, id, channel_id, account_id, content.as_bytes(), timestamp, None, false).await.unwrap();
        expected.push((id.to_string(), b64(&content)));
    }

    let (status, body, _) = app.request("GET", &format!("/api/channels/{channel_id}/messages"), None, Some(&cookie)).await;
    assert_eq!(status, StatusCode::OK, "{body}");
    let first_page = body.as_array().unwrap();
    assert_eq!(first_page.len(), 200);
    assert_eq!(first_page[0]["id"], expected[1].0);
    let before = first_page[0]["created_at"].as_str().unwrap().replace('+', "%2B");

    let (status, legacy, _) = app.request("GET", &format!("/api/channels/{channel_id}/messages?before={before}"), None, Some(&cookie)).await;
    assert_eq!(status, StatusCode::OK, "{legacy}");
    assert!(legacy.as_array().unwrap().is_empty());

    let mut pages = vec![first_page.clone()];
    loop {
        let oldest = pages.last().unwrap().first().unwrap();
        let before = oldest["created_at"].as_str().unwrap().replace('+', "%2B");
        let before_id = oldest["id"].as_str().unwrap();
        let (status, body, _) = app.request("GET", &format!("/api/channels/{channel_id}/messages?before={before}&before_id={before_id}"), None, Some(&cookie)).await;
        assert_eq!(status, StatusCode::OK, "{body}");
        let page = body.as_array().unwrap();
        if page.is_empty() {
            break;
        }
        pages.push(page.clone());
    }
    let walk: Vec<_> = pages.into_iter().rev().flatten().map(|message| (message["id"].as_str().unwrap().to_string(), message["content_ciphertext"].as_str().unwrap().to_string())).collect();
    assert_eq!(walk, expected);
}

#[tokio::test]
async fn composite_cursor_walk_covers_multiple_full_pages_without_gaps() {
    let app = TestApp::new().await;
    let (_, _, cookie) = app.register("alice", "password1", None).await;
    let cookie = must_cookie(cookie);
    let (_, me, _) = app.request("GET", "/api/auth/me", None, Some(&cookie)).await;
    let account_id = Uuid::parse_str(me["id"].as_str().unwrap()).unwrap();
    let (_, server, _) = app.request("POST", "/api/servers", Some(crate::common::create_server_body("Mesa")), Some(&cookie)).await;
    let server_id = server["id"].as_str().unwrap();
    let (_, channel, _) = app.request("POST", &format!("/api/servers/{server_id}/channels"), Some(json!({"name": "geral", "type": "text"})), Some(&cookie)).await;
    let channel_id = Uuid::parse_str(channel["id"].as_str().unwrap()).unwrap();
    let start = Utc.with_ymd_and_hms(2026, 1, 1, 0, 0, 0).unwrap();
    let mut expected = Vec::new();
    for index in 0..405 {
        let id = Uuid::new_v4();
        let content = format!("walk-message-{index:03}");
        db::message::create(&app.pool, id, channel_id, account_id, content.as_bytes(), start + Duration::seconds(index), None, false).await.unwrap();
        expected.push((id.to_string(), b64(&content)));
    }

    let (status, body, _) = app.request("GET", &format!("/api/channels/{channel_id}/messages"), None, Some(&cookie)).await;
    assert_eq!(status, StatusCode::OK, "{body}");
    let mut pages = vec![body.as_array().unwrap().clone()];
    assert_eq!(pages[0].len(), 200);
    let mut backward_requests = 0;
    loop {
        let oldest = pages.last().unwrap().first().unwrap();
        let before = oldest["created_at"].as_str().unwrap().replace('+', "%2B");
        let before_id = oldest["id"].as_str().unwrap();
        let (status, body, _) = app.request("GET", &format!("/api/channels/{channel_id}/messages?before={before}&before_id={before_id}"), None, Some(&cookie)).await;
        assert_eq!(status, StatusCode::OK, "{body}");
        backward_requests += 1;
        let page = body.as_array().unwrap();
        if page.is_empty() {
            break;
        }
        pages.push(page.clone());
    }
    assert_eq!(backward_requests, 3);
    assert_eq!(pages.iter().map(Vec::len).collect::<Vec<_>>(), vec![200, 200, 5]);
    let walk: Vec<_> = pages.into_iter().rev().flatten().map(|message| (message["id"].as_str().unwrap().to_string(), message["content_ciphertext"].as_str().unwrap().to_string())).collect();
    assert_eq!(walk, expected);
}
