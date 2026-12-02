import { BrowserWindow, app } from "electron";
import path from "path";
import {
  isDev,
  getPreloadPath,
  getDatabasePath,
  getInitialDatabasePath,
  ipcMainHandle,
  ipcWebcontentsSend,
  ipcMainOn,
} from "./UtilityModules.js";
import {
  signInUser,
  registerUser,
  getCurrentAngles,
  setDetectionSettings,
} from "./DataFetching.js";
import {
  startBackendServer,
  waitServerStart,
  stopBackendServer,
} from "./FastAPIStarter.js";
import fs from "fs";

const BACKEND_CONNECTION_RETRIES = 10;
const BACKEND_CONNECTION_INTERVAL_MS = 5000;
let wsServo: WebSocket | null = null;
let wsCamera: WebSocket | null = null;
let serverStartStatus: boolean | null = null;

function initializeDatabase() {
  if (isDev()) {
    return;
  }

  const databasePath = getDatabasePath();
  const initialDatabasePath = getInitialDatabasePath();

  if (!fs.existsSync(databasePath)) {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
    fs.copyFileSync(initialDatabasePath, databasePath);

    console.log("Initial database copied successfully.");
  } else {
    console.log("Existing user database found. Keeping it.");
  }
}

app.on("ready", async () => {
  const mainWindow = new BrowserWindow({
    title: "TRACE - Robot Arm Controller",
    frame: false,
    webPreferences: {
      preload: getPreloadPath(),
    },
    height: 600,
    width: 1024,
    autoHideMenuBar: true,
    backgroundColor: "#505050",
  });

  mainWindow.on("closed", () => {
      wsCamera?.close();
      wsCamera = null;

      wsServo?.close();
      wsServo = null;

      console.log("Electron window closed. WebSockets disconnected.");
  });

  if (isDev()) mainWindow.loadURL("http://localhost:5123");
  else
    mainWindow.loadFile(path.join(app.getAppPath(), "dist-react/index.html"));

  ipcMainHandle("closeApplication", () => app.quit());
  ipcMainHandle("minimizeWindow", () => {
    mainWindow.minimize();
  });

  ipcMainHandle("toggleMaximizeWindow", () => {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  });

  ipcMainHandle("isWindowMaximized", () => {
    return mainWindow.isMaximized();
  });
  ipcMainHandle("getServerStartStatus", () => {
    return serverStartStatus;
  });

  ipcMainHandle("signIn", (data) => {
    if (data) return signInUser(data);
    else console.error("Data Payload is Missing for Fetch Function.");
  });

  ipcMainHandle("register", (data) => {
    if (data) return registerUser(data);
    else console.error("Data Payload is Missing for Fetch Function.");
  });

  ipcMainHandle("connectServoWS", () => {
    wsServo = new WebSocket("ws://localhost:8000/gpio/ws-servo");
    wsServo.onopen = () => console.log("Servo Websocket Connected!");
    wsServo.onclose = () => console.log("Servo Websocket Disconnected!");
    return !!wsServo;
  });

  ipcMainHandle("getCurrentAngles", () => {
    return getCurrentAngles();
  });

  ipcMainHandle("setDetectionSettings", (data) => {
  if (data) return setDetectionSettings(data);
  else console.error("Detection Settings Payload is Missing.");
  });

  ipcMainOn("setServoAngle", (_, data) => {
    wsServo?.send(JSON.stringify(data));
  });

  ipcMainHandle("closeServoWS", () => {
    wsServo?.close();
    wsServo = null;
  });


  ipcMainHandle("connectCameraWS", () => {
    if (
      wsCamera &&
      (wsCamera.readyState === WebSocket.CONNECTING ||
        wsCamera.readyState === WebSocket.OPEN)
    ) {
      return;
    }

    const cameraSocket = new WebSocket("ws://localhost:8000/gpio/cam");
    wsCamera = cameraSocket;

    const sendCameraStatus = (status: CameraConnectionStatus) => {
      ipcWebcontentsSend(
        "cameraConnectionStatus",
        status,
        mainWindow.webContents,
      );
    };

    sendCameraStatus("connecting");

    cameraSocket.onopen = () => {
      if (wsCamera !== cameraSocket) return;

      console.log("Camera WebSocket Connected!");
      sendCameraStatus("connected");
    };

    cameraSocket.onclose = () => {
      if (wsCamera !== cameraSocket) return;

      console.log("Camera WebSocket Disconnected!");
      wsCamera = null;
      sendCameraStatus("disconnected");
    };

    cameraSocket.onerror = (error) => {
      if (wsCamera !== cameraSocket) return;

      console.log("Error on Camera WebSocket:", error);
      sendCameraStatus("error");
    };

    cameraSocket.onmessage = async (event) => {
      if (wsCamera !== cameraSocket) return;

      const imageBlob = event.data as Blob;
      const imageArrayBuffer = await imageBlob.arrayBuffer();

      ipcWebcontentsSend(
        "receiveCameraWSData",
        imageArrayBuffer,
        mainWindow.webContents,
      );
    };
  });

  ipcMainHandle("closeCameraWS", () => {
    const cameraSocket = wsCamera;
    wsCamera = null;

    cameraSocket?.close();

    ipcWebcontentsSend(
      "cameraConnectionStatus",
      "disconnected",
      mainWindow.webContents,
    );
  });


  initializeDatabase();

  startBackendServer();
  const connected = await waitServerStart(
    BACKEND_CONNECTION_RETRIES,
    BACKEND_CONNECTION_INTERVAL_MS,
  );

  serverStartStatus = connected;

  ipcWebcontentsSend("serverStart", connected, mainWindow.webContents);
});

app.on("quit", () => {
  stopBackendServer();
});
