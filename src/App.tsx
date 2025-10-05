import { useState } from "react";
import LandingPage from "./components/LandingPage";
import AuthForm from "./components/AuthForm";
import ProfileSetup, { ProfileData } from "./components/ProfileSetup";
import APIUpload, { ParsedAPIFile } from "./components/APIUpload";
import TestingDashboard from "./components/TestingDashboard";
import Chatbot from "./components/Chatbot";
import GitHubIntegration from "./components/GitHubIntegration";
import FeedbackForm from "./components/FeedbackForm";

type AppState = "landing" | "auth" | "profile" | "upload" | "testing";

function App() {
  const [state, setState] = useState<AppState>("landing");
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [apiFile, setApiFile] = useState<ParsedAPIFile | null>(null);
  const [showChatbot, setShowChatbot] = useState(false);
  const [showGitHub, setShowGitHub] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);

  // ---- Handlers ----
  const handleGetStarted = () => setState("auth");
  const handleAuthSuccess = () => setState("profile");

  const handleProfileComplete = async (profileData: ProfileData) => {
    try {
      const response = await fetch("http://localhost:5000/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileData),
      });

      const savedProfile = await response.json();
      console.log("✅ Profile saved:", savedProfile);

      setProfile(savedProfile);
      setState("upload"); // go to dashboard after saving
    } catch (err) {
      console.error("❌ Request failed:", err);
    }
  };

  const handleUploadComplete = (file: ParsedAPIFile) => {
    setApiFile(file);
    setState("testing");
  };

  const handleBackToHome = () => setState("landing");

  // ---- Render ----
  return (
    <>
      {state === "landing" && <LandingPage onGetStarted={handleGetStarted} />}
      {state === "auth" && (
        <AuthForm onAuthSuccess={handleAuthSuccess} onBack={handleBackToHome} />
      )}
      {state === "profile" && <ProfileSetup onComplete={handleProfileComplete} />}
      {state === "upload" && <APIUpload onUploadComplete={handleUploadComplete} />}
      {state === "testing" && apiFile && (
        <TestingDashboard
          apiFile={apiFile}
          onOpenChatbot={() => setShowChatbot(true)}
          onOpenGitHub={() => setShowGitHub(true)}
          onProvideFeedback={() => setShowFeedback(true)}
        />
      )}

      {/* Modals */}
      {showChatbot && <Chatbot onClose={() => setShowChatbot(false)} />}
      {showGitHub && <GitHubIntegration onClose={() => setShowGitHub(false)} />}
      {showFeedback && <FeedbackForm onClose={() => setShowFeedback(false)} />}
    </>
  );
}

export default App;
