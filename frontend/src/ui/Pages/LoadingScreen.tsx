import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Icons from "../Utilities/Icons";
import "./Auth.css";

const LoadingScreen = () => {
  const [loading, setLoading] = useState<boolean>(true);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    let handled = false;

    const handleStatus = (connected: boolean) => {
      if (!active || handled) return;

      handled = true;
      console.log(`Server Connected: ${connected}`);

      if (connected) {
        navigate("/dashboard");
      } else {
        setLoading(false);
      }
    };

    // Subscribe first so we cannot miss the startup event.
    const unsubscribe = window.electron.serverStartListener(handleStatus);

    // Then check whether startup has already completed.
    window.electron
      .getServerStartStatus()
      .then((status) => {
        if (status !== null) {
          handleStatus(status);
        }
      })
      .catch((error) => {
        console.error("Failed to retrieve backend startup status:", error);
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [navigate]);

  return loading ? (
    <main className="loading-container">
      <Icons.Loading className="loading-circle" />
      <p>Connecting to Server...</p>
    </main>
  ) : (
    <main className="failed-dialog-container">
      <div>
        <h2>Failed to Open</h2>
        <p>
          The backend server has failed to load. Please try to open the app
          again.
        </p>
        <button onClick={window.electron.closeApplication}>Close App</button>
      </div>
    </main>
  );
};

export default LoadingScreen;
