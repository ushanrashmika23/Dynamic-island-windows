use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc,
};
use std::time::Duration;
use tauri::{AppHandle, Emitter};

#[cfg(target_os = "windows")]
mod win_fullscreen {
    use windows::Win32::Foundation::{POINT, RECT};
    use windows::Win32::Graphics::Gdi::{
        GetMonitorInfoW, MonitorFromPoint, MONITORINFO, MONITOR_DEFAULTTOPRIMARY,
    };
    use windows::Win32::UI::WindowsAndMessaging::{
        GetClassNameW, GetForegroundWindow, GetWindowRect, GetWindowThreadProcessId, IsIconic,
        IsWindowVisible,
    };

    const IGNORED_CLASSES: &[&str] = &[
        "WorkerW",
        "Progman",
        "Shell_TrayWnd",
        "Shell_SecondaryTrayWnd",
    ];

    pub fn is_primary_monitor_fullscreen() -> bool {
        unsafe {
            let fg = GetForegroundWindow();
            if fg.0.is_null() || !IsWindowVisible(fg).as_bool() || IsIconic(fg).as_bool() {
                return false;
            }

            // Ignore our own process windows (e.g. the Dynamic Island overlay itself).
            let mut fg_pid: u32 = 0;
            GetWindowThreadProcessId(fg, Some(&mut fg_pid));
            if fg_pid == std::process::id() {
                return false;
            }

            let mut class_buf = [0u16; 64];
            let class_len = GetClassNameW(fg, &mut class_buf);
            if class_len > 0 {
                let class_name = String::from_utf16_lossy(&class_buf[..class_len as usize]);
                if IGNORED_CLASSES.contains(&class_name.as_str()) {
                    return false;
                }
            }

            let mut win_rect = RECT::default();
            if GetWindowRect(fg, &mut win_rect).is_err() {
                return false;
            }

            let hmon = MonitorFromPoint(POINT { x: 0, y: 0 }, MONITOR_DEFAULTTOPRIMARY);
            let mut mon_info = MONITORINFO {
                cbSize: std::mem::size_of::<MONITORINFO>() as u32,
                ..Default::default()
            };
            if !GetMonitorInfoW(hmon, &mut mon_info).as_bool() {
                return false;
            }

            let mon_rect = mon_info.rcMonitor;
            let valid_monitor = mon_rect.right > mon_rect.left && mon_rect.bottom > mon_rect.top;

            valid_monitor
                && win_rect.left <= mon_rect.left
                && win_rect.top <= mon_rect.top
                && win_rect.right >= mon_rect.right
                && win_rect.bottom >= mon_rect.bottom
        }
    }
}

/// Spawns a ~500ms background polling loop that detects whether the active
/// foreground window covers the primary monitor bounds and emits `'island:fullscreen'`
/// with a boolean payload only when the state changes.
pub fn spawn_fullscreen_listener(app_handle: AppHandle, running: Arc<AtomicBool>) {
    std::thread::spawn(move || {
        #[cfg(target_os = "windows")]
        {
            let mut last_state: Option<bool> = None;

            while running.load(Ordering::Relaxed) {
                let is_fullscreen = win_fullscreen::is_primary_monitor_fullscreen();

                if last_state != Some(is_fullscreen) {
                    last_state = Some(is_fullscreen);
                    let _ = app_handle.emit("island:fullscreen", is_fullscreen);
                }

                std::thread::sleep(Duration::from_millis(500));
            }
        }

        #[cfg(not(target_os = "windows"))]
        {
            let _ = (app_handle, running);
        }
    });
}
