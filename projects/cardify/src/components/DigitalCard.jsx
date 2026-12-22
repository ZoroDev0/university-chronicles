import { useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { motion as Motion } from "framer-motion";
import { FaCopy, FaGithub, FaLinkedin } from "react-icons/fa";
import profilePic from "../assets/profile.jpg";

function createVCard(profile) {
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${profile.name}`,
    `TITLE:${profile.role}`,
    `EMAIL:${profile.email}`,
    `URL:${profile.github}`,
    `URL:${profile.linkedin}`,
    "END:VCARD",
  ].join("\n");
}

export default function DigitalCard({ profile, isDark }) {
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  const downloadVCard = () => {
    const vCardData = createVCard(profile);
    const blob = new Blob([vCardData], { type: "text/vcard;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${profile.name.replaceAll(" ", "-") || "contact"}.vcf`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Motion.article
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className={`neo-surface mx-auto w-full max-w-md rounded-3xl p-8 text-center ${
        isDark ? "neo-dark" : "neo-light"
      }`}
    >
      <Motion.div
        whileHover={{ scale: 1.03 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className={`neo-avatar-ring mx-auto mb-6 h-28 w-28 overflow-hidden rounded-full p-1 ${
          isDark ? "neo-avatar-ring-dark" : "neo-avatar-ring-light"
        }`}
      >
        <img
          src={profilePic}
          alt="Profile"
          className="h-full w-full rounded-full object-cover"
        />
      </Motion.div>

      <h1 className="font-heading text-3xl tracking-tight">{profile.name}</h1>
      <p className="mt-1 text-sm opacity-80">{profile.role}</p>

      <div
        className={`neo-inset mt-6 flex items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm ${
          isDark ? "neo-inset-dark" : "neo-inset-light"
        }`}
      >
        <span className="truncate">{profile.email}</span>
        <button
          type="button"
          aria-label="Copy email"
          onClick={copyEmail}
          className="group rounded-xl p-2 transition"
        >
          <FaCopy className="transition-transform group-hover:-translate-y-0.5" />
        </button>
      </div>
      <p className="mt-2 h-5 text-xs opacity-70">{copied ? "Email copied" : " "}</p>

      <div className="mt-2 flex items-center justify-center gap-4 text-lg">
        <Motion.a
          whileHover={{ y: -2, scale: 1.03 }}
          transition={{ duration: 0.2 }}
          href={profile.github}
          target="_blank"
          rel="noreferrer"
          className={`neo-icon rounded-2xl p-3 ${isDark ? "neo-icon-dark" : "neo-icon-light"}`}
          aria-label="GitHub"
        >
          <FaGithub />
        </Motion.a>
        <Motion.a
          whileHover={{ y: -2, scale: 1.03 }}
          transition={{ duration: 0.2 }}
          href={profile.linkedin}
          target="_blank"
          rel="noreferrer"
          className={`neo-icon rounded-2xl p-3 ${isDark ? "neo-icon-dark" : "neo-icon-light"}`}
          aria-label="LinkedIn"
        >
          <FaLinkedin />
        </Motion.a>
      </div>

      <div
        className={`neo-inset mx-auto mt-7 flex w-fit justify-center rounded-2xl p-3 ${
          isDark ? "neo-inset-dark" : "neo-inset-light"
        }`}
      >
        <QRCodeCanvas
          value={createVCard(profile)}
          size={116}
          fgColor={isDark ? "#ffb399" : "#5f4a3b"}
          bgColor={isDark ? "#111214" : "#eceff2"}
          includeMargin
        />
      </div>

      <Motion.button
        whileHover={{ scale: 1.01, y: -1 }}
        whileTap={{ scale: 0.99 }}
        transition={{ duration: 0.2 }}
        type="button"
        onClick={downloadVCard}
        className="neo-accent-btn mt-7 w-full rounded-2xl px-4 py-3 font-semibold tracking-wide"
      >
        Download Contact
      </Motion.button>
    </Motion.article>
  );
}