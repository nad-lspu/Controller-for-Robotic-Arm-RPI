
import Icons from "../Utilities/Icons";
import "./Home.css";

interface HomeProps {
  onNavigate?: () => void;
}

const features = [
  {
    icon: <Icons.Controller aria-hidden="true" />,
    title: "Manual Control",
    text: "Explore how servo movements control the different joints of the robotic arm.",
  },
  {
    icon: <Icons.CameraOutline aria-hidden="true" />,
    title: "Computer Vision",
    text: "Discover how color and shape recognition can help identify objects.",
  },
];

const steps = [
  { title: "Connect", text: "Link the robotic arm to the system." },
  { title: "Control", text: "Move each joint using the servo controls." },
  { title: "Explore", text: "Try vision-based detection activities." },
];

const Home = ({ onNavigate }: HomeProps) => {
  return (
    <div className="home-page">
      <section className="home-welcome">
        <div className="home-welcome-text">
          <span className="home-eyebrow">ROBOTIC ARM CONTROL SYSTEM</span>
          <h2>Welcome to TRACE</h2>
          <p>
            An interactive platform for operating a robotic arm, adjusting
            servo movements, and exploring vision-based object detection.
          </p>
        </div>

        <div className="home-logo">
          <Icons.AppLogo aria-hidden="true" />
        </div>
      </section>

      <section className="home-features" aria-label="What you can do">
        {features.map((f) => (
          <article key={f.title} className="home-feature-card">
            <div className="home-feature-icon">{f.icon}</div>
            <div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          </article>
        ))}
      </section>

      <section className="home-steps">
        <h3>How it works</h3>
        <ol className="home-steps-list">
          {steps.map((s, i) => (
            <li key={s.title} className="home-step">
              <span className="home-step-number">{i + 1}</span>
              <div>
                <strong>{s.title}</strong>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <aside className="home-getting-started">
        <div className="home-getting-started-content">
          <h3>Getting Started</h3>
          <p>
            Ready to operate the robotic arm? Open the Control Center to
            adjust servo movements and explore computer vision features.
          </p>
        </div>

        {onNavigate && (
          <button
            type="button"
            className="home-action-button"
            onClick={onNavigate}
          >
            Open Control Center
            <span aria-hidden="true">→</span>
          </button>
        )}
      </aside>
    </div>
  );
};

export default Home;
