const path = require('node:path');
const { app, BrowserWindow, shell, Menu } = require('electron');

function createMainWindow() {
  const win = new BrowserWindow({
    width: 460,
    height: 860,
    minWidth: 380,
    minHeight: 700,
    title: '大学模拟器 · 华清四年',
    backgroundColor: '#090d16',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  Menu.setApplicationMenu(null);

  const distIndex = path.join(__dirname, '..', 'dist', 'index.html');
  win.loadFile(distIndex);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  createMainWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
