class PcmPlayer extends AudioWorkletProcessor {
  constructor() {
    super();
    this.queue = [];
    this.offset = 0;
    this.port.onmessage = ({ data: frame }) => {
      if (frame.rate !== sampleRate || frame.channels < 1 || frame.channels > 2) return;
      this.queue.push({ samples: new Float32Array(frame.buffer), channels: frame.channels });
      // Bound latency if the producer outruns the worklet.
      if (this.queue.length > 100) { this.queue.shift(); this.offset = 0; }
    };
  }

  process(_inputs, outputs) {
    const output = outputs[0];
    if (!output) return true;
    const count = output[0].length;
    for (let i = 0; i < count; i++) {
      while (this.queue.length && this.offset >= this.queue[0].samples.length) {
        this.queue.shift(); this.offset = 0;
      }
      if (!this.queue.length) break;
      const frame = this.queue[0];
      const index = this.offset;
      for (let c = 0; c < output.length; c++) {
        output[c][i] = frame.samples[index + Math.min(c, frame.channels - 1)] || 0;
      }
      this.offset += frame.channels;
    }
    return true;
  }
}
registerProcessor('pcm-player', PcmPlayer);
