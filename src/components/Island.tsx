import React, { useCallback, useEffect, useRef } from 'react';
import { AnimatePresence, motion, type Transition } from 'framer-motion';
import type {
  IslandBounds,
  IslandState,
  MediaPayload,
  NotificationPayload,
} from '../types/island';
import { MediaView } from './MediaView';

export interface IslandProps {
  state: IslandState;
  media?: MediaPayload | null;
  notification?: NotificationPayload | null;
  opacity?: number;
  onPlayPause?: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
  onToggleExpand?: () => void;
  onOpenSettings?: () => void;
  onDismissNotification?: () => void;
  onBoundsChange?: (bounds: IslandBounds) => void;
  children?: React.ReactNode;
}

const SPRING_TRANSITION: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.9,
};

const BOUNDS_THROTTLE_MS = 60;

interface StateGeometry {
  width: number;
  height: number;
  borderRadius: number;
  opacity: number;
  scale: number;
}

const STATE_GEOMETRY: Record<IslandState, StateGeometry> = {
  hidden: {
    width: 112,
    height: 28,
    borderRadius: 9999,
    opacity: 0,
    scale: 0.86,
  },
  idle: {
    width: 136,
    height: 32,
    borderRadius: 9999,
    opacity: 1,
    scale: 1,
  },
  compact: {
    width: 256,
    height: 38,
    borderRadius: 9999,
    opacity: 1,
    scale: 1,
  },
  expanded: {
    width: 396,
    height: 148,
    borderRadius: 28,
    opacity: 1,
    scale: 1,
  },
};

function boundsEqual(a: IslandBounds | null, b: IslandBounds): boolean {
  if (!a) return false;
  return (
    Math.round(a.x) === Math.round(b.x) &&
    Math.round(a.y) === Math.round(b.y) &&
    Math.round(a.width) === Math.round(b.width) &&
    Math.round(a.height) === Math.round(b.height)
  );
}

export function Island({
  state,
  media,
  notification,
  opacity = 1,
  onPlayPause,
  onNext,
  onPrevious,
  onToggleExpand,
  onOpenSettings,
  onDismissNotification,
  onBoundsChange,
  children,
}: IslandProps) {
  const pillRef = useRef<HTMLDivElement | null>(null);
  const lastBoundsRef = useRef<IslandBounds | null>(null);
  const throttleTimerRef = useRef<number | null>(null);
  const lastEmitTimeRef = useRef<number>(0);

  const geometry = STATE_GEOMETRY[state];
  const isPlaying = Boolean(media?.isPlaying);

  const emitBounds = useCallback(
    (next: IslandBounds) => {
      if (!onBoundsChange) return;
      if (boundsEqual(lastBoundsRef.current, next)) return;
      lastBoundsRef.current = next;
      lastEmitTimeRef.current = performance.now();
      onBoundsChange(next);
    },
    [onBoundsChange],
  );

  const measureAndEmit = useCallback(
    (immediate = false) => {
      if (!onBoundsChange) return;

      if (state === 'hidden') {
        if (throttleTimerRef.current !== null) {
          window.clearTimeout(throttleTimerRef.current);
          throttleTimerRef.current = null;
        }
        emitBounds({ x: 0, y: 0, width: 0, height: 0 });
        return;
      }

      const el = pillRef.current;
      if (!el) return;

      const run = () => {
        throttleTimerRef.current = null;
        const rect = el.getBoundingClientRect();
        emitBounds({
          x: rect.left,
          y: rect.top,
          width: rect.width,
          height: rect.height,
        });
      };

      if (immediate) {
        if (throttleTimerRef.current !== null) {
          window.clearTimeout(throttleTimerRef.current);
          throttleTimerRef.current = null;
        }
        run();
        return;
      }

      const elapsed = performance.now() - lastEmitTimeRef.current;
      if (elapsed >= BOUNDS_THROTTLE_MS) {
        run();
      } else if (throttleTimerRef.current === null) {
        throttleTimerRef.current = window.setTimeout(run, BOUNDS_THROTTLE_MS - elapsed);
      }
    },
    [emitBounds, onBoundsChange, state],
  );

  // Report initial target bounds immediately on state transition so Rust
  // hit-testing matches the target pill before/during the spring animation.
  useEffect(() => {
    if (!onBoundsChange) return;
    if (state === 'hidden') {
      emitBounds({ x: 0, y: 0, width: 0, height: 0 });
      return;
    }

    const parentRect = pillRef.current?.parentElement?.getBoundingClientRect();
    if (parentRect) {
      const targetX = parentRect.left + (parentRect.width - geometry.width) / 2;
      const targetY = parentRect.top + 4;
      emitBounds({
        x: targetX,
        y: targetY,
        width: geometry.width,
        height: geometry.height,
      });
    } else {
      measureAndEmit(true);
    }
  }, [emitBounds, geometry.height, geometry.width, measureAndEmit, onBoundsChange, state]);

  // Observe pill container size changes via ResizeObserver (throttled).
  useEffect(() => {
    const el = pillRef.current;
    if (!el || !onBoundsChange || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      measureAndEmit(false);
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      if (throttleTimerRef.current !== null) {
        window.clearTimeout(throttleTimerRef.current);
        throttleTimerRef.current = null;
      }
    };
  }, [measureAndEmit, onBoundsChange]);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-start',
        paddingTop: 4,
        pointerEvents: 'none',
      }}
    >
      <motion.div
        ref={pillRef}
        initial={false}
        animate={{
          width: geometry.width,
          height: geometry.height,
          borderRadius: geometry.borderRadius,
          opacity: geometry.opacity * opacity,
          scale: geometry.scale,
        }}
        transition={SPRING_TRANSITION}
        onAnimationComplete={() => measureAndEmit(true)}
        onClick={state !== 'hidden' ? onToggleExpand : undefined}
        style={{
          backgroundColor: '#050505',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          boxShadow:
            state === 'hidden'
              ? 'none'
              : '0 10px 28px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
          color: '#f5f5f7',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: state === 'hidden' ? 'default' : 'pointer',
          pointerEvents: state === 'hidden' ? 'none' : 'auto',
          transformOrigin: 'top center',
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif",
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {children ? (
            <motion.div
              key="custom-children"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              style={{ width: '100%', height: '100%' }}
            >
              {children}
            </motion.div>
          ) : state === 'idle' ? (
            <motion.div
              key="idle"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.14 }}
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 12px',
              }}
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: 9999,
                  backgroundColor: isPlaying ? '#34d399' : 'rgba(255,255,255,0.28)',
                  boxShadow: isPlaying ? '0 0 8px rgba(52, 211, 153, 0.6)' : 'none',
                }}
              />
              <span
                style={{
                  width: 24,
                  height: 4,
                  borderRadius: 9999,
                  backgroundColor: 'rgba(255, 255, 255, 0.16)',
                }}
              />
            </motion.div>
          ) : notification && (state === 'compact' || state === 'expanded') ? (
            <motion.div
              key={`notif-${notification.id}-${state}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              onClick={state === 'expanded' ? (e) => e.stopPropagation() : undefined}
              style={{
                width: '100%',
                height: '100%',
                padding: state === 'compact' ? '0 12px' : '14px 16px',
                display: 'flex',
                flexDirection: state === 'compact' ? 'row' : 'column',
                alignItems: state === 'compact' ? 'center' : 'stretch',
                justifyContent: 'space-between',
                gap: state === 'compact' ? 8 : 8,
                overflow: 'hidden',
              }}
            >
              {state === 'compact' ? (
                <>
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 9999,
                      backgroundColor: '#38bdf8',
                      boxShadow: '0 0 8px rgba(56, 189, 248, 0.7)',
                      flexShrink: 0,
                    }}
                  />
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#38bdf8',
                      flexShrink: 0,
                    }}
                  >
                    {notification.appName}
                  </span>
                  <span
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: 12,
                      color: 'rgba(255, 255, 255, 0.92)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {notification.title || notification.body}
                  </span>
                </>
              ) : (
                <>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: '#38bdf8',
                        textTransform: 'uppercase',
                        letterSpacing: 0.4,
                      }}
                    >
                      {notification.appName}
                    </span>
                    {onDismissNotification && (
                      <button
                        type="button"
                        onClick={onDismissNotification}
                        style={{
                          border: '1px solid rgba(255, 255, 255, 0.14)',
                          background: 'rgba(255, 255, 255, 0.08)',
                          color: 'rgba(255, 255, 255, 0.85)',
                          borderRadius: 9999,
                          padding: '2px 10px',
                          fontSize: 11,
                          cursor: 'pointer',
                        }}
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: '#ffffff',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {notification.title || 'Notification'}
                    </div>
                    {notification.body && (
                      <div
                        style={{
                          marginTop: 4,
                          fontSize: 12,
                          lineHeight: 1.35,
                          color: 'rgba(255, 255, 255, 0.72)',
                          display: '-webkit-box',
                          WebkitLineClamp: 3,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {notification.body}
                      </div>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          ) : state === 'compact' || state === 'expanded' ? (
            <MediaView
              key="media-view"
              mode={state}
              media={media}
              onPlayPause={onPlayPause}
              onNext={onNext}
              onPrevious={onPrevious}
              onOpenSettings={onOpenSettings}
            />
          ) : null}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export default Island;
