import { useCallback, useEffect, useMemo, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import {
  ISLAND_COMMANDS,
  ISLAND_EVENTS,
  type FullscreenPayload,
  type HoverPayload,
  type IslandBounds,
  type IslandState,
  type MediaPayload,
} from '../types/island';

export interface UseIslandEventsOptions {
  autoHideFullscreen?: boolean;
  showMedia?: boolean;
}

export interface UseIslandEventsResult {
  state: IslandState;
  media: MediaPayload | null;
  isFullscreen: boolean;
  isHovered: boolean;
  updatePillBounds: (bounds: IslandBounds) => Promise<void>;
  mediaPlayPause: () => Promise<void>;
  mediaNext: () => Promise<void>;
  mediaPrev: () => Promise<void>;
}

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

function hasActiveMedia(media: MediaPayload | null): boolean {
  if (!media || media.title.trim().length === 0) return false;
  const playbackState = (media as MediaPayload & { playbackState?: string }).playbackState;
  if (playbackState === 'stopped') return false;
  return media.isPlaying || playbackState === 'paused' || playbackState === undefined;
}

export function useIslandEvents(
  options: UseIslandEventsOptions = {},
): UseIslandEventsResult {
  const { autoHideFullscreen = true, showMedia = true } = options;

  const [media, setMedia] = useState<MediaPayload | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (!isTauriRuntime()) return;

    let active = true;
    const unlisteners: UnlistenFn[] = [];

    const setup = async () => {
      const unlistenMedia = await listen<MediaPayload>(
        ISLAND_EVENTS.MEDIA,
        (event) => {
          if (active) setMedia(event.payload);
        },
      );

      const unlistenFullscreen = await listen<boolean | FullscreenPayload>(
        ISLAND_EVENTS.FULLSCREEN,
        (event) => {
          if (!active) return;
          const next =
            typeof event.payload === 'boolean'
              ? event.payload
              : Boolean(event.payload?.isFullscreen);
          setIsFullscreen(next);
        },
      );

      const unlistenHover = await listen<HoverPayload>(
        ISLAND_EVENTS.HOVER,
        (event) => {
          if (active) setIsHovered(Boolean(event.payload));
        },
      );

      if (!active) {
        unlistenMedia();
        unlistenFullscreen();
        unlistenHover();
        return;
      }

      unlisteners.push(unlistenMedia, unlistenFullscreen, unlistenHover);

      // Hydrate current SMTC state in case media was already playing before React mounted.
      try {
        const initialMedia = await invoke<MediaPayload>(
          ISLAND_COMMANDS.GET_MEDIA_STATE,
        );
        if (active && initialMedia) {
          setMedia(initialMedia);
        }
      } catch {
        // Ignore if SMTC is unavailable.
      }
    };

    setup().catch(() => {
      // Ignore listener setup errors outside Tauri runtime.
    });

    return () => {
      active = false;
      for (const unlisten of unlisteners) {
        unlisten();
      }
    };
  }, []);

  const state: IslandState = useMemo(() => {
    if (isFullscreen && autoHideFullscreen) return 'hidden';
    if (isHovered) return 'expanded';
    if (showMedia && hasActiveMedia(media)) return 'compact';
    return 'idle';
  }, [autoHideFullscreen, isFullscreen, isHovered, media, showMedia]);

  const updatePillBounds = useCallback(async (bounds: IslandBounds) => {
    if (!isTauriRuntime()) return;
    await invoke(ISLAND_COMMANDS.UPDATE_PILL_BOUNDS, {
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
    });
  }, []);

  const mediaPlayPause = useCallback(async () => {
    if (!isTauriRuntime()) return;
    await invoke(ISLAND_COMMANDS.MEDIA_PLAY_PAUSE);
  }, []);

  const mediaNext = useCallback(async () => {
    if (!isTauriRuntime()) return;
    await invoke(ISLAND_COMMANDS.MEDIA_NEXT);
  }, []);

  const mediaPrev = useCallback(async () => {
    if (!isTauriRuntime()) return;
    await invoke('media_prev');
  }, []);

  return {
    state,
    media,
    isFullscreen,
    isHovered,
    updatePillBounds,
    mediaPlayPause,
    mediaNext,
    mediaPrev,
  };
}

export default useIslandEvents;
