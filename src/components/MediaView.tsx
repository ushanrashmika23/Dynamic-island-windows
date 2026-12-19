import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { IslandState, MediaPayload } from '../types/island';

export interface MediaViewProps {
  mode: Extract<IslandState, 'compact' | 'expanded'>;
  media?: MediaPayload | null;
  onPlayPause?: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
  onOpenSettings?: () => void;
}

const FADE_TRANSITION = {
  duration: 0.14,
  ease: 'easeOut' as const,
};

function AlbumArt({
  thumbnailBase64,
  size,
  radius,
}: {
  thumbnailBase64?: string | null;
  size: number;
  radius: number;
}) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        overflow: 'hidden',
        flexShrink: 0,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'rgba(255, 255, 255, 0.65)',
        fontSize: size > 32 ? 20 : 11,
      }}
    >
      {thumbnailBase64 ? (
        <img
          src={thumbnailBase64}
          alt=""
          draggable={false}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        '♪'
      )}
    </div>
  );
}

function AudioBars({ isPlaying }: { isPlaying: boolean }) {
  const heights = [0.6, 1, 0.72];

  return (
    <div
      aria-hidden="true"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 2.5,
        height: 14,
        flexShrink: 0,
      }}
    >
      {heights.map((peak, idx) => (
        <motion.span
          key={idx}
          animate={
            isPlaying
              ? { scaleY: [0.32, peak, 0.45, 0.95, 0.32] }
              : { scaleY: 0.28 }
          }
          transition={
            isPlaying
              ? {
                  repeat: Infinity,
                  duration: 0.85 + idx * 0.16,
                  ease: 'easeInOut',
                }
              : { duration: 0.18 }
          }
          style={{
            width: 2.5,
            height: 12,
            borderRadius: 9999,
            backgroundColor: isPlaying ? '#34d399' : 'rgba(255, 255, 255, 0.35)',
            transformOrigin: 'center',
          }}
        />
      ))}
    </div>
  );
}

export function MediaView({
  mode,
  media,
  onPlayPause,
  onNext,
  onPrevious,
  onOpenSettings,
}: MediaViewProps) {
  const hasTrack = Boolean(media && media.title.trim().length > 0);
  const isPlaying = Boolean(media?.isPlaying);

  return (
    <AnimatePresence mode="wait" initial={false}>
      {mode === 'compact' ? (
        <motion.div
          key="compact"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={FADE_TRANSITION}
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '0 12px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
          }}
        >
          <AlbumArt thumbnailBase64={media?.thumbnailBase64} size={22} radius={6} />
          <div
            style={{
              flex: 1,
              minWidth: 0,
              overflow: 'hidden',
              whiteSpace: 'nowrap',
              textOverflow: 'ellipsis',
              fontSize: 12,
              fontWeight: 500,
              color: 'rgba(255, 255, 255, 0.92)',
            }}
          >
            {hasTrack ? media?.title : 'No media playing'}
          </div>
          <AudioBars isPlaying={isPlaying} />
        </motion.div>
      ) : (
        <motion.div
          key="expanded"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={FADE_TRANSITION}
          onClick={(e) => e.stopPropagation()}
          style={{
            width: '100%',
            height: '100%',
            padding: '14px 16px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            overflow: 'hidden',
            cursor: 'default',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <AlbumArt thumbnailBase64={media?.thumbnailBase64} size={56} radius={12} />

            <div style={{ flex: 1, minWidth: 0 }}>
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
                {hasTrack ? media?.title : 'Nothing Playing'}
              </div>
              <div
                style={{
                  marginTop: 2,
                  fontSize: 12,
                  color: 'rgba(255, 255, 255, 0.62)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {hasTrack ? media?.artist || 'Unknown Artist' : 'Play media to see controls'}
              </div>
            </div>

            {onOpenSettings && (
              <button
                type="button"
                aria-label="Settings"
                onClick={onOpenSettings}
                style={{
                  ...iconButtonStyle,
                  width: 28,
                  height: 28,
                  background: 'rgba(255, 255, 255, 0.06)',
                  color: 'rgba(255, 255, 255, 0.78)',
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1Z" />
                </svg>
              </button>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 20,
            }}
          >
            <button
              type="button"
              aria-label="Previous track"
              onClick={onPrevious}
              style={iconButtonStyle}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
              </svg>
            </button>

            <button
              type="button"
              aria-label={isPlaying ? 'Pause' : 'Play'}
              onClick={onPlayPause}
              style={{
                ...iconButtonStyle,
                width: 40,
                height: 40,
                background: '#ffffff',
                color: '#050505',
              }}
            >
              {isPlaying ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>

            <button
              type="button"
              aria-label="Next track"
              onClick={onNext}
              style={iconButtonStyle}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z" />
              </svg>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const iconButtonStyle: React.CSSProperties = {
  width: 34,
  height: 34,
  borderRadius: 9999,
  border: '1px solid rgba(255, 255, 255, 0.1)',
  background: 'rgba(255, 255, 255, 0.08)',
  color: '#ffffff',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
};

export default MediaView;
