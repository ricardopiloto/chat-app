const startButton = document.querySelector('#start');
const stopButton = document.querySelector('#stop');
const status = document.querySelector('#status');
const playback = document.querySelector('#playback');
let context, player, destination, recorder, chunks = [];
let frames = 0, gaps = 0, lastSequence = -1, firstRate = 0, firstChannels = 0;
let initializing;
let startedAt = 0;

function log(message) { status.textContent = message; }
function report() {
  log(`Frames: ${frames}\nSequence gaps/out-of-order: ${gaps}\nCapture: ${firstRate} Hz, ${firstChannels} channels\nContext: ${context?.sampleRate || '-'} Hz`);
}

function encodeWav(audio) {
  const channels = Math.min(audio.numberOfChannels, 2);
  const samples = audio.length;
  const buffer = new ArrayBuffer(44 + samples * channels * 4);
  const view = new DataView(buffer);
  const tag = (offset, value) => { for (let i = 0; i < 4; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
  tag(0, 'RIFF'); view.setUint32(4, buffer.byteLength - 8, true); tag(8, 'WAVE');
  tag(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 3, true);
  view.setUint16(22, channels, true); view.setUint32(24, audio.sampleRate, true);
  view.setUint32(28, audio.sampleRate * channels * 4, true);
  view.setUint16(32, channels * 4, true); view.setUint16(34, 32, true);
  tag(36, 'data'); view.setUint32(40, samples * channels * 4, true);
  const data = Array.from({ length: channels }, (_, c) => audio.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < samples; i++) for (let c = 0; c < channels; c++) {
    view.setFloat32(offset, data[c][i], true); offset += 4;
  }
  return buffer;
}

async function initialize(frame) {
  firstRate = frame.rate; firstChannels = frame.channels;
  if (firstChannels < 1 || firstChannels > 2) throw new Error(`Unsupported channel count: ${firstChannels}`);
  context = new AudioContext({ sampleRate: firstRate });
  if (context.sampleRate !== firstRate) throw new Error(`AudioContext rate ${context.sampleRate} differs from capture ${firstRate}`);
  await context.audioWorklet.addModule('pcm-worklet.js');
  player = new AudioWorkletNode(context, 'pcm-player', { outputChannelCount: [2] });
  destination = context.createMediaStreamDestination();
  player.connect(destination);
  const track = destination.stream.getAudioTracks()[0];
  if (!track) throw new Error('No destination audio track');
  playback.srcObject = new MediaStream([track]);
  playback.muted = !document.querySelector('#listen').checked;
  if (!playback.muted) await playback.play();
  recorder = new MediaRecorder(destination.stream);
  chunks = [];
  recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
  recorder.start();
  await context.resume();
}

window.captureBridge.onFrame(async frame => {
    try {
      if (frame.sequence !== lastSequence + 1) gaps++;
      lastSequence = frame.sequence; frames++;
      if (!initializing) initializing = initialize(frame);
      await initializing;
      if (frame.rate !== firstRate || frame.channels !== firstChannels) throw new Error('Capture format changed');
      player.port.postMessage(frame, [frame.buffer]);
      if (frames % 100 === 0) report();
    } catch (error) { log(`Capture failed: ${error.stack || error}`); window.captureBridge.stop(); }
});
window.captureBridge.onError(message => log(`Capture unavailable: ${message}`));
window.captureBridge.onSaved(file => log(`${status.textContent}\nSaved: ${file}`));

startButton.onclick = () => {
  frames = 0; gaps = 0; lastSequence = -1;
  startedAt = performance.now();
  startButton.disabled = true; stopButton.disabled = false;
  log('Starting capture...');
  window.captureBridge.start();
};
stopButton.onclick = async () => {
  stopButton.disabled = true;
  window.captureBridge.stop();
  if (recorder?.state === 'recording') {
    const finished = new Promise(resolve => { recorder.onstop = resolve; });
    recorder.stop(); await finished;
    const blob = new Blob(chunks, { type: recorder.mimeType });
    const encoded = await blob.arrayBuffer();
    const decoded = await context.decodeAudioData(encoded);
    window.captureBridge.saveWav(encodeWav(decoded));
  }
  const elapsed = (performance.now() - startedAt) / 1000;
  const result = elapsed >= 3 && frames > 0 && gaps === 0 ? 'PASS' : 'FAIL';
  await context?.close();
  playback.srcObject = null;
  report();
  log(`${status.textContent}\nIPC smoke test: ${result} (${elapsed.toFixed(1)} seconds)`);
  context = player = destination = recorder = initializing = null;
  startButton.disabled = false;
};
