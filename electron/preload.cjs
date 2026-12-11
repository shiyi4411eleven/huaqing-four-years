const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('hqDesktop', {
  platform: process.platform,
});
