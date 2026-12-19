import { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Island } from './components/Island';
import { SettingsTray } from './components/SettingsTray';
import { useIslandEvents } from './hooks/useIslandEvents';
import { useSettings } from './hooks/useSettings';
import type { IslandState } from './types/island';

export function App() {
  const { settings, updateSettings, resetSettings } = useSettings();
  const {
    state: eventState,
    media,
    notification,
    updatePillBounds,
    mediaPlayPause,
    mediaNext,
    mediaPrev,
    dismissNotification,
  } = useIslandEvents({
    autoHideFullscreen: settings.autoHideOnFullscreen,
    showMedia: true,
  });

  const [showSettings, setShowSettings] = useState(false);

  // Automatically dismiss settings tray if fullscreen auto-hide engages.
  useEffect(() => {
    if (eventState === 'hidden') {
      setShowSettings(false);
    }
  }, [eventState]);

  // Keep window monitor and top offset synced with user settings across DPI setups.
  useEffect(() => {
    if (typeof window === 'undefined' || !('__TAURI_INTERNALS__' in window)) return;
    invoke('set_island_position', {
      monitorIndex: settings.monitorIndex,
      topOffsetPx: settings.topOffsetPx,
    }).catch(() => {
      // Ignore positioning errors outside Tauri runtime.
    });
  }, [settings.monitorIndex, settings.topOffsetPx]);

  const effectiveState: IslandState = (() => {
    if (eventState === 'hidden') return 'hidden';
    if (showSettings) return 'expanded';
    if (eventState === 'idle' && !settings.showWhenIdle) return 'hidden';
    return eventState;
  })();

  return (
    <Island
      state={effectiveState}
      media={media}
      notification={notification}
      onBoundsChange={updatePillBounds}
      onPlayPause={mediaPlayPause}
      onNext={mediaNext}
      onPrevious={mediaPrev}
      onDismissNotification={() => dismissNotification()}
      onOpenSettings={() => setShowSettings(true)}
    >
      {showSettings && effectiveState === 'expanded' ? (
        <SettingsTray
          settings={settings}
          onUpdateSettings={updateSettings}
          onReset={resetSettings}
          onClose={() => setShowSettings(false)}
        />
      ) : undefined}
    </Island>
  );
}

export default App;
