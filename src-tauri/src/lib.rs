pub mod hooks;

use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc, Mutex,
};
use std::time::Duration;
use tauri::{Emitter, Manager, PhysicalPosition, RunEvent, State, WebviewWindow};

#[derive(Debug, Clone, Copy, Default, serde::Serialize, serde::Deserialize)]
pub struct IslandBounds {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

pub struct PillBoundsState(pub Arc<Mutex<IslandBounds>>);

/// Syncs the animated pill's logical client-rect bounds from the frontend.
#[tauri::command]
fn update_pill_bounds(
    x: f64,
    y: f64,
    width: f64,
    height: f64,
    state: State<'_, PillBoundsState>,
) {
    if let Ok(mut bounds) = state.0.lock() {
        *bounds = IslandBounds {
            x,
            y,
            width,
            height,
        };
    }
}

const BASE_WINDOW_WIDTH: f64 = 460.0;

/// Positions the Dynamic Island overlay at the top-center of `monitor_index`
/// (falling back to the primary monitor) using that monitor's DPI scale factor.
pub fn position_on_monitor(
    window: &WebviewWindow,
    monitor_index: usize,
    top_offset_px: f64,
) -> tauri::Result<()> {
    let target_monitor = window
        .available_monitors()?
        .into_iter()
        .nth(monitor_index)
        .or(window.primary_monitor()?);

    if let Some(monitor) = target_monitor {
        let monitor_pos = monitor.position();
        let monitor_size = monitor.size();
        let scale_factor = monitor.scale_factor();
        let expected_win_width = (BASE_WINDOW_WIDTH * scale_factor).round() as i32;

        let x = monitor_pos.x + ((monitor_size.width as i32 - expected_win_width) / 2);
        let y = monitor_pos.y + (top_offset_px.clamp(0.0, 120.0) * scale_factor).round() as i32;

        window.set_position(PhysicalPosition::new(x, y))?;
    }

    Ok(())
}

#[tauri::command]
fn set_island_position(
    window: WebviewWindow,
    monitor_index: usize,
    top_offset_px: f64,
) -> Result<(), String> {
    position_on_monitor(&window, monitor_index, top_offset_px).map_err(|e| e.to_string())
}

/// Positions the Dynamic Island overlay at the primary monitor's top-center (y + 8px)
/// and applies `WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE` on Windows so it stays hidden
/// from Alt+Tab and never steals focus from active apps when clicked.
pub fn setup_island_window(window: &WebviewWindow) -> tauri::Result<()> {
    position_on_monitor(window, 0, 8.0)?;

    #[cfg(target_os = "windows")]
    {
        use windows::Win32::Foundation::HWND;
        use windows::Win32::UI::WindowsAndMessaging::{
            GetWindowLongW, SetWindowLongW, GWL_EXSTYLE, WS_EX_APPWINDOW, WS_EX_NOACTIVATE,
            WS_EX_TOOLWINDOW,
        };

        let raw_hwnd = window.hwnd()?.0;
        let hwnd = HWND(raw_hwnd);

        unsafe {
            let ex_style = GetWindowLongW(hwnd, GWL_EXSTYLE);
            let new_style = (ex_style | WS_EX_TOOLWINDOW.0 as i32 | WS_EX_NOACTIVATE.0 as i32)
                & !(WS_EX_APPWINDOW.0 as i32);
            SetWindowLongW(hwnd, GWL_EXSTYLE, new_style);
        }
    }

    // Start click-through until the cursor enters the synced pill bounds.
    let _ = window.set_ignore_cursor_events(true);

    Ok(())
}

/// Spawns a low-overhead background thread that polls `GetCursorPos` every 40ms
/// against the shared `IslandBounds` converted to physical screen coordinates.
fn spawn_cursor_hit_test_thread(
    window: WebviewWindow,
    bounds: Arc<Mutex<IslandBounds>>,
    running: Arc<AtomicBool>,
) {
    std::thread::spawn(move || {
        let mut was_inside = false;

        while running.load(Ordering::Relaxed) {
            let current_bounds = bounds.lock().map(|b| *b).unwrap_or_default();

            let is_inside = if current_bounds.width > 0.0 && current_bounds.height > 0.0 {
                #[cfg(target_os = "windows")]
                {
                    use windows::Win32::Foundation::POINT;
                    use windows::Win32::UI::WindowsAndMessaging::GetCursorPos;

                    let mut pt = POINT::default();
                    let got_pos = unsafe { GetCursorPos(&mut pt).is_ok() };

                    if got_pos {
                        let scale = window.scale_factor().unwrap_or(1.0);
                        if let Ok(win_pos) = window.inner_position() {
                            let left = win_pos.x as f64 + current_bounds.x * scale;
                            let top = win_pos.y as f64 + current_bounds.y * scale;
                            let right = left + current_bounds.width * scale;
                            let bottom = top + current_bounds.height * scale;

                            let px = pt.x as f64;
                            let py = pt.y as f64;
                            px >= left && px <= right && py >= top && py <= bottom
                        } else {
                            false
                        }
                    } else {
                        false
                    }
                }

                #[cfg(not(target_os = "windows"))]
                {
                    false
                }
            } else {
                false
            };

            if is_inside != was_inside {
                was_inside = is_inside;
                let _ = window.set_ignore_cursor_events(!is_inside);
                let _ = window.emit("island:hover", is_inside);
            }

            std::thread::sleep(Duration::from_millis(40));
        }
    });
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let pill_bounds = Arc::new(Mutex::new(IslandBounds::default()));
    let running = Arc::new(AtomicBool::new(true));
    let hooks_running: Arc<Mutex<Option<Arc<AtomicBool>>>> = Arc::new(Mutex::new(None));

    let running_for_setup = Arc::clone(&running);
    let bounds_for_setup = Arc::clone(&pill_bounds);
    let hooks_running_for_setup = Arc::clone(&hooks_running);

    let app = tauri::Builder::default()
        .manage(PillBoundsState(pill_bounds))
        .invoke_handler(tauri::generate_handler![
            update_pill_bounds,
            set_island_position,
            hooks::media::get_media_state,
            hooks::media::media_play_pause,
            hooks::media::media_next,
            hooks::media::media_prev,
            hooks::notifications::dismiss_notification,
        ])
        .setup(move |app| {
            if let Some(window) = app.get_webview_window("main") {
                setup_island_window(&window)?;
                spawn_cursor_hit_test_thread(window, bounds_for_setup, running_for_setup);
            }

            let hooks_flag = hooks::start_hooks(app.handle().clone());
            if let Ok(mut guard) = hooks_running_for_setup.lock() {
                *guard = Some(hooks_flag);
            }

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(move |_app_handle, event| {
        if let RunEvent::Exit = event {
            running.store(false, Ordering::Relaxed);
            if let Ok(guard) = hooks_running.lock() {
                if let Some(flag) = guard.as_ref() {
                    flag.store(false, Ordering::Relaxed);
                }
            }
        }
    });
}
