export type AppPreferences = {
  theme: "oled" | "charcoal" | "system";
  textSize: "small" | "default" | "large";
  defaultMuted: boolean;
  autoplay: boolean;
  dataSaver: boolean;
  showDescriptions: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  theme: "oled",
  textSize: "default",
  defaultMuted: false,
  autoplay: true,
  dataSaver: false,
  showDescriptions: true,
  highContrast: false,
  reducedMotion: false,
};

const PREFS_KEY = "tiko_preferences";

export function readPreferences(): AppPreferences {
  try {
    if (typeof window === "undefined") return DEFAULT_PREFERENCES;
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...(JSON.parse(raw) as Partial<AppPreferences>) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: AppPreferences): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  applyPreferences(prefs);
}

export function applyPreferences(prefs: AppPreferences): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  // Text size scaling
  const sizes: Record<AppPreferences["textSize"], string> = {
    small: "14px",
    default: "16px",
    large: "18px",
  };
  root.style.fontSize = sizes[prefs.textSize] ?? "16px";

  // Theme background
  let bg = "#000000";
  if (prefs.theme === "charcoal") {
    bg = "#121214";
  } else if (prefs.theme === "system") {
    const prefersLight =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-color-scheme: light)").matches;
    bg = prefersLight ? "#18181b" : "#000000";
  }
  root.style.setProperty("--tiko-bg", bg);
  document.body.style.backgroundColor = bg;

  // Accessibility classes
  root.classList.toggle("tiko-high-contrast", Boolean(prefs.highContrast));
  root.classList.toggle("tiko-reduced-motion", Boolean(prefs.reducedMotion));
}
