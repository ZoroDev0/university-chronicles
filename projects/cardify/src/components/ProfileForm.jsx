import { motion as Motion } from "framer-motion";

const fields = [
  { name: "name", label: "Name", type: "text", placeholder: "Your full name" },
  { name: "role", label: "Role", type: "text", placeholder: "Your role" },
  { name: "email", label: "Email", type: "email", placeholder: "you@example.com" },
  { name: "github", label: "GitHub", type: "url", placeholder: "https://github.com/username" },
  {
    name: "linkedin",
    label: "LinkedIn",
    type: "url",
    placeholder: "https://linkedin.com/in/username",
  },
];

export default function ProfileForm({ profile, onChange, isDark }) {
  return (
    <Motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut", delay: 0.05 }}
      className={`neo-surface rounded-3xl p-6 ${isDark ? "neo-dark" : "neo-light"}`}
    >
      <h2 className="font-heading text-2xl tracking-tight">Profile Details</h2>
      <p className="mt-1 text-sm opacity-75">Edit once, saved automatically for next visit.</p>

      <form className="mt-5 space-y-4" onSubmit={(event) => event.preventDefault()}>
        {fields.map((field) => (
          <label key={field.name} className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] opacity-70">
              {field.label}
            </span>
            <input
              type={field.type}
              value={profile[field.name]}
              onChange={(event) => onChange(field.name, event.target.value)}
              placeholder={field.placeholder}
              className={`neo-input w-full rounded-2xl px-4 py-3 text-sm outline-none transition ${
                isDark ? "neo-input-dark" : "neo-input-light"
              }`}
            />
          </label>
        ))}
      </form>
    </Motion.section>
  );
}