import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion as Motion } from "framer-motion";
import { FaGithub } from "react-icons/fa";
import DigitalCard from "./components/DigitalCard";
import ProfileForm from "./components/ProfileForm";
import { getRandomBackground } from "./components/BackgroundManager";

const PROFILE_STORAGE_KEY = "cardify-profile";
const THEME_STORAGE_KEY = "cardify-theme";

const defaultProfile = {
  name: "Sasanka Kundu",
  role: "Full Stack Developer",
  email: "sasankasekharkundu24@email.com",
  github: "https://github.com/Sasanka14",
  linkedin: "https://linkedin.com/in/sasankawrites",
};

function App() {
  // Dark mode by default; no toggle present
  const [profile, setProfile] = useState(() => {
    const savedProfile = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!savedProfile) return defaultProfile;
    try {
      const parsed = JSON.parse(savedProfile);
      return { ...defaultProfile, ...parsed };
    } catch {
      return defaultProfile;
    }
  });

  useEffect(() => {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  }, [profile]);

  const backgroundGradient = useMemo(() => getRandomBackground(), []);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-8"
      style={{
        backgroundImage: backgroundGradient,
        backgroundRepeat: "repeat",
        backgroundSize: "auto",
      }}
    >
      <div className="absolute inset-0 bg-[rgba(0,0,0,0.45)]" aria-hidden="true" />

      <main className="relative z-10 flex w-full max-w-6xl flex-col items-center justify-center gap-8 lg:flex-row lg:items-start">
        <section className="flex w-full max-w-md justify-center">
          <AnimatePresence mode="wait">
            <Motion.div
              key={profile.email}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="w-full flex items-center justify-center"
            >
              <DigitalCard profile={profile} isDark={true} />
            </Motion.div>
          </AnimatePresence>
        </section>

        <aside className="w-full max-w-md">
          <ProfileForm
            profile={profile}
            onChange={(field, value) => setProfile((p) => ({ ...p, [field]: value }))}
            isDark={true}
          />
        </aside>
      </main>

      <footer className="relative z-10 mt-10 w-full text-center text-sm text-gray-400 opacity-80">
        <div className="mx-auto flex max-w-3xl items-center justify-center gap-3">
          <span>Built by Sasanka • Digital Identity Card</span>
          <a
            href="https://github.com/Sasanka14"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center rounded-full p-1 text-gray-300 hover:text-white"
            aria-label="GitHub"
          >
            <FaGithub />
          </a>
        </div>
      </footer>
    </div>
  );
}

export default App;