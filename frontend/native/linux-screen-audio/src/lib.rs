use napi::{bindgen_prelude::*, threadsafe_function::{ThreadsafeFunction, ThreadsafeFunctionCallMode}};
use napi_derive::napi;
use pipewire as pw;
use pw::{properties::properties, spa};
use std::{cell::{Cell, RefCell}, io::Cursor, rc::Rc, sync::mpsc, thread, time::{Duration, Instant}};

#[napi]
pub fn smoke_test() -> &'static str { "linux-screen-audio addon loaded" }

#[napi(object)]
pub struct Monitor { pub id: u32, pub name: String, pub description: String }

#[napi]
pub struct Capture { stop: Option<mpsc::Sender<()>>, worker: Option<thread::JoinHandle<()>> }

#[napi]
impl Capture {
    #[napi]
    pub fn stop(&mut self) -> Result<()> {
        if let Some(stop) = self.stop.take() { let _ = stop.send(()); }
        if let Some(worker) = self.worker.take() { worker.join().map_err(|_| Error::from_reason("PipeWire capture worker panicked"))?; }
        Ok(())
    }
}
impl Drop for Capture { fn drop(&mut self) { let _ = self.stop(); } }

// Errors are ordinary JS exceptions; the caller treats them as capture unavailable.
#[napi]
pub fn start_capture(callback: Function<'_, (Buffer, u32, u32), ()>) -> Result<Capture> {
    let tsfn: ThreadsafeFunction<(Buffer, u32, u32), (), FnArgs<(Buffer, u32, u32)>, Status, false, false, 32> = callback.build_threadsafe_function().max_queue_size::<32>().build_callback(|ctx| Ok(FnArgs::from(ctx.value)))?;
    let (stop_tx, stop_rx) = mpsc::channel();
    let (ready_tx, ready_rx) = mpsc::sync_channel(1);
    let worker = thread::Builder::new().name("pipewire-screen-audio".into()).spawn(move || {
        let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| run_capture(tsfn, stop_rx, ready_tx)));
        if result.is_err() { eprintln!("PipeWire capture worker panicked"); }
    }).map_err(|e| Error::from_reason(format!("PipeWire worker unavailable: {e}")))?;
    match ready_rx.recv_timeout(Duration::from_secs(4)) {
        Ok(Ok(())) => Ok(Capture { stop: Some(stop_tx), worker: Some(worker) }),
        other => { let _ = stop_tx.send(()); let _ = worker.join(); Err(Error::from_reason(match other { Ok(Err(e)) => e, _ => "PipeWire capture unavailable: startup timed out".into() })) }
    }
}

fn run_capture(tsfn: ThreadsafeFunction<(Buffer,u32,u32),(),FnArgs<(Buffer,u32,u32)>,Status,false,false,32>, stop: mpsc::Receiver<()>, ready: mpsc::SyncSender<std::result::Result<(),String>>) {
    let result = setup_and_run(tsfn, stop, ready.clone());
    if let Err(e) = result { let _ = ready.send(Err(format!("PipeWire capture unavailable: {e}"))); }
}

fn setup_and_run(tsfn: ThreadsafeFunction<(Buffer,u32,u32),(),FnArgs<(Buffer,u32,u32)>,Status,false,false,32>, stop: mpsc::Receiver<()>, ready: mpsc::SyncSender<std::result::Result<(),String>>) -> std::result::Result<(),String> {
    pw::init();
    let mainloop = pw::main_loop::MainLoopRc::new(None).map_err(|e| format!("main loop: {e}"))?;
    let context = pw::context::ContextRc::new(&mainloop, None).map_err(|e| format!("context: {e}"))?;
    let core = context.connect_rc(None).map_err(|e| format!("daemon connection: {e}"))?;
    let registry = core.get_registry().map_err(|e| e.to_string())?;
    let monitors = Rc::new(RefCell::new(Vec::<Monitor>::new()));
    let found = monitors.clone();
    let _registry_listener = registry.add_listener_local().global(move |global| {
        if let Some(props) = &global.props {
            let props = props.as_ref();
            if props.get("media.class") == Some("Audio/Sink") {
                found.borrow_mut().push(Monitor { id: global.id, name: props.get("node.name").unwrap_or("").into(), description: props.get("node.description").unwrap_or("").into() });
            }
        }
    }).register();
    let synced = Rc::new(Cell::new(false));
    let synced_cb = synced.clone();
    let pending = core.sync(0).map_err(|e| e.to_string())?;
    let _core_listener = core.add_listener_local().done(move |id, seq| { if id == pw::core::PW_ID_CORE && seq == pending { synced_cb.set(true); } }).register();
    let deadline = Instant::now() + Duration::from_secs(2);
    while !synced.get() && Instant::now() < deadline { mainloop.loop_().iterate(pw::loop_::Timeout::Finite(Duration::from_millis(50))); }
    if !synced.get() { return Err("daemon did not answer registry sync".into()); }
    if monitors.borrow().is_empty() { return Err("no desktop audio sink/monitor available".into()); }
    let props = properties! { *pw::keys::MEDIA_TYPE => "Audio", *pw::keys::MEDIA_CATEGORY => "Capture", *pw::keys::MEDIA_ROLE => "Music", *pw::keys::STREAM_CAPTURE_SINK => "true" };
    let stream = pw::stream::StreamBox::new(&core, "linux-screen-audio", props).map_err(|e| e.to_string())?;
    let format = Rc::new(Cell::new((0u32, 0u32)));
    let format_cb = format.clone();
    let format_process = format.clone();
    let _stream_listener = stream.add_local_listener_with_user_data(()).param_changed(move |_, _, id, param| {
        if id == spa::param::ParamType::Format.as_raw() {
            if let Some(param) = param { let mut info = spa::param::audio::AudioInfoRaw::new(); if info.parse(param).is_ok() { format_cb.set((info.rate(), info.channels())); } }
        }
    }).process(move |stream, _| {
        if let Some(mut buffer) = stream.dequeue_buffer() {
            if let Some(data) = buffer.datas_mut().first_mut() {
                let size = data.chunk().size() as usize;
                let offset = data.chunk().offset() as usize;
                if let Some(bytes) = data.data() { if size > 0 && offset.checked_add(size).is_some_and(|end| end <= bytes.len()) {
                    let (rate, channels) = format_process.get();
                    if rate > 0 && channels > 0 { let _ = tsfn.call((Buffer::from(bytes[offset..offset+size].to_vec()),rate,channels), ThreadsafeFunctionCallMode::NonBlocking); }
                } }
            }
        }
    }).register().map_err(|e| e.to_string())?;
    let mut info = spa::param::audio::AudioInfoRaw::new();
    info.set_format(spa::param::audio::AudioFormat::F32LE);
    let obj = spa::pod::Object { type_: spa::utils::SpaTypes::ObjectParamFormat.as_raw(), id: spa::param::ParamType::EnumFormat.as_raw(), properties: info.into() };
    let values = spa::pod::serialize::PodSerializer::serialize(Cursor::new(Vec::new()), &spa::pod::Value::Object(obj)).map_err(|e| e.to_string())?.0.into_inner();
    let mut params = [spa::pod::Pod::from_bytes(&values).ok_or("invalid audio format pod")?];
    stream.connect(spa::utils::Direction::Input, None, pw::stream::StreamFlags::AUTOCONNECT | pw::stream::StreamFlags::MAP_BUFFERS, &mut params).map_err(|e| e.to_string())?;
    let deadline = Instant::now() + Duration::from_secs(2);
    loop {
        mainloop.loop_().iterate(pw::loop_::Timeout::Finite(Duration::from_millis(25)));
        match stream.state() {
            pw::stream::StreamState::Error(e) => return Err(e),
            pw::stream::StreamState::Streaming => break,
            _ if Instant::now() >= deadline => return Err("stream did not become active".into()),
            _ => {}
        }
    }
    let _ = ready.send(Ok(()));
    while stop.try_recv().is_err() {
        mainloop.loop_().iterate(pw::loop_::Timeout::Finite(Duration::from_millis(25)));
        if let pw::stream::StreamState::Error(e) = stream.state() { return Err(e); }
    }
    stream.disconnect().map_err(|e| e.to_string())?;
    Ok(())
}
