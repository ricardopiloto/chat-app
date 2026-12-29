import { MEDIA_TYPE_HEADER, http, request, requestBytes } from "../http";
import type { Attachment, LinkPreview, Message, Notification, PostMessageBody } from "../types";

export const messages = {
  /** Newest first page; pass the oldest message's timestamp and id to page backwards. */
  list: (channelId: string, before?: string, beforeId?: string) => {
    const query = new URLSearchParams();
    if (before) query.set("before", before);
    if (beforeId) query.set("before_id", beforeId);
    return http.get<Message[]>(`/api/channels/${channelId}/messages${query.size ? `?${query}` : ""}`);
  },
  post: (channelId: string, body: PostMessageBody) => http.post<Message>(`/api/channels/${channelId}/messages`, body),
  /** Directed lookup for one message (e.g. the pinned one), beyond what `list` paged in. 404 when it is outside this member's visible history. */
  get: (channelId: string, messageId: string) => http.get<Message>(`/api/channels/${channelId}/messages/${messageId}`),
  remove: (channelId: string, messageId: string) => http.delete(`/api/channels/${channelId}/messages/${messageId}`),
  addReaction: (channelId: string, messageId: string, emojiCode: string) =>
    http.post<unknown>(`/api/channels/${channelId}/messages/${messageId}/reactions`, { emoji_code: emojiCode }),
  removeReaction: (channelId: string, messageId: string, emojiCode: string) =>
    http.delete(`/api/channels/${channelId}/messages/${messageId}/reactions/${encodeURIComponent(emojiCode)}`),
};

export const attachments = {
  /** `ciphertext` is already encrypted by the caller; the backend stores opaque bytes. */
  upload: (channelId: string, ciphertext: Uint8Array, mediaType: string) =>
    request<Attachment>(`/api/channels/${channelId}/attachments`, {
      method: "POST",
      bytes: ciphertext,
      headers: { [MEDIA_TYPE_HEADER]: mediaType },
    }),
  download: async (attachmentId: string) => {
    const { bytes, headers } = await requestBytes(`/api/attachments/${attachmentId}`);
    return { bytes, mediaType: headers.get(MEDIA_TYPE_HEADER) ?? "application/octet-stream" };
  },
};

export const links = {
  preview: (url: string) => http.post<LinkPreview>("/api/unfurl", { url }),
};

export const notifications = {
  list: (options: { unreadOnly?: boolean; limit?: number } = {}) => {
    const query = new URLSearchParams();
    if (options.unreadOnly !== undefined) query.set("unread_only", String(options.unreadOnly));
    if (options.limit !== undefined) query.set("limit", String(options.limit));
    const suffix = query.size ? `?${query}` : "";
    return http.get<Notification[]>(`/api/notifications${suffix}`);
  },
  markRead: (notificationId: string) => http.post<void>(`/api/notifications/${notificationId}/read`),
  markAllRead: () => http.post<void>("/api/notifications/read-all"),
};
