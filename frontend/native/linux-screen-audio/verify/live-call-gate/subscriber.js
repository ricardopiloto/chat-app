import { Room, RoomEvent, Track, TrackEvent } from '../../../../node_modules/livekit-client/dist/livekit-client.esm.mjs';
import { encodeWav } from './wav.js';
const token = new URLSearchParams(location.search).get('token');
const start = document.querySelector('#start'), stop = document.querySelector('#stop'), status = document.querySelector('#status');
let room, recorder, context, chunks = [], currentTrack, audioElement, timer;
const log = message => { status.textContent += `${new Date().toISOString()} ${message}\n`; console.log(message); };
function subscribe(track, publication, participant) {
  if (track.kind !== Track.Kind.Audio || currentTrack) return;
  currentTrack = track;
  // Use the SDK's playback path so Chromium actively consumes the remote receiver.
  // Keep it muted to avoid feeding the captured desktop tone back into PipeWire.
  audioElement = document.createElement('audio');
  audioElement.muted = true;
  audioElement.autoplay = true;
  audioElement.style.display = 'none';
  document.body.appendChild(audioElement);
  track.on(TrackEvent.AudioPlaybackStarted, () => log('Remote audio playback started (muted)'));
  track.on(TrackEvent.AudioPlaybackFailed, error => log(`Remote audio playback failed: ${error}`));
  track.attach(audioElement);
  audioElement.play().catch(error => log(`Audio element play failed: ${error}`));
  const stream = new MediaStream([track.mediaStreamTrack]);
  recorder = new MediaRecorder(stream);
  chunks = [];
  recorder.ondataavailable = event => { log(`MediaRecorder chunk: ${event.data.size} bytes`); if (event.data.size) chunks.push(event.data); };
  recorder.addEventListener('error', event => log(`MediaRecorder error: ${event.error || event}`));
  recorder.start(1000);
  log(`Recording ${participant.identity} audio, publication ${publication.trackSid}, codec ${recorder.mimeType}`);
}
start.onclick = async () => {
  start.disabled = true; stop.disabled = false;
  try {
    room = new Room();
    room.on(RoomEvent.TrackSubscribed, subscribe);
    room.on(RoomEvent.TrackUnsubscribed, track => { log(`Track unsubscribed: ${track.sid}`); if (track === currentTrack) { track.detach(audioElement); audioElement?.remove(); audioElement = null; } });
    for (const event of [RoomEvent.Reconnecting, RoomEvent.Reconnected, RoomEvent.Disconnected, RoomEvent.ParticipantDisconnected]) {
      room.on(event, (...args) => log(`${event}: ${args.map(value => value?.identity || String(value)).join(' ')}`));
    }
    await room.connect('ws://127.0.0.1:7880', token);
    log(`Connected as ${room.localParticipant.identity}; waiting for publisher audio`);
    timer = setInterval(async () => {
      const stats = await currentTrack?.getReceiverStats().catch(error => { log(`Receiver stats failed: ${error}`); return undefined; });
      log(`Heartbeat; track ${currentTrack?.mediaStreamTrack.readyState || 'waiting'}; recorder ${recorder?.state || 'waiting'}; bytes ${chunks.reduce((n, b) => n + b.size, 0)}; RTP packets ${stats?.packetsReceived ?? '-'}; RTP bytes ${stats?.bytesReceived ?? '-'}; audio energy ${stats?.totalAudioEnergy ?? '-'}`);
    }, 5000);
  } catch (error) { log(`Connect failed: ${error.stack || error}`); await finish(); }
};
async function finish() {
  stop.disabled = true; clearInterval(timer);
  try {
    if (recorder) {
      if (recorder.state === 'recording') {
        const finished = new Promise((resolve, reject) => { recorder.onstop = resolve; recorder.onerror = event => reject(event.error); });
        recorder.stop(); await finished;
      }
      const blob = new Blob(chunks, { type: recorder.mimeType });
      if (!blob.size) throw new Error('MediaRecorder produced zero bytes; see RTP and playback diagnostics above');
      context = new AudioContext();
      const decoded = await context.decodeAudioData(await blob.arrayBuffer());
      window.gateBridge.saveWav(encodeWav(decoded));
      log(`Decoded ${decoded.duration.toFixed(2)} seconds at ${decoded.sampleRate} Hz`);
    } else log('No audio track was recorded');
  } catch (error) { log(`Save failed: ${error.stack || error}`); }
  if (currentTrack && audioElement) currentTrack.detach(audioElement);
  audioElement?.remove(); audioElement = null;
  await room?.disconnect(); await context?.close();
  room = recorder = context = currentTrack = null;
  start.disabled = false;
}
stop.onclick = finish;
window.gateBridge.onSaved(file => log(`Saved ${file}`));
