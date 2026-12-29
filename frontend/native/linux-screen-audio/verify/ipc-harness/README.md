# Standalone IPC and AudioWorklet prototype

From the repository root, in a real Linux desktop session with PipeWire:

```sh
cd frontend
env -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron native/linux-screen-audio/verify/ipc-harness/main.cjs
```

The compiled addon must already exist at `frontend/native/linux-screen-audio/linux-screen-audio.linux-x64-gnu.node`. Play a known tone through the desktop (for example, `speaker-test -t sine -f 440 -c 2` in another terminal). Click **Start capture**, let it run for at least 5 seconds, then click **Stop and save WAV**. The status should show increasing frame count and `Sequence gaps/out-of-order: 0`. The resulting 32-bit float WAV is `frontend/native/linux-screen-audio/verify/ipc-harness/output.wav`. Check it for a continuous 440 Hz signal. For an audible local check, select **Play locally** before starting and use headphones to avoid the monitor recapturing the harness playback.

The native callback provides a Node Buffer. Main copies it into an exact-sized ArrayBuffer. Electron 38's `MessagePortMain.postMessage` only accepts `MessagePortMain[]` as its transfer list, so the main-to-renderer ArrayBuffer is structured-cloned. Preload owns the live renderer port and passes only cloneable frame data across `contextBridge`; the page then transfers its ArrayBuffer into the AudioWorklet. The WAV records the final `MediaStreamAudioDestinationNode` stream via MediaRecorder, then decodes it to float PCM. `AudioContext` is requested at the native capture rate; a rate mismatch is reported instead of silently playing at the wrong speed. This prototype supports mono/stereo F32LE; it does not resample. The output file is overwritten on each run.
