import path from "path";
import { app, ipcMain, WebContents } from 'electron';
import { pathToFileURL } from "url";

export function isDev() {
    return process.env.NODE_RUN_MODE === 'development';
}

export function getPreloadPath() {
    return path.join(
        app.getAppPath(),
        isDev() ? '.' : '..',
        'dist-electron/preload.cjs'
    )
}

export function getBackendPath() {
    if (isDev()) {
        return path.join(app.getAppPath(), '..', 'backend');
    }

    return path.join(process.resourcesPath, 'backend');
}


export function getDatabasePath() {
    return path.join(
        app.getPath('userData'),
        'database',
        'rpi-robot-database.db'
    );
}

export function getInitialDatabasePath() {
    if (isDev()) {
        return path.join(
            app.getAppPath(),
            '..',
            'backend',
            'database',
            'rpi-robot-database.db'
        );
    }

    return path.join(
        process.resourcesPath,
        'backend',
        'database',
        'rpi-robot-database.db'
    );
}


export function getUIPath() {
    return path.join(app.getAppPath(), 'dist-react', 'index.html');
}

export function ipcMainHandle<Key extends keyof EventPayloadMapping>(
    key: Key,
    handler: (data?: EventPayloadMapping[Key]) => any
) {
    ipcMain.handle(key, (event, data) => {
        validateSenderFrame(event.senderFrame);
        return handler(data);
    });
}

export function ipcWebcontentsSend<Key extends keyof EventPayloadMapping>(
    key: Key,
    payload: EventPayloadMapping[Key],
    webcontents: WebContents
) {
    if (webcontents.isDestroyed()) {
        return;
    }

    webcontents.send(key, payload);
}

export function ipcMainOn<Key extends keyof EventPayloadMapping>(
    key: Key,
    handler: (event:Electron.IpcMainEvent, payload: EventPayloadMapping[Key]) => void
) {
    ipcMain.on(key, (event, payload) => {
        validateSenderFrame(event.senderFrame);
        return handler(event, payload);
    });
}


function validateSenderFrame(senderFrame: Electron.WebFrameMain | null) {
    if (!senderFrame) {
        throw new Error('Access Denied. No Sender Frame Detected');
    }

    if (isDev() && new URL(senderFrame.url).host === 'localhost:5123') {
        return;
    }

    const actualUrl = new URL(senderFrame.url);
    const expectedUrl = new URL(pathToFileURL(getUIPath()).toString());

    console.log("ACTUAL RENDERER URL:", actualUrl.href);
    console.log("EXPECTED RENDERER URL:", expectedUrl.href);

    const isTrustedRenderer =
        actualUrl.protocol === 'file:' &&
        actualUrl.pathname === expectedUrl.pathname &&
        actualUrl.search === '';

    if (!isTrustedRenderer) {
        throw new Error('Malicious Event');
    }
}
