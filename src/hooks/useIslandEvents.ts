import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  type NotificationPayload,
} from '../types/island';

export interface UseIslandEventsOptions {
  autoHideFullscreen?: boolean;
  showMedia?: boolean;
}

export interface UseIslandEventsResult {
  state: IslandState;
  media: MediaPayload | null;
  notification: NotificationPayload | null;
  isFullscreen: boolean;
  isHovered: boolean;
  updatePillBounds: (bounds: IslandBounds) => Promise<void>;
  mediaPlayPause: () => Promise<void>;
  mediaNext: () => Promise<void>;
  mediaPrev: () => Promise<void>;
  dismissNotification: (id?: number) => Promise<void>;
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
  const [notification, setNotification] = useState<NotificationPayload | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const notifTimerRef = useRef<number | null>(null);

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

      const unlistenNotification = await listen<NotificationPayload>(
        ISLAND_EVENTS.NOTIFICATION,
        (event) => {
          if (!active) return;
          setNotification(event.payload);
          if (notifTimerRef.current !== null) {
            window.clearTimeout(notifTimerRef.current);
          }
          notifTimerRef.current = window.setTimeout(() => {
            notifTimerRef.current = null;
            setNotification(null);
          }, 5500);
        },
      );

      if (!active) {
        unlistenMedia();
        unlistenFullscreen();
        unlistenHover();
        unlistenNotification();
        return;
      }

      unlisteners.push(
        unlistenMedia,
        unlistenFullscreen,
        unlistenHover,
        unlistenNotification,
      );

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
      if (notifTimerRef.current !== null) {
        window.clearTimeout(notifTimerRef.current);
        notifTimerRef.current = null;
      }
      for (const unlisten of unlisteners) {
        unlisten();
      }
    };
  }, []);

  const state: IslandState = useMemo(() => {
    if (isFullscreen && autoHideFullscreen) return 'hidden';
    if (isHovered) return 'expanded';
    if (notification) return 'compact';
    if (showMedia && hasActiveMedia(media)) return 'compact';
    return 'idle';
  }, [autoHideFullscreen, isFullscreen, isHovered, media, notification, showMedia]);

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

  const dismissNotification = useCallback(
    async (id?: number) => {
      const targetId = id ?? notification?.id;
      if (notifTimerRef.current !== null) {
        window.clearTimeout(notifTimerRef.current);
        notifTimerRef.current = null;
      }
      setNotification(null);
      if (!isTauriRuntime() || targetId === undefined) return;
      await invoke(ISLAND_COMMANDS.DISMISS_NOTIFICATION, { id: targetId });
    },
    [notification?.id],
  );

  return {
    state,
    media,
    notification,
    isFullscreen,
    isHovered,
    updatePillBounds,
    mediaPlayPause,
    mediaNext,
    mediaPrev,
    dismissNotification,
  };
}

export default useIslandEvents;
