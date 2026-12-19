import { useEffect, useState } from 'react';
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
    updatePillBounds,
    mediaPlayPause,
    mediaNext,
    mediaPrev,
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
      onBoundsChange={updatePillBounds}
      onPlayPause={mediaPlayPause}
      onNext={mediaNext}
      onPrevious={mediaPrev}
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
