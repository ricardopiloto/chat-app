import { Room, RoomEvent, Track } from '../../../../node_modules/livekit-client/dist/livekit-client.esm.mjs';
const token = new URLSearchParams(location.search).get('token');
const start = document.querySelector('#start'), stop = document.querySelector('#stop'), status = document.querySelector('#status');
let room, context, player, destination, track, initializing;
let frames = 0, gaps = 0, lastSequence = -1, rate, channels;
const log = message => { status.textContent += `${new Date().toISOString()} ${message}\n`; console.log(message); };
async function cleanup() {
  window.gateBridge.stop();
  if (room && track) await room.localParticipant.unpublishTrack(track).catch(error => log(`Unpublish: ${error}`));
  await room?.disconnect();
  track?.stop();
  await context?.close();
  room = context = player = destination = track = initializing = null;
  start.disabled = false; stop.disabled = true;
}
async function initialize(frame) {
  rate = frame.rate; channels = frame.channels;
  if (channels < 1 || channels > 2) throw new Error(`Unsupported channels: ${channels}`);
  context = new AudioContext({ sampleRate: rate });
  if (context.sampleRate !== rate) throw new Error(`AudioContext rate ${context.sampleRate} differs from capture ${rate}`);
  await context.audioWorklet.addModule('pcm-worklet.js');
  player = new AudioWorkletNode(context, 'pcm-player', { outputChannelCount: [2] });
  destination = context.createMediaStreamDestination();
  player.connect(destination);
  track = destination.stream.getAudioTracks()[0];
  if (!track) throw new Error('No destination audio track');
  await context.resume();
  await room.localParticipant.publishTrack(track, { source: Track.Source.ScreenShareAudio });
  log(`Published ${rate} Hz, ${channels} channel capture as LiveKit audio`);
}
window.gateBridge.onFrame(async frame => {
  try {
    if (frame.sequence !== lastSequence + 1) gaps++;
    lastSequence = frame.sequence; frames++;
    if (!initializing) initializing = initialize(frame);
    await initializing;
    if (frame.rate !== rate || frame.channels !== channels) throw new Error('Capture format changed');
    player.port.postMessage(frame, [frame.buffer]);
    if (frames % 100 === 0) log(`Frames ${frames}; sequence gaps ${gaps}`);
  } catch (error) { log(`Capture/publish failed: ${error.stack || error}`); await cleanup(); }
});
window.gateBridge.onError(message => { log(`Capture error: ${message}`); cleanup(); });
start.onclick = async () => {
  start.disabled = true; stop.disabled = false;
  frames = gaps = 0; lastSequence = -1;
  try {
    room = new Room();
    for (const event of [RoomEvent.Reconnecting, RoomEvent.Reconnected, RoomEvent.Disconnected]) room.on(event, (...args) => log(`${event}: ${args.map(String).join(' ')}`));
    await room.connect('ws://127.0.0.1:7880', token);
    log(`Connected as ${room.localParticipant.identity}; starting capture`);
    window.gateBridge.start();
  } catch (error) { log(`Connect failed: ${error.stack || error}`); await cleanup(); }
};
stop.onclick = cleanup;
window.addEventListener('beforeunload', () => window.gateBridge.stop());
