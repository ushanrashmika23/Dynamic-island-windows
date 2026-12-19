import React from 'react';
import type { IslandSettings } from '../hooks/useSettings';

export interface SettingsTrayProps {
  settings: IslandSettings;
  onUpdateSettings: (patch: Partial<IslandSettings>) => void;
  onClose?: () => void;
  onReset?: () => void;
}

function ToggleSwitch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      style={{
        width: 34,
        height: 18,
        borderRadius: 9999,
        border: '1px solid rgba(255, 255, 255, 0.14)',
        backgroundColor: checked ? '#34d399' : 'rgba(255, 255, 255, 0.12)',
        padding: 2,
        display: 'flex',
        alignItems: 'center',
        justifyContent: checked ? 'flex-end' : 'flex-start',
        cursor: 'pointer',
        transition: 'background-color 150ms ease',
        flexShrink: 0,
      }}
    >
      <span
        style={{
          width: 12,
          height: 12,
          borderRadius: 9999,
          backgroundColor: '#ffffff',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.4)',
        }}
      />
    </button>
  );
}

function StepperControl({
  value,
  min,
  max,
  suffix,
  label,
  onChange,
}: {
  value: number;
  min: number;
  max?: number;
  suffix?: string;
  label: string;
  onChange: (next: number) => void;
}) {
  const clamp = (n: number) => {
    const floored = Math.max(min, n);
    return max !== undefined ? Math.min(max, floored) : floored;
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        disabled={value <= min}
        onClick={() => onChange(clamp(value - 1))}
        style={{
          ...stepperButtonStyle,
          opacity: value <= min ? 0.35 : 1,
          cursor: value <= min ? 'default' : 'pointer',
        }}
      >
        −
      </button>
      <span
        style={{
          minWidth: 36,
          textAlign: 'center',
          fontSize: 11,
          fontWeight: 600,
          color: '#f5f5f7',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
        {suffix ?? ''}
      </span>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        disabled={max !== undefined && value >= max}
        onClick={() => onChange(clamp(value + 1))}
        style={{
          ...stepperButtonStyle,
          opacity: max !== undefined && value >= max ? 0.35 : 1,
          cursor: max !== undefined && value >= max ? 'default' : 'pointer',
        }}
      >
        +
      </button>
    </div>
  );
}

export function SettingsTray({
  settings,
  onUpdateSettings,
  onClose,
  onReset,
}: SettingsTrayProps) {
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        width: '100%',
        height: '100%',
        padding: '10px 14px',
        backgroundColor: '#050505',
        color: '#f5f5f7',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 6,
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif",
        cursor: 'default',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: 0.2,
            color: '#ffffff',
          }}
        >
          Island Settings
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              style={{
                border: '1px solid rgba(255, 255, 255, 0.12)',
                background: 'rgba(255, 255, 255, 0.06)',
                color: 'rgba(255, 255, 255, 0.72)',
                borderRadius: 9999,
                padding: '2px 8px',
                fontSize: 10,
                cursor: 'pointer',
              }}
            >
              Reset
            </button>
          )}
          {onClose && (
            <button
              type="button"
              aria-label="Close settings"
              onClick={onClose}
              style={{
                width: 22,
                height: 22,
                borderRadius: 9999,
                border: '1px solid rgba(255, 255, 255, 0.12)',
                background: 'rgba(255, 255, 255, 0.08)',
                color: '#ffffff',
                fontSize: 11,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={rowStyle}>
          <span style={labelStyle}>Auto-hide in fullscreen</span>
          <ToggleSwitch
            label="Auto-hide in fullscreen"
            checked={settings.autoHideOnFullscreen}
            onChange={(autoHideOnFullscreen) =>
              onUpdateSettings({ autoHideOnFullscreen })
            }
          />
        </div>

        <div style={rowStyle}>
          <span style={labelStyle}>Show when idle</span>
          <ToggleSwitch
            label="Show when idle"
            checked={settings.showWhenIdle}
            onChange={(showWhenIdle) => onUpdateSettings({ showWhenIdle })}
          />
        </div>

        <div style={rowStyle}>
          <span style={labelStyle}>Top offset</span>
          <StepperControl
            label="Top offset"
            value={settings.topOffsetPx}
            min={0}
            max={48}
            suffix="px"
            onChange={(topOffsetPx) => onUpdateSettings({ topOffsetPx })}
          />
        </div>

        <div style={rowStyle}>
          <span style={labelStyle}>Monitor index</span>
          <StepperControl
            label="Monitor index"
            value={settings.monitorIndex}
            min={0}
            onChange={(monitorIndex) => onUpdateSettings({ monitorIndex })}
          />
        </div>
      </div>
    </div>
  );
}

const rowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
};

const labelStyle: React.CSSProperties = {
  fontSize: 11.5,
  color: 'rgba(255, 255, 255, 0.82)',
};

const stepperButtonStyle: React.CSSProperties = {
  width: 20,
  height: 20,
  borderRadius: 9999,
  border: '1px solid rgba(255, 255, 255, 0.14)',
  background: 'rgba(255, 255, 255, 0.08)',
  color: '#ffffff',
  fontSize: 12,
  lineHeight: 1,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

export default SettingsTray;
