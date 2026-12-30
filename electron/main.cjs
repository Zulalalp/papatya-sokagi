// Masaüstü penceresi. Kayıtlar kullanıcının uygulama veri klasöründe kalıcı tutulur.
const { app, BrowserWindow, Menu, shell, ipcMain } = require('electron');
const path = require('path');
// Kendini güncelleyebilen sürümler: Windows'a kurulan sürüm ve Linux AppImage. Taşınabilir sürüm indirme sayfasına yönlendirir.
const canUpdate = app.isPackaged && (process.platform === 'win32' ? !process.env.PORTABLE_EXECUTABLE_FILE : process.platform === 'linux' && !!process.env.APPIMAGE);
if (!app.requestSingleInstanceLock()) app.quit();
else {
  let win;
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  const updater = () => { const { autoUpdater: u } = require('electron-updater'); u.autoDownload = false; u.autoInstallOnAppQuit = false; return u; };
  ipcMain.handle('guncelleme-bak', async () => { if (!canUpdate) return null; try { const r = await updater().checkForUpdates(); return r?.updateInfo?.version || null; } catch { return null; } });
  ipcMain.handle('guncelleme-kur', async () => {
    if (!canUpdate) return false; const u = updater();
    try { u.removeAllListeners('download-progress'); u.on('download-progress', (p) => win?.webContents.send('guncelleme-yuzde', p.percent)); await u.downloadUpdate(); await win.webContents.session.flushStorageData(); setTimeout(() => u.quitAndInstall(true, true), 900); return true; } catch { return false; }
  });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    win = new BrowserWindow({ width: 1440, height: 860, minWidth: 900, minHeight: 600, backgroundColor: '#2b1d16', autoHideMenuBar: true, icon: path.join(__dirname, 'icon.png'), webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload.cjs'), additionalArguments: canUpdate ? ['--papatya-oto'] : [] } });
    win.loadFile(path.join(__dirname, '../dist/index.html'));
    win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
    win.webContents.on('will-navigate', (e) => e.preventDefault());
    win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') win.setFullScreen(!win.isFullScreen()); });
    win.on('close', () => win.webContents.session.flushStorageData());
  });
  app.on('window-all-closed', () => app.quit());
}
