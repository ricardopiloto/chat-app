import type { Room, Track } from "livekit-client";

type Frame = { sequence: number; rate: number; channels: number; buffer: ArrayBuffer };

/** One Linux share's native capture, IPC port, Web Audio graph, and LiveKit publication. */
export function startLinuxScreenAudio(room: Room, source: Track.Source.ScreenShareAudio, onChange: () => void): () => void {
  const bridge = window.mesaNative;
  if (window.mesaPlatform !== "linux" || !bridge) return () => undefined;
  let stopped = false;
  let context: AudioContext | null = null;
  let player: AudioWorkletNode | null = null;
  let track: MediaStreamTrack | null = null;
  let rate = 0;
  let channels = 0;
  let initializing: Promise<void> | null = null;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    bridge.stopScreenAudio();
    const finish = async () => {
      await initializing?.catch(() => undefined);
      if (track) {
        await room.localParticipant.unpublishTrack(track).catch(() => undefined);
        track.stop();
      }
      player?.disconnect();
      player?.port.close();
      await context?.close().catch(() => undefined);
      onChange();
    };
    void finish();
  };

  const initialize = async (frame: Frame) => {
    rate = frame.rate;
    channels = frame.channels;
    if (channels < 1 || channels > 2) throw new Error("Unsupported PipeWire channel count");
    context = new AudioContext({ sampleRate: rate });
    if (context.sampleRate !== rate) throw new Error("AudioContext sample rate differs from PipeWire");
    await context.audioWorklet.addModule("/linux-screen-audio-worklet.js");
    if (stopped) return;
    player = new AudioWorkletNode(context, "pcm-player", { outputChannelCount: [2] });
    const destination = context.createMediaStreamDestination();
    player.connect(destination);
    track = destination.stream.getAudioTracks()[0] ?? null;
    if (!track) throw new Error("No screen audio track");
    await context.resume();
    if (stopped) return;
    await room.localParticipant.publishTrack(track, { source });
    if (stopped) return;
    onChange();
  };

  try {
    bridge.startScreenAudio((frame) => {
      if (stopped) return;
      if (!initializing) initializing = initialize(frame);
      void initializing.then(() => {
        if (stopped) return;
        if (frame.rate !== rate || frame.channels !== channels) throw new Error("PipeWire capture format changed");
        player?.port.postMessage(frame, [frame.buffer]);
      }).catch(stop);
    }, () => stop());
  } catch {
    stop();
  }
  return stop;
}
