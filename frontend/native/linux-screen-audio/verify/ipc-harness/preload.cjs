const { contextBridge, ipcRenderer } = require('electron');
let capturePort = null;
let frameCallback = null;

ipcRenderer.on('capture-port', event => {
  capturePort?.close();
  capturePort = event.ports[0];
  capturePort.onmessage = ({ data }) => {
    if (frameCallback) frameCallback({
      sequence: data.sequence,
      rate: data.rate,
      channels: data.channels,
      buffer: data.buffer
    });
  };
  capturePort.start();
});

contextBridge.exposeInMainWorld('captureBridge', {
  start: () => ipcRenderer.postMessage('capture-control', 'start'),
  stop: () => {
    ipcRenderer.postMessage('capture-control', 'stop');
    capturePort?.close();
    capturePort = null;
  },
  onFrame: callback => { frameCallback = callback; },
  onError: callback => ipcRenderer.on('capture-error', (_event, message) => callback(message)),
  saveWav: buffer => ipcRenderer.postMessage('save-wav', buffer),
  onSaved: callback => ipcRenderer.on('wav-saved', (_event, file) => callback(file))
});
