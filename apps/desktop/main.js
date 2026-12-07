// Electron shell for Windows, macOS and Linux. Loads the built PWA from ./app.
const { app, BrowserWindow, shell } = require("electron");
const path = require("path");

function createWindow() {
  const win = new BrowserWindow({
    width: 1360, height: 860, minWidth: 380, minHeight: 600,
    title: "CJISNest", backgroundColor: "#0B1F3A", autoHideMenuBar: true,
    icon: path.join(__dirname, "app", "icon-512.png"),
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  win.loadFile(path.join(__dirname, "app", "index.html"));
  // Open external links in the user's browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: "deny" }; });
  // Deny every device permission: CJISNest never needs camera, microphone or location.
  win.webContents.session.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
}

if (!app.requestSingleInstanceLock()) app.quit();
app.whenReady().then(createWindow);
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
