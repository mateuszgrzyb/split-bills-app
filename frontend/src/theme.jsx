import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";

// Keep in sync with the inline script in index.html, which applies the theme
// before React loads so the page never flashes the wrong colors.
const STORAGE_KEY = "theme";
// null where matchMedia is missing (jsdom in tests): fall back to light
const systemQuery = window.matchMedia?.("(prefers-color-scheme: dark)") ?? null;

function storedTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null; // storage blocked
  }
}

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  // null = no explicit choice yet: follow the operating system
  const [choice, setChoice] = useState(storedTheme);
  const [systemDark, setSystemDark] = useState(systemQuery?.matches ?? false);
  const theme = choice ?? (systemDark ? "dark" : "light");

  useEffect(() => {
    if (!systemQuery) return;
    const onChange = (e) => setSystemDark(e.matches);
    systemQuery.addEventListener("change", onChange);
    return () => systemQuery.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    setChoice(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage blocked: the choice lasts for this visit only
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function ThemeToggle({ className }) {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const label =
    theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      aria-label={label}
      title={label}
      onClick={toggleTheme}
    >
      {theme === "dark" ? <Sun /> : <Moon />}
    </Button>
  );
}
