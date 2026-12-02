import { useEffect, useState } from "react";
import { CameraProvider } from "../Context/CameraContext";
import { NavDrawerMenu } from "../Components/NavDrawer";
import Icons from "../Utilities/Icons";
import Home from "./Home";
import ControlCenter from "./ControlCenter";
import Activities from "./Activities";
import "./Dashboard.css";

const Dashboard = () => {
  const [activePage, setActivePage] = useState("Home");

  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    window.electron.isWindowMaximized().then(setIsMaximized);
  }, []);

  const handleToggleMaximize = async () => {
    await window.electron.toggleMaximizeWindow();
    const maximized = await window.electron.isWindowMaximized();
    setIsMaximized(maximized);
  };

  const navigationItems = [
    { icon: Icons.Dashboard, title: "Home" },
    { icon: Icons.Controller, title: "Control Center" },
    { icon: Icons.Activities, title: "Activities" },
  ];

  return (
    <CameraProvider>
      <div className="app-shell">
        <header className="custom-titlebar">
          <div className="titlebar-brand">
            <Icons.AppLogo className="titlebar-logo" />
            <span>TRACE</span>
            <span className="titlebar-subtitle">Robot Arm Controller</span>
          </div>

          <div className="titlebar-controls">
            <button
              className="titlebar-button"
              onClick={() => window.electron.minimizeWindow()}
              aria-label="Minimize window"
              title="Minimize"
            >
              −
            </button>

            <button
              className="titlebar-button"
              onClick={handleToggleMaximize}
              aria-label={isMaximized ? "Restore window" : "Maximize window"}
              title={isMaximized ? "Restore" : "Maximize"}
            >
              {isMaximized ? "❐" : "□"}
            </button>

            <button
              className="titlebar-button titlebar-close"
              onClick={() => window.electron.closeApplication()}
              aria-label="Close application"
              title="Close"
            >
              ×
            </button>
          </div>
        </header>

      <main className="dashboard-container">
        <aside className="nav-drawer">
          <div>
            <header>
              <Icons.AppLogo className="app-logo" />
              <h1>Trace</h1>
            </header>

            <NavDrawerMenu
              items={navigationItems}
              activeItem={activePage}
              onClick={setActivePage}
            />
          </div>
        </aside>

        <section className="content-window">
          <div key={activePage} className="page-transition">
            {activePage === "Home" && (
              <Home onNavigate={() => setActivePage("Control Center")} />
            )}

            {activePage === "Control Center" && <ControlCenter />}

            {activePage === "Activities" && (
              <Activities onNavigate={() => setActivePage("Control Center")} />
            )}
          </div>
        </section>
      </main>
    </div>
    </CameraProvider>
  );
};

export default Dashboard;
