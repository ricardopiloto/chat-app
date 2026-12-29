# D4 LiveKit round-trip gate

Run from the repository root in a Linux desktop session with PipeWire and the compiled addon at `frontend/native/linux-screen-audio/linux-screen-audio.linux-x64-gnu.node`. The local LiveKit server must be listening at `ws://127.0.0.1:7880` with matching API credentials. Tokens are valid for ten minutes; mint them just before launching.

```sh
cd frontend
export LIVEKIT_API_KEY=instkey
export LIVEKIT_API_SECRET='YOUR_LOCAL_LIVEKIT_SECRET'
ROOM=linux-audio-d4
PUB_TOKEN=$(node native/linux-screen-audio/verify/live-call-gate/mint-token.cjs "$ROOM" d4-publisher true false)
SUB_TOKEN=$(node native/linux-screen-audio/verify/live-call-gate/mint-token.cjs "$ROOM" d4-subscriber false true)
```

Launch each in a separate terminal from `frontend/` in the same desktop session. The token is passed as a command-line argument and will be visible to local process-list readers until Electron exits. Use only the local test credentials.

```sh
env -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron native/linux-screen-audio/verify/live-call-gate/main.cjs subscriber "$SUB_TOKEN"
```

```sh
env -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron native/linux-screen-audio/verify/live-call-gate/main.cjs publisher "$PUB_TOKEN"
```

Click **Connect and record** in the subscriber, then **Connect and publish** in the publisher. Play a known tone through the desktop output, for example `speaker-test -t sine -f 440 -c 2` in another terminal. Let it run long enough to inspect continuity (at least 15 seconds). Click **Stop** in the publisher, then **Stop and save WAV** in the subscriber. Inspect `frontend/native/linux-screen-audio/verify/live-call-gate/output.wav` (32-bit float PCM). The file is overwritten on each run. Check the waveform for gaps, unexpected silence, and audible glitches. The subscriber log records connection events and five-second heartbeats; the publisher logs input sequence gaps. The test publishes the raw Web Audio destination track with no E2EE.

The WAV is the received LiveKit audio after the actual SFU/network/RTP path, recorded with MediaRecorder and decoded back to PCM. Codec processing and any browser jitter buffer are part of this measurement. Task 3.3 is complete only after a human confirms the waveform and audible result.
