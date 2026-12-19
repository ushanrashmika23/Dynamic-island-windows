import { useCallback, useEffect, useState } from 'react';
import type { SettingsState } from '../types/island';

export interface IslandSettings extends Pick<SettingsState, 'monitorIndex'> {
  topOffsetPx: number;
  autoHideOnFullscreen: boolean;
  showWhenIdle: boolean;
}

export const DEFAULT_SETTINGS: IslandSettings = {
  monitorIndex: 0,
  topOffsetPx: 8,
  autoHideOnFullscreen: true,
  showWhenIdle: true,
};

const STORAGE_KEY = 'dynamic-island.settings.v1';

function sanitizeSettings(raw: unknown): IslandSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SETTINGS };
  }

  const candidate = raw as Partial<IslandSettings>;

  return {
    monitorIndex:
      typeof candidate.monitorIndex === 'number' &&
      Number.isInteger(candidate.monitorIndex) &&
      candidate.monitorIndex >= 0
        ? candidate.monitorIndex
        : DEFAULT_SETTINGS.monitorIndex,
    topOffsetPx:
      typeof candidate.topOffsetPx === 'number' &&
      Number.isFinite(candidate.topOffsetPx) &&
      candidate.topOffsetPx >= 0 &&
      candidate.topOffsetPx <= 120
        ? Math.round(candidate.topOffsetPx)
        : DEFAULT_SETTINGS.topOffsetPx,
    autoHideOnFullscreen:
      typeof candidate.autoHideOnFullscreen === 'boolean'
        ? candidate.autoHideOnFullscreen
        : DEFAULT_SETTINGS.autoHideOnFullscreen,
    showWhenIdle:
      typeof candidate.showWhenIdle === 'boolean'
        ? candidate.showWhenIdle
        : DEFAULT_SETTINGS.showWhenIdle,
  };
}

/**
 * Isolated persistence loader (localStorage for v1; swap for tauri-plugin-store later).
 */
export function loadSettings(): IslandSettings {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_SETTINGS };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/**
 * Isolated persistence saver (localStorage for v1; swap for tauri-plugin-store later).
 */
export function saveSettings(settings: IslandSettings): void {
  if (typeof window === 'undefined' || !window.localStorage) return;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizeSettings(settings)));
  } catch {
    // Ignore quota or storage access errors.
  }
}

export interface UseSettingsResult {
  settings: IslandSettings;
  updateSettings: (patch: Partial<IslandSettings>) => void;
  resetSettings: () => void;
}

export function useSettings(): UseSettingsResult {
  const [settings, setSettings] = useState<IslandSettings>(() => loadSettings());

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<IslandSettings>) => {
    setSettings((prev) => sanitizeSettings({ ...prev, ...patch }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings({ ...DEFAULT_SETTINGS });
  }, []);

  return {
    settings,
    updateSettings,
    resetSettings,
  };
}

export default useSettings;
