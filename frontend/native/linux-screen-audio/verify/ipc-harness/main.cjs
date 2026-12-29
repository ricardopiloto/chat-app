const { app, BrowserWindow, ipcMain, MessageChannelMain } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const addon = require('../../linux-screen-audio.linux-x64-gnu.node');
let window;
let session;

function stop() {
  if (!session) return;
  const current = session;
  session = null;
  current.capture.stop();
  current.port.close();
}

ipcMain.on('capture-control', (event, command) => {
  if (event.sender !== window?.webContents) return;
  if (command === 'stop') { stop(); return; }
  if (command !== 'start') return;
  stop();
  const { port1, port2 } = new MessageChannelMain();
  let sequence = 0;
  try {
    const capture = addon.startCapture((pcm, rate, channels) => {
      if (!session || session.port !== port1) return;
      if (!Buffer.isBuffer(pcm) || !Number.isInteger(rate) || !Number.isInteger(channels)) return;
      // Electron 38's MessagePortMain can transfer MessagePortMain objects only.
      // It structured-clones ArrayBuffers on the main-to-renderer hop.
      const bytes = new Uint8Array(pcm.length);
      bytes.set(pcm);
      const buffer = bytes.buffer;
      port1.postMessage({ sequence: sequence++, rate, channels, buffer });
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
  if (event.sender !== window?.webContents || !(buffer instanceof ArrayBuffer)) return;
  const file = path.join(__dirname, 'output.wav');
  fs.writeFileSync(file, Buffer.from(buffer));
  event.sender.send('wav-saved', file);
});

app.whenReady().then(() => {
  window = new BrowserWindow({
    width: 760, height: 540,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false }
  });
  window.on('closed', () => { stop(); window = null; });
  window.loadFile(path.join(__dirname, 'index.html'));
});
app.on('before-quit', stop);
