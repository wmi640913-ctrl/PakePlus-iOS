const { app, BrowserWindow, shell } = require('electron');
const path = require('node:path');

function openExternal(url) {
  if (!/^https?:\/\//i.test(url)) return;
  shell.openExternal(url).catch(error => console.error('Could not open link:', error));
}

function createWindow() {
  const resources = app.isPackaged ? __dirname : path.dirname(__dirname);
  const window = new BrowserWindow({
    title: 'Calculator',
    icon: path.join(resources, 'app-icon.png'),
    width: 430,
    height: 790,
    minWidth: 320,
    minHeight: 480,
    useContentSize: true,
    autoHideMenuBar: true,
    backgroundColor: '#000000',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  window.webContents.on('will-navigate', event => {
    event.preventDefault();
    openExternal(event.url);
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: 'deny' };
  });
  window.loadFile(path.join(__dirname, 'www', 'index.html')).catch(error => {
    console.error('Could not open Calculator:', error);
    app.exit(1);
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
