
import { ChildProcess, spawn } from "child_process";
import { app } from "electron";
import {
    getBackendPath,
    getDatabasePath,
    isDev,
} from "./UtilityModules.js";
import path from "path";

let backendProcess: ChildProcess | null = null;

export function startBackendServer() {
    let command: string;
    let args: string[] = [];
    let cwd: string;
    let env = { ...process.env };

    if (isDev()) {
        const venvBinPath = process.platform === "win32" ? "Scripts" : "bin";
        const uvicornBinPath = process.platform === "win32" ? "uvicorn.exe" : "uvicorn";

        command = path.join(".venv", venvBinPath, uvicornBinPath);
        args = ["api.main:app"];
        cwd = getBackendPath();
    } else {
        command = path.join(
            process.resourcesPath,
            "backend",
            "trace-backend",
            process.platform === "win32" ? "trace-backend.exe" : "trace-backend"
        );

        cwd = app.getPath("userData");

        env.TRACE_DATABASE_PATH = getDatabasePath();
    }

    backendProcess = spawn(command, args, {
        cwd,
        env,
        windowsHide: true,
    });

    backendProcess.stdout?.on("data", (data) => {
        console.log(`Backend: ${data}`);
    });

    backendProcess.stderr?.on("data", (data) => {
        console.log(`Backend: ${data}`);
    });

    backendProcess.on("error", (error) => {
        console.error("Failed to start backend:", error);
    });

    backendProcess.on("close", (code) => {
        console.log(`Backend process exited with code ${code}`);
        backendProcess = null;
    });
}

export async function waitServerStart(
    retries: number,
    interval: number
): Promise<boolean> {
    for (let i = 1; i <= retries; i++) {
        try {
            const response = await fetch("http://localhost:8000");

            if (response.ok) {
                console.log("FastAPI successfully started!");
                return true;
            }
        } catch {
            console.log(`Can't connect to FastAPI server. Retrying again. Attempts: ${i}`);
        }

        await new Promise((resolve) => setTimeout(resolve, interval));
    }

    return false;
}

export function stopBackendServer() {
    if (backendProcess && !backendProcess.killed) {
        backendProcess.kill();
        backendProcess = null;
    } else {
        console.log("No backend process to kill.");
    }
}
