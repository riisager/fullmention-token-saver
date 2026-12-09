import { useEffect, useState } from "react";

export type ColorTheme = "dark" | "light";

export function useTheme() {
  const [theme, setTheme] = useState<ColorTheme>(() => {
    try {
      const stored = localStorage.getItem("fm-oss-theme");
      if (stored === "light" || stored === "dark") return stored;
    } catch {
      // Ignore storage access errors
    }
    return "dark";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", theme);
    try {
      localStorage.setItem("fm-oss-theme", theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === "dark" ? "light" : "dark"));

  return { theme, toggleTheme };
}
