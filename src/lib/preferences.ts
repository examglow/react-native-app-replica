export type AppPreferences = {
  theme: "oled" | "charcoal" | "system";
  textSize: "small" | "default" | "large";
  defaultMuted: boolean;
  autoplay: boolean;
  dataSaver: boolean;
  showDescriptions: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
  hideLikeCounts: boolean;
  notifLikes: boolean;
  notifComments: boolean;
  notifFollows: boolean;
  notifMessages: boolean;
  allowMessagesFrom: "everyone" | "following" | "off";
  allowCommentsDefault: boolean;
  allowReuseDefault: boolean;
  hiddenWords: string[];
  language: string;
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
  hideLikeCounts: false,
  notifLikes: true,
  notifComments: true,
  notifFollows: true,
  notifMessages: true,
  allowMessagesFrom: "everyone",
  allowCommentsDefault: true,
  allowReuseDefault: true,
  hiddenWords: [],
  language: "English",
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

  const sizes: Record<AppPreferences["textSize"], string> = {
    small: "14px",
    default: "16px",
    large: "18px",
  };
  root.style.fontSize = sizes[prefs.textSize] ?? "16px";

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

  root.classList.toggle("tiko-high-contrast", Boolean(prefs.highContrast));
  root.classList.toggle("tiko-reduced-motion", Boolean(prefs.reducedMotion));
}
