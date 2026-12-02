type ToggleLED = void;
type ServerStart = boolean;
type CloseApplication = void;
type ServoAngle = {
  angle: number | undefined;
  servo_channel: number | undefined;
};
type ServoWebSocketResult = boolean;
type CurrentServoAngles = {
  channel_0: number;
  channel_1: number;
  channel_2: number;
  channel_3: number;
  channel_4: number;
};
type CameraWebSocketResult = ArrayBuffer;

type CameraConnectionStatus =
  | "connecting"
  | "connected"
  | "disconnected"
  | "error";


type DetectionColor =
  | "red"
  | "green"
  | "blue"
  | "yellow"
  | "orange"
  | "purple"
  | "pink";

type DetectionModel = "color" | "shape";

type DetectionSettings = {
  enabled: boolean;
  model: DetectionModel;
  color: DetectionColor;
};

type DetectionSettingsResult = {
  success: boolean;
  data: any;
};

type User = {
  access_token: string;
  token_type: string;
};

type SignInParams = string;

type AuthResult = {
  success: boolean;
  data: any;
};

type RegisterCredentials = {
  name: string;
  password: string;
  confirm_password: string;
  email: string;
  id: number;
  user_type: "student" | "professor" | "admin";
};

type EventPayloadMapping = {
  toggleLED: ToggleLED;
  serverStart: ServerStart;
  getServerStartStatus: void;
  setServoAngle: ServoAngle;
  getCurrentAngles: CurrentServoAngles | null;
  setDetectionSettings: DetectionSettings;
  closeApplication: CloseApplication;
  minimizeWindow: void;
  toggleMaximizeWindow: void;
  isWindowMaximized: void;
  signIn: SignInParams;
  register: RegisterCredentials;
  connectServoWS: ServoWebSocketResult;
  closeServoWS: void;
  connectCameraWS: CameraWebSocketResult;
  receiveCameraWSData: ArrayBuffer;
  closeCameraWS: void;
  cameraConnectionStatus: CameraConnectionStatus;
};

interface Window {
  electron: {
    serverStartListener: (callback: (connected: boolean) => void) => () => void;
    getServerStartStatus: () => Promise<boolean | null>;
    setServoAngle: (
      angle: number | undefined,
      servo_channel: number | undefined,
    ) => void;
    getCurrentAngles: () => Promise<CurrentServoAngles | null>;
    setDetectionSettings: (
      settings: DetectionSettings,
    ) => Promise<DetectionSettingsResult>;
    closeApplication: () => void;
    minimizeWindow: () => Promise<void>;
    toggleMaximizeWindow: () => Promise<void>;
    isWindowMaximized: () => Promise<boolean>;
    signIn: (signInParams: SignInParams) => Promise<AuthResult>;
    register: (registerCredentials: RegisterCredentials) => Promise<AuthResult>;
    connectServoWS: () => Promise<ServoWebSocketResult>;
    closeServoWS: () => void;
    connectCameraWS: (callback: (imageBuffer: Blob) => void) => () => void;
    closeCameraWS: () => void;
    cameraConnectionStatusListener: (
      callback: (status: CameraConnectionStatus) => void
    ) => () => void;
  };
}
