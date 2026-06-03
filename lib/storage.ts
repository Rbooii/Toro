"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";

export type Macros = {
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
};

export type LogEntry = {
  id: string;
  foodName: string;
  calories: number;
  macros: Macros;
  reasoning: string;
  timestamp: string; // ISO string
};

export type DailyLog = {
  date: string; // YYYY-MM-DD
  entries: LogEntry[];
  calorieGoal: number;
};

const DEFAULT_GOAL = 2000;

function getTodayString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function useDailyLog() {
  const [dailyLog, setDailyLog] = useState<DailyLog>({
    date: getTodayString(),
    entries: [],
    calorieGoal: DEFAULT_GOAL,
  });
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from local storage
  useEffect(() => {
    const today = getTodayString();
    const storageKey = `toro_log_${today}`;
    const stored = localStorage.getItem(storageKey);
    const globalGoal = localStorage.getItem("toro_goal");

    let goal = DEFAULT_GOAL;
    if (globalGoal) {
        goal = parseInt(globalGoal, 10);
    }

    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setDailyLog({ ...parsed, calorieGoal: goal });
      } catch (e) {
        setDailyLog({ date: today, entries: [], calorieGoal: goal });
      }
    } else {
        setDailyLog(prev => ({ ...prev, calorieGoal: goal }));
    }
    setIsLoaded(true);
  }, []);

  // Save to local storage on changes
  useEffect(() => {
    if (!isLoaded) return;
    const storageKey = `toro_log_${dailyLog.date}`;
    localStorage.setItem(storageKey, JSON.stringify(dailyLog));
    localStorage.setItem("toro_goal", dailyLog.calorieGoal.toString());
  }, [dailyLog, isLoaded]);

  const addEntry = (entry: Omit<LogEntry, "id" | "timestamp">) => {
    const newEntry: LogEntry = {
      ...entry,
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toISOString(),
    };
    setDailyLog((prev) => ({
      ...prev,
      entries: [...prev.entries, newEntry],
    }));
  };

  const removeEntry = (id: string) => {
    setDailyLog((prev) => ({
      ...prev,
      entries: prev.entries.filter((e) => e.id !== id),
    }));
  };

  const updateGoal = (newGoal: number) => {
    setDailyLog((prev) => ({
      ...prev,
      calorieGoal: newGoal,
    }));
  };

  const totals = dailyLog.entries.reduce(
    (acc, entry) => ({
      calories: acc.calories + entry.calories,
      protein: acc.protein + entry.macros.proteinGrams,
      carbs: acc.carbs + entry.macros.carbsGrams,
      fat: acc.fat + entry.macros.fatGrams,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return { dailyLog, totals, addEntry, removeEntry, updateGoal, isLoaded };
}
