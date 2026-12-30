// Oyun sayfasına yalnızca güncelleme işlevlerini açar.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('papatyaMasaustu', { auto: process.argv.includes('--papatya-oto'), check: () => ipcRenderer.invoke('guncelleme-bak'), install: () => ipcRenderer.invoke('guncelleme-kur'), onProgress: (f) => { ipcRenderer.removeAllListeners('guncelleme-yuzde'); ipcRenderer.on('guncelleme-yuzde', (_, p) => f(p)); } });
