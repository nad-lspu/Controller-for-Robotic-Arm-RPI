import { useState } from "react";
import DashboardHeader from "../DashboardHeader";
import { useCamera } from "../../Context/CameraContext";
import "./Vision.css";

const Vision = () => {
  const { cameraFeedUrl, isCameraConnected, connectCamera } = useCamera();

  const [selectedColor, setSelectedColor] = useState<DetectionColor>("red");
  const [detectionEnabled, setDetectionEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const canStart = isCameraConnected && !!cameraFeedUrl;

  // One shared request path for start / stop / color change
  const applyDetection = async (
    enabled: boolean,
    color: DetectionColor,
    failureMessage: string
  ) => {
    if (isLoading) return;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const result = await window.electron.setDetectionSettings({
        enabled,
        color,
      });

      if (result.success) {
        setDetectionEnabled(enabled);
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
    applyDetection(true, selectedColor, "Failed to start detection.");
  };

  const handleStopDetection = () =>
    applyDetection(false, selectedColor, "Failed to stop detection.");

  const handleColorChange = (color: DetectionColor) => {
    setErrorMessage(null);

    // Not running: just remember the choice locally
    if (!detectionEnabled) {
      setSelectedColor(color);
      return;
    }

    applyDetection(true, color, "Failed to change detection color.");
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
                defaultValue="color"
            >
                <optgroup label="Select a Model">
                <option value="color">Color Detection</option>
                <option value="shape" disabled>
                    Shape Detection (Coming Soon)
                </option>
                <option value="custom" disabled>
                    Custom Model (Coming Soon)
                </option>
                </optgroup>
            </select>
            </div>

            <div className="vision-field">
            <label htmlFor="detection-color">Detection Color</label>
            <select
                name="detection-color"
                id="detection-color"
                value={selectedColor}
                disabled={isLoading}
                onChange={(event) =>
                handleColorChange(event.target.value as DetectionColor)
                }
            >
                <option value="red">Red</option>
                <option value="green">Green</option>
                <option value="blue">Blue</option>
                <option value="yellow">Yellow</option>
            </select>
            </div>
        </section>
        </div>
      </section>
    </main>
  );
};

export default Vision;