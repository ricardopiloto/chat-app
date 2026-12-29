const fs = require('node:fs');
let addon;
try { addon = require('../linux-screen-audio.linux-x64-gnu.node'); }
catch (e) { console.log(`unavailable: addon load: ${e.message}`); process.exit(1); }
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const fd = () => fs.readdirSync('/proc/self/fd').length;
(async () => {
  console.log(`start fd=${fd()} rssMiB=${(process.memoryUsage().rss/1048576).toFixed(1)}`);
  for (let i = 1; i <= 10; i++) {
    let frames = 0, bytes = 0, rate = 0, channels = 0, minFrame = Infinity, maxFrame = 0;
    let peak = 0, bad = 0, firstShape;
    let capture;
    try {
      capture = addon.startCapture((...args) => {
        const [pcm, r, c] = args;
        if (!firstShape) firstShape = `Buffer=${Buffer.isBuffer(pcm)} bytes=${pcm?.length} rate=${r} channels=${c} argCount=${args.length}`;
        if (!Buffer.isBuffer(pcm) || !Number.isInteger(r) || !Number.isInteger(c) || r <= 0 || c <= 0 || pcm.length % (4 * c) !== 0) { bad++; return; }
        frames++; bytes += pcm.length; rate = r; channels = c;
        minFrame = Math.min(minFrame, pcm.length); maxFrame = Math.max(maxFrame, pcm.length);
        for (let j = 0; j < pcm.length; j += 4) {
          const sample = pcm.readFloatLE(j);
          if (!Number.isFinite(sample)) bad++;
          else peak = Math.max(peak, Math.abs(sample));
        }
      });
    } catch (e) { console.log(`unavailable: capture start: ${e.message}`); process.exitCode = 1; return; }
    await sleep(i === 1 ? 3000 : 350);
    capture.stop();
    await sleep(100);
    console.log(`cycle=${i} frames=${frames} bytes=${bytes} minFrame=${Number.isFinite(minFrame) ? minFrame : 0} maxFrame=${maxFrame} rate=${rate} channels=${channels} peak=${peak.toFixed(4)} bad=${bad} first=${firstShape} fd=${fd()} rssMiB=${(process.memoryUsage().rss/1048576).toFixed(1)}`);
    if (frames === 0 || bad !== 0 || rate < 8000 || maxFrame < 256) process.exitCode = 1;
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
