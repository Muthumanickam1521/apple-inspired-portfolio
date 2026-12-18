export type Theme = "light" | "dark";
export type ThemeMode = "system" | Theme;

export const themeStorageKey = "portfolio-theme";

// Runs in <head> before first paint so the page never flashes the wrong theme.
export function getThemeScript(defaultTheme: "system" | "light" | "dark" = "system"): string {
  const fallback =
    defaultTheme === "light" || defaultTheme === "dark"
      ? JSON.stringify(defaultTheme)
      : `(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")`;
  return `(function(){try{var t=localStorage.getItem("${themeStorageKey}");if(t!=="light"&&t!=="dark")t=${fallback};document.documentElement.dataset.theme=t}catch(e){}})()`;
}

export const themeScript = getThemeScript("system");
