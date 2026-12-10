import { useEffect, useState } from "react";

export type ColorTheme = "dark" | "light";

const THEME_STORAGE_KEY = "fm-oss-theme-v2";

export function useTheme() {
  const [theme, setTheme] = useState<ColorTheme>(() => {
    try {
      localStorage.removeItem("fm-oss-theme");
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      if (stored === "light" || stored === "dark") return stored;
    } catch {
      // Ignore storage access errors
    }
    return "light";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", theme);
  }, [theme]);

  const toggleTheme = () =>
    setTheme((prev) => {
      const next: ColorTheme = prev === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore
      }
      return next;
    });

  return { theme, toggleTheme };
}
