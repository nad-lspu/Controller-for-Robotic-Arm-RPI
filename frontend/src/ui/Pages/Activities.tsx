
import { useState } from "react";
import Icons from "../Utilities/Icons";
import "./Activities.css";

type ActivitiesProps = {
  onNavigate: () => void;
};

const ACTIVITIES = [
  {
    id: "shape",
    title: "Grab the Right Shape",
    difficulty: "Beginner",
    category: "Shape Recognition",
    icon: Icons.Activities,
    description:
      "Learn how to use shape detection to identify and pick up a specific geometric object using the robotic arm.",
    introduction:
      "In this activity, you will explore how the robotic arm recognizes different geometric shapes. Your task is to identify a requested shape and use the robotic arm to pick it up.",
    objectives: [
      "Understand how shape detection works.",
      "Identify circles, triangles, squares, and rectangles.",
      "Practice controlling the robotic arm to pick up an object.",
    ],
    problems: [
      "How can you identify the correct shape?",
      "Can you position the robotic arm accurately over the object?",
      "What happens if you select the wrong shape?",
    ],
    materials: [
      "TRACE robotic arm system",
      "Camera connected to the system",
      "Circle, triangle, square, and rectangle objects",
    ],
    procedures: [
      "Prepare the geometric objects and place them within the camera's view.",
      "Open the Control Center and make sure the camera is connected.",
      "Select shape detection and choose the target shape.",
      "Observe the detected object through the camera feed.",
      "Use the servo controls to position the robotic arm over the target.",
      "Operate the claw to pick up the object.",
      "Repeat the activity using different shapes.",
    ],
  },
  {
    id: "color",
    title: "Choose the Right Color",
    difficulty: "Beginner",
    category: "Color Recognition",
    icon: Icons.Camera,
    description:
      "Explore color detection by identifying a target-colored object and picking it up using the robotic arm.",
    introduction:
      "In this activity, you will learn how the system detects different colors through its camera. Your challenge is to select a target color, locate the matching object, and pick it up using the robotic arm.",
    objectives: [
      "Understand how color detection works.",
      "Recognize supported colors using the camera.",
      "Practice positioning and controlling the robotic arm.",
    ],
    problems: [
      "Can you identify an object with the requested color?",
      "How does changing the selected color affect detection?",
      "Can you accurately pick up the detected object?",
    ],
    materials: [
      "TRACE robotic arm system",
      "Camera connected to the system",
      "Colored objects in red, green, blue, yellow, orange, purple, or pink",
    ],
    procedures: [
      "Prepare the colored objects and place them within the camera's view.",
      "Open the Control Center and make sure the camera is connected.",
      "Select color detection and choose a target color.",
      "Observe the camera feed and locate the detected object.",
      "Use the servo controls to position the robotic arm over the object.",
      "Operate the claw to pick up the matching object.",
      "Repeat the activity using different colors.",
    ],
  },
];

const Activities = ({ onNavigate }: ActivitiesProps) => {
  const [selectedActivity, setSelectedActivity] = useState<
    (typeof ACTIVITIES)[number] | null
  >(null);

  if (selectedActivity) {
    const ActivityIcon = selectedActivity.icon;

    return (
      <div className="activities-page">
        <button
          className="activity-back-button"
          onClick={() => setSelectedActivity(null)}
        >
          ← Back to Activities
        </button>

        <section className="activity-detail-header">
          <div className="activity-detail-icon">
            <ActivityIcon />
          </div>

          <div>
            <span className="activity-eyebrow">
              {selectedActivity.category}
            </span>
            <h2>{selectedActivity.title}</h2>
            <span className="activity-difficulty">
              {selectedActivity.difficulty}
            </span>
          </div>
        </section>

        <section className="activity-detail-section">
          <h3>Introduction</h3>
          <p>{selectedActivity.introduction}</p>
        </section>

        <section className="activity-detail-section">
          <h3>Objectives</h3>
          <ul>
            {selectedActivity.objectives.map((objective, index) => (
              <li key={index}>{objective}</li>
            ))}
          </ul>
        </section>

        <section className="activity-detail-section">
          <h3>Problems to Solve</h3>
          <ul>
            {selectedActivity.problems.map((problem, index) => (
              <li key={index}>{problem}</li>
            ))}
          </ul>
        </section>

        <section className="activity-detail-section">
          <h3>Materials Needed</h3>
          <ul>
            {selectedActivity.materials.map((material, index) => (
              <li key={index}>{material}</li>
            ))}
          </ul>
        </section>

        <section className="activity-detail-section">
          <h3>Procedures</h3>
          <ol>
            {selectedActivity.procedures.map((procedure, index) => (
              <li key={index}>{procedure}</li>
            ))}
          </ol>
        </section>

        <button
          className="activity-start-button"
          onClick={onNavigate}
        >
          Start Activity <Icons.ArrowRight />
        </button>
      </div>
    );
  }

  return (
    <div className="activities-page">
      <section className="activities-welcome">
        <span className="activity-eyebrow">LEARN AND EXPLORE</span>
        <h2>Activities</h2>
        <p>
          Explore hands-on activities and learn how to use the TRACE
          robotic arm through shape and color recognition.
        </p>
      </section>

      <section className="activities-list">
        {ACTIVITIES.map((activity) => {
          const ActivityIcon = activity.icon;

          return (
            <button
              className="activity-card"
              key={activity.id}
              onClick={() => setSelectedActivity(activity)}
            >
              <div className="activity-card-icon">
                <ActivityIcon />
              </div>

              <div className="activity-card-content">
                <span className="activity-card-category">
                  {activity.category}
                </span>
                <h3>{activity.title}</h3>
                <p>{activity.description}</p>
                <span className="activity-card-difficulty">
                  {activity.difficulty}
                </span>
              </div>

              <Icons.ArrowRight className="activity-card-arrow" />
            </button>
          );
        })}
      </section>
    </div>
  );
};

export default Activities;
