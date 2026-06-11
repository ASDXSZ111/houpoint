"use client";

import { useEffect, useState } from "react";

type ThemeMode = "light" | "dark";

const storageKey = "relangbang-theme";

function applyTheme(theme: ThemeMode) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
}

function getInitialTheme(): ThemeMode {
  if (typeof window === "undefined") {
    return "dark";
  }

  const savedTheme = window.localStorage.getItem(storageKey);

  if (savedTheme === "light" || savedTheme === "dark") {
    return savedTheme;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

// 主题切换按钮只在客户端读取 localStorage，避免服务端渲染和客户端状态不一致。
export function ThemeToggle() {
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("dark");

  useEffect(() => {
    const initialTheme = getInitialTheme();
    setTheme(initialTheme);
    applyTheme(initialTheme);
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    window.localStorage.setItem(storageKey, nextTheme);
    applyTheme(nextTheme);
  };

  const isDark = mounted ? theme === "dark" : true;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "切换到浅色主题" : "切换到深色主题"}
      title={isDark ? "切换到浅色主题" : "切换到深色主题"}
      className="inline-flex h-10 items-center gap-2 rounded-md border border-cyan-300/60 bg-white/75 px-3 text-sm font-medium text-cyan-900 shadow-sm shadow-cyan-500/10 transition hover:border-cyan-400 hover:bg-cyan-50 dark:border-white/10 dark:bg-white/10 dark:text-zinc-100 dark:shadow-none dark:hover:bg-white/15"
    >
      <span className="grid size-5 place-items-center rounded bg-cyan-100 text-xs text-cyan-700 dark:bg-zinc-800 dark:text-cyan-300">
        {isDark ? "☾" : "☀"}
      </span>
      <span className="hidden sm:inline">{isDark ? "深色" : "浅色"}</span>
    </button>
  );
}
