import { useState } from "react";
import DashboardHeader from "../DashboardHeader";
import { useCamera } from "../../Context/CameraContext";
import "./Vision.css";

const SUPPORTED_SHAPES = [
  { name: "Circle", icon: <circle cx="12" cy="12" r="8" /> },
  { name: "Triangle", icon: <polygon points="12,4 21,20 3,20" /> },
  { name: "Square", icon: <rect x="5" y="5" width="14" height="14" /> },
  { name: "Rectangle", icon: <rect x="3" y="7" width="18" height="10" /> },
];

const Vision = () => {
  const { cameraFeedUrl, isCameraConnected, connectCamera } = useCamera();

  const [selectedColor, setSelectedColor] = useState<DetectionColor>("red");
  const [selectedModel, setSelectedModel] = useState<DetectionModel>("color");
  const [detectionEnabled, setDetectionEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const canStart = isCameraConnected && !!cameraFeedUrl;

  // One shared request path for start / stop / color change
  const applyDetection = async (
    enabled: boolean,
    model: DetectionModel,
    color: DetectionColor,
    failureMessage: string
  ) => {
    if (isLoading) return;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const result = await window.electron.setDetectionSettings({
        enabled,
        model,
        color,
      });

      if (result.success) {
        setDetectionEnabled(enabled);
        setSelectedModel(model);
        setSelectedColor(color);
      } else {
        setErrorMessage(result.data?.detail || failureMessage);
      }
    } catch (error) {
      console.error(failureMessage, error);
      setErrorMessage("Unable to communicate with the backend.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartDetection = () => {
    if (!canStart) return;

      applyDetection(
        true,
        selectedModel,
        selectedColor,
        "Failed to start detection."
      );
  };

  const handleStopDetection = () =>
    applyDetection(
      false,
      selectedModel,
      selectedColor,
      "Failed to stop detection."
    );

  const handleColorChange = (color: DetectionColor) => {
    setErrorMessage(null);

    // Not running: just remember the choice locally
    if (!detectionEnabled) {
      setSelectedColor(color);
      return;
    }

    applyDetection(
      true,
      selectedModel,
      color,
      "Failed to change detection color."
    );
  };

  return (
    <main className="vision-main-container">
      <DashboardHeader title="Vision" deviceState={true} />

      <section className="vision-content-container">
        <div className="vision-workspace">
        {/* Top bar: buttons + status */}
        <header className="vision-toolbar">
            <div className="vision-action-buttons">
            <button
                className="vision-start-btn"
                onClick={handleStartDetection}
                disabled={!canStart || detectionEnabled || isLoading}
            >
                {isLoading ? "Please wait..." : "Start Detection"}
            </button>

            <button
                className="vision-stop-btn"
                onClick={handleStopDetection}
                disabled={!detectionEnabled || isLoading}
            >
                Stop Detection
            </button>
            </div>

            <p
            className={`vision-detection-status ${
                detectionEnabled ? "is-active" : ""
            }`}
            role="status"
            aria-live="polite"
            >
            <span className="vision-status-dot" aria-hidden="true" />
            Detection {detectionEnabled ? "Active" : "Inactive"}
            </p>
        </header>

        {/* Camera feed */}
        <section className="vision-camera-feed">
            {isCameraConnected ? (
            cameraFeedUrl ? (
                <img
                className="vision-camera-image"
                src={cameraFeedUrl}
                alt="Raspberry Pi Camera Feed"
                />
            ) : (
                <p>Connecting to camera...</p>
            )
            ) : (
            <div className="vision-camera-placeholder">
                <p>No Camera Feed Available.</p>
                <button className="vision-start-btn" onClick={connectCamera}>
                Connect Camera
                </button>
            </div>
            )}
        </section>

        {errorMessage && (
            <p className="vision-error" role="alert">
            {errorMessage}
            </p>
        )}

        {/* Settings: model + color side by side */}
        <section className="vision-controls">
            <div className="vision-field">
            <label htmlFor="detection-model">Detection Model</label>
            <select
                name="detection-model"
                id="detection-model"
                value={selectedModel}
                disabled={isLoading}
                onChange={(event) => {
                    const model = event.target.value as DetectionModel;
                    setErrorMessage(null);

                    if (!detectionEnabled) {
                        setSelectedModel(model);
                        return;
                    }

                    applyDetection(
                        true,
                        model,
                        selectedColor,
                        "Failed to change detection model."
                    );
                }}
            >
                <optgroup label="Select a Model">
                    <option value="color">Color Detection</option>
                    <option value="shape">Shape Detection</option>
                </optgroup>
            </select>
            </div>

            <div className="vision-field">
            <label htmlFor="detection-color">Detection Color</label>
            <select
                name="detection-color"
                id="detection-color"
                value={selectedColor}
                disabled={isLoading || selectedModel === "shape"}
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

            {selectedModel === "shape" && (
              <div className="vision-shapes">
                <span className="vision-shapes-title">Detectable shapes</span>

                <ul className="vision-shapes-list">
                  {SUPPORTED_SHAPES.map(({ name, icon }) => (
                    <li key={name} className="vision-shape-chip">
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

                <p className="vision-shapes-hint">
                  The color filter isn't used in shape mode.
                </p>
              </div>
            )}

        </section>
        </div>
      </section>
    </main>
  );
};

export default Vision;