export type IslandState = 'hidden' | 'idle' | 'compact' | 'expanded';

export interface MediaPayload {
  title: string;
  artist: string;
  album?: string;
  isPlaying: boolean;
  thumbnailBase64?: string | null;
  durationMs?: number;
  positionMs?: number;
  sourceApp?: string;
}

export interface IslandBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FullscreenPayload {
  isFullscreen: boolean;
  hwnd?: number;
}

export type HoverPayload = boolean;

export interface NotificationPayload {
  id: number;
  appName: string;
  title: string;
  body: string;
  timestamp: number;
}

export interface SettingsState {
  autoHideFullscreen: boolean;
  showMedia: boolean;
  hoverExpandDelayMs: number;
  idleTimeoutMs: number;
  monitorIndex: number;
  pillWidthCompact: number;
  pillHeightCompact: number;
  pillWidthExpanded: number;
  pillHeightExpanded: number;
  opacity: number;
}

export const ISLAND_EVENTS = {
  MEDIA: 'island:media',
  FULLSCREEN: 'island:fullscreen',
  HOVER: 'island:hover',
  BOUNDS: 'island:bounds',
  NOTIFICATION: 'island:notification',
} as const;

export type IslandEventName = (typeof ISLAND_EVENTS)[keyof typeof ISLAND_EVENTS];

export const ISLAND_COMMANDS = {
  UPDATE_PILL_BOUNDS: 'update_pill_bounds',
  SET_IGNORE_CURSOR_EVENTS: 'set_ignore_cursor_events',
  GET_SETTINGS: 'get_settings',
  SAVE_SETTINGS: 'save_settings',
  MEDIA_PLAY_PAUSE: 'media_play_pause',
  MEDIA_NEXT: 'media_next',
  MEDIA_PREVIOUS: 'media_previous',
  GET_MEDIA_STATE: 'get_media_state',
  DISMISS_NOTIFICATION: 'dismiss_notification',
} as const;

export type IslandCommandName = (typeof ISLAND_COMMANDS)[keyof typeof ISLAND_COMMANDS];
