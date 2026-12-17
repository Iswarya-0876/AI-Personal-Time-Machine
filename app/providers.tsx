"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";

type Theme = "light" | "dark";

type ThemeContextType = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function Providers({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("dark");

  useEffect(() => {
    const savedTheme = localStorage.getItem("ai-time-machine-theme");

    const initialTheme: Theme =
      savedTheme === "light" ? "light" : "dark";

    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(initialTheme);

    const timer = window.setTimeout(() => {
      setThemeState(initialTheme);
    }, 0);

    let removeBackListener: (() => void) | undefined;
    if (Capacitor.isNativePlatform()) {
      void SplashScreen.hide().catch(() => {});
      void StatusBar.setStyle({
        style: initialTheme === "light" ? Style.Light : Style.Dark,
      }).catch(() => {});
      void StatusBar.setBackgroundColor({
        color: initialTheme === "light" ? "#ffffff" : "#080d1b",
      }).catch(() => {});

      void CapApp.addListener("backButton", ({ canGoBack }) => {
        const path = window.location.pathname;
        const isRoot =
          path === "/" ||
          path === "/dashboard/" ||
          path === "/dashboard" ||
          path === "/login/" ||
          path === "/login";
        if (canGoBack && !isRoot) {
          window.history.back();
        } else {
          void CapApp.exitApp();
        }
      }).then((handle) => {
        removeBackListener = () => {
          void handle.remove();
        };
      });
    }

    return () => {
      window.clearTimeout(timer);
      removeBackListener?.();
    };
  }, []);

  function setTheme(newTheme: Theme) {
    setThemeState(newTheme);

    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(newTheme);

    localStorage.setItem("ai-time-machine-theme", newTheme);

    if (Capacitor.isNativePlatform()) {
      void StatusBar.setStyle({
        style: newTheme === "light" ? Style.Light : Style.Dark,
      }).catch(() => {});
      void StatusBar.setBackgroundColor({
        color: newTheme === "light" ? "#ffffff" : "#080d1b",
      }).catch(() => {});
    }
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside Providers");
  }

  return context;
}