const { app, BrowserWindow, ipcMain, MessageChannelMain } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const mode = process.argv[2];
const token = process.argv[3];
if (!['publisher', 'subscriber'].includes(mode) || !token) throw new Error('Usage: electron main.cjs publisher|subscriber TOKEN');
const addon = mode === 'publisher' ? require('../../linux-screen-audio.linux-x64-gnu.node') : null;
let window, session;
function stop() {
  if (!session) return;
  const old = session; session = null;
  old.capture.stop(); old.port.close();
}
ipcMain.on('capture-control', (event, command) => {
  if (mode !== 'publisher' || event.sender !== window?.webContents) return;
  if (command === 'stop') { stop(); return; }
  if (command !== 'start') return;
  stop();
  const { port1, port2 } = new MessageChannelMain();
  let sequence = 0;
  try {
    const capture = addon.startCapture((pcm, rate, channels) => {
      if (!session || session.port !== port1 || !Buffer.isBuffer(pcm)) return;
      const bytes = new Uint8Array(pcm.length); bytes.set(pcm);
      port1.postMessage({ sequence: sequence++, rate, channels, buffer: bytes.buffer });
    });
    session = { capture, port: port1 };
    port1.start();
    event.sender.postMessage('capture-port', null, [port2]);
  } catch (error) {
    port1.close(); port2.close();
    event.sender.send('capture-error', String(error));
  }
});
ipcMain.on('save-wav', (event, buffer) => {
  if (mode !== 'subscriber' || event.sender !== window?.webContents || !(buffer instanceof ArrayBuffer)) return;
  const file = path.join(__dirname, 'output.wav');
  fs.writeFileSync(file, Buffer.from(buffer));
  event.sender.send('wav-saved', file);
});
app.whenReady().then(() => {
  window = new BrowserWindow({ width: 800, height: 600, webPreferences: {
    preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false
  }});
  window.on('closed', () => { stop(); window = null; });
  window.loadFile(path.join(__dirname, `${mode}.html`), { query: { token } });
});
app.on('before-quit', stop);
