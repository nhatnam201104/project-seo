import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminTheme } from "../lib/admin-dashboard.types";

export const ADMIN_THEME_STORAGE_KEY = "projectsale-admin-theme";
const DARK_THEME_QUERY = "(prefers-color-scheme: dark)";

function readStoredTheme(): string | null {
  try {
    return window.localStorage.getItem(ADMIN_THEME_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredTheme(theme: AdminTheme): void {
  try {
    window.localStorage.setItem(ADMIN_THEME_STORAGE_KEY, theme);
  } catch {
    return;
  }
}

export function resolveAdminTheme(
  storedTheme: string | null,
  prefersDark: boolean,
): AdminTheme {
  if (storedTheme === "light" || storedTheme === "dark") {
    return storedTheme;
  }

  return prefersDark ? "dark" : "light";
}

export interface AdminThemeState {
  readonly theme: AdminTheme;
  readonly toggleTheme: () => void;
}

export function useAdminTheme(): AdminThemeState {
  const [theme, setTheme] = useState<AdminTheme>("light");
  const themeRef = useRef<AdminTheme>("light");

  useEffect(() => {
    const storedTheme = readStoredTheme();
    const prefersDark =
      typeof window.matchMedia === "function"
        ? window.matchMedia(DARK_THEME_QUERY).matches
        : false;
    const resolvedTheme = resolveAdminTheme(storedTheme, prefersDark);
    themeRef.current = resolvedTheme;
    setTheme(resolvedTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    const nextTheme: AdminTheme = themeRef.current === "light" ? "dark" : "light";
    themeRef.current = nextTheme;
    setTheme(nextTheme);
    writeStoredTheme(nextTheme);
  }, []);

  return { theme, toggleTheme };
}
