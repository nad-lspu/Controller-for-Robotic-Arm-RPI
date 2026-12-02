import { useEffect, useRef, useState } from "react";
import { useCamera } from "../Context/CameraContext";
import ValueSlider from "../Components/ValueSlider";
import "./ControlCenter.css";
import Icons from "../Utilities/Icons";

const SERVO_CONTROLS = [
  { channel: 0, title: "Base", color: "#4F78F6", key: "channel_0" },
  { channel: 1, title: "Lower Arm", color: "#10b67f", key: "channel_1" },
  { channel: 2, title: "Upper Arm", color: "#ae4ff6", key: "channel_2" },
  { channel: 3, title: "Fore Arm", color: "#f6e34f", key: "channel_3" },
  { channel: 4, title: "Claw", color: "#b6108c", key: "channel_4" },
] as const;

const DEFAULT_SERVO_ANGLES: CurrentServoAngles = {
  channel_0: 90,
  channel_1: 90,
  channel_2: 90,
  channel_3: 90,
  channel_4: 90,
};

const SUPPORTED_SHAPES = [
  { name: "Circle", icon: <circle cx="12" cy="12" r="8" /> },
  { name: "Triangle", icon: <polygon points="12,4 21,20 3,20" /> },
  { name: "Square", icon: <rect x="5" y="5" width="14" height="14" /> },
  { name: "Rectangle", icon: <rect x="3" y="7" width="18" height="10" /> },
];

const ControlCenter = () => {
  const { cameraFeedUrl, isCameraConnected, connectCamera } = useCamera();

  const [servoAngles, setServoAngles] = useState<
    CurrentServoAngles | undefined
  >(undefined);
  const [servoConnectionError, setServoConnectionError] = useState<
    string | null
  >(null);

  const [selectedColor, setSelectedColor] =
    useState<DetectionColor>("red");
  const [selectedModel, setSelectedModel] =
    useState<DetectionModel>("color");
  const [detectionEnabled, setDetectionEnabled] = useState(false);
  const [isDetectionLoading, setIsDetectionLoading] = useState(false);
  const [detectionError, setDetectionError] = useState<string | null>(null);

  const detectionRequestInProgress = useRef(false);
  const componentMounted = useRef(false);

  // Own the servo WebSocket while Control Center is mounted.
  useEffect(() => {
    let cancelled = false;

    componentMounted.current = true;

    const connectServo = async () => {
      try {
        const connected = await window.electron.connectServoWS();

        if (!cancelled && !connected) {
          setServoConnectionError(
            "Unable to initialize the servo connection."
          );
        }
      } catch (error) {
        console.error("Servo WebSocket connection request failed:", error);

        if (!cancelled) {
          setServoConnectionError(
            "Unable to initialize the servo connection."
          );
        }
      }
    };

    const loadServoAngles = async () => {
      try {
        const servoData = await window.electron.getCurrentAngles();

        if (!cancelled) {
          setServoAngles(servoData ?? DEFAULT_SERVO_ANGLES);
        }
      } catch (error) {
        console.error("Unable to retrieve servo angles:", error);

        if (!cancelled) {
          setServoAngles(DEFAULT_SERVO_ANGLES);
        }
      }
    };

    void connectServo();
    void loadServoAngles();

    return () => {
      cancelled = true;
      componentMounted.current = false;
      void window.electron.closeServoWS();
    };
  }, []);

  const handleServoChange = (angle: number, servoChannel: number) => {
    window.electron.setServoAngle(angle, servoChannel);
  };

  // Shared request path for detection start, stop, and settings changes.
  const applyDetection = async (
    enabled: boolean,
    model: DetectionModel,
    color: DetectionColor,
    failureMessage: string
  ) => {
    if (detectionRequestInProgress.current) return;

    detectionRequestInProgress.current = true;
    setIsDetectionLoading(true);
    setDetectionError(null);

    try {
      const result = await window.electron.setDetectionSettings({
        enabled,
        model,
        color,
      });

      if (!componentMounted.current) return;

      if (result.success) {
        setDetectionEnabled(enabled);
        setSelectedModel(model);
        setSelectedColor(color);
      } else {
        setDetectionError(result.data?.detail || failureMessage);
      }
    } catch (error) {
      console.error(failureMessage, error);

      if (componentMounted.current) {
        setDetectionError("Unable to communicate with the backend.");
      }
    } finally {
      detectionRequestInProgress.current = false;

      if (componentMounted.current) {
        setIsDetectionLoading(false);
      }
    }
  };

  const canStartDetection = isCameraConnected && !!cameraFeedUrl;

  const handleStartDetection = () => {
    if (!canStartDetection) return;

    void applyDetection(
      true,
      selectedModel,
      selectedColor,
      "Failed to start detection."
    );
  };

  const handleStopDetection = () => {
    void applyDetection(
      false,
      selectedModel,
      selectedColor,
      "Failed to stop detection."
    );
  };

  const handleColorChange = (color: DetectionColor) => {
    setDetectionError(null);

    if (!detectionEnabled) {
      setSelectedColor(color);
      return;
    }

    void applyDetection(
      true,
      selectedModel,
      color,
      "Failed to change detection color."
    );
  };

  const handleModelChange = (model: DetectionModel) => {
    setDetectionError(null);

    if (!detectionEnabled) {
      setSelectedModel(model);
      return;
    }

    void applyDetection(
      true,
      model,
      selectedColor,
      "Failed to change detection model."
    );
  };

  return (
    <main className="control-center-page">
        <header className="control-center-header">
        <div>
            <span className="control-center-eyebrow">
            ROBOTIC ARM OPERATIONS
            </span>
            <h2>Control Center</h2>
            <p>Manage camera detection and individual servo movements.</p>
        </div>

        <div className="control-center-logo">
            <Icons.Controller />
        </div>
        </header>

      <section className="control-center-workspace">
        {/* Camera and computer vision */}
        <section className="control-center-panel vision-panel">
          <div className="control-panel-heading">
            <div>
              <h3>Camera & Vision</h3>
              <p>Camera feed and object detection settings</p>
            </div>

            <span
              className={`control-status ${
                detectionEnabled ? "is-active" : ""
              }`}
              role="status"
              aria-live="polite"
            >
              <span className="control-status-dot" />
              {detectionEnabled ? "Detection Active" : "Detection Inactive"}
            </span>
          </div>

          <div className="control-camera-feed">
            {isCameraConnected ? (
              cameraFeedUrl ? (
                <img
                  className="control-camera-image"
                  src={cameraFeedUrl}
                  alt="Raspberry Pi camera feed"
                />
              ) : (
                <div className="control-camera-message">
                  <p>Connecting to camera...</p>
                </div>
              )
            ) : (
              <div className="control-camera-placeholder">
                <p>No camera feed available.</p>
                <button
                  className="control-button control-start-button"
                  onClick={connectCamera}
                >
                  Connect Camera
                </button>
              </div>
            )}
          </div>

          <div className="control-detection-actions">
            <button
              className="control-button control-start-button"
              onClick={handleStartDetection}
              disabled={
                !canStartDetection ||
                detectionEnabled ||
                isDetectionLoading
              }
            >
              {isDetectionLoading ? "Please wait..." : "Start Detection"}
            </button>

            <button
              className="control-button control-stop-button"
              onClick={handleStopDetection}
              disabled={!detectionEnabled || isDetectionLoading}
            >
              Stop Detection
            </button>
          </div>

          {detectionError && (
            <p className="control-error" role="alert">
              {detectionError}
            </p>
          )}

          <div className="control-detection-settings">
            <div className="control-field">
              <label htmlFor="control-detection-model">
                Detection Model
              </label>
              <select
                id="control-detection-model"
                value={selectedModel}
                disabled={isDetectionLoading}
                onChange={(event) =>
                  handleModelChange(event.target.value as DetectionModel)
                }
              >
                <option value="color">Color Detection</option>
                <option value="shape">Shape Detection</option>
              </select>
            </div>

            <div className="control-field">
              <label htmlFor="control-detection-color">
                Detection Color
              </label>
              <select
                id="control-detection-color"
                value={selectedColor}
                disabled={
                  isDetectionLoading || selectedModel === "shape"
                }
                onChange={(event) =>
                  handleColorChange(event.target.value as DetectionColor)
                }
              >
                <option value="red">Red</option>
                <option value="green">Green</option>
                <option value="blue">Blue</option>
                <option value="yellow">Yellow</option>
                <option value="orange">Orange</option>
                <option value="purple">Purple</option>
                <option value="pink">Pink</option>
              </select>
            </div>
          </div>

          {selectedModel === "shape" && (
            <div className="control-shapes">
              <span className="control-shapes-title">
                Detectable Shapes
              </span>

              <ul className="control-shapes-list">
                {SUPPORTED_SHAPES.map(({ name, icon }) => (
                  <li key={name} className="control-shape-chip">
                    <svg
                      viewBox="0 0 24 24"
                      width="16"
                      height="16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {icon}
                    </svg>
                    {name}
                  </li>
                ))}
              </ul>

              <p className="control-shapes-hint">
                The color filter isn't used in shape mode.
              </p>
            </div>
          )}
        </section>

        {/* Manual servo controls */}
        <section className="control-center-panel servo-panel">
          <div className="control-panel-heading">
            <div>
              <h3>Manual Control</h3>
              <p>Adjust individual joint positions</p>
            </div>
          </div>

          {servoConnectionError && (
            <p className="control-error" role="alert">
              {servoConnectionError}
            </p>
          )}

          {servoAngles ? (
            <div className="control-servo-list">
              {SERVO_CONTROLS.map((servo) => (
                <ValueSlider
                  key={servo.channel}
                  onChange={handleServoChange}
                  channel={servo.channel}
                  title={servo.title}
                  color={servo.color}
                  startValue={servoAngles[servo.key]}
                />
              ))}
            </div>
          ) : (
            <div className="control-servo-loading" role="status">
              <p>Loading servo positions...</p>
            </div>
          )}
        </section>
      </section>
    </main>
  );
};

export default ControlCenter;