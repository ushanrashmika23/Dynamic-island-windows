use std::collections::HashSet;
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc,
};
use std::time::Duration;
use tauri::{AppHandle, Emitter};

#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NotificationPayload {
    pub id: u32,
    pub app_name: String,
    pub title: String,
    pub body: String,
    pub timestamp: i64,
}

#[cfg(target_os = "windows")]
mod win_notifications {
    use super::NotificationPayload;
    use std::collections::HashSet;
    use windows::UI::Notifications::Management::{
        UserNotificationListener, UserNotificationListenerAccessStatus,
    };
    use windows::UI::Notifications::{KnownNotificationBindings, NotificationKinds, UserNotification};

    pub fn try_get_authorized_listener() -> Option<UserNotificationListener> {
        let listener = UserNotificationListener::Current().ok()?;
        let status = listener.RequestAccessAsync().ok()?.get().ok()?;
        if status == UserNotificationListenerAccessStatus::Allowed {
            Some(listener)
        } else {
            None
        }
    }

    fn extract_payload(notif: &UserNotification) -> Option<NotificationPayload> {
        let id = notif.Id().ok()?;

        let app_name = notif
            .AppInfo()
            .ok()
            .and_then(|info| info.DisplayInfo().ok())
            .and_then(|disp| disp.DisplayName().ok())
            .map(|s| s.to_string())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "Windows".to_string());

        let timestamp = notif
            .CreationTime()
            .map(|dt| dt.UniversalTime)
            .unwrap_or(0);

        let mut title = String::new();
        let mut body_parts: Vec<String> = Vec::new();

        if let Ok(binding_name) = KnownNotificationBindings::ToastGeneric() {
            if let Ok(inner) = notif.Notification() {
                if let Ok(visual) = inner.Visual() {
                    if let Ok(binding) = visual.GetBinding(&binding_name) {
                        if let Ok(texts) = binding.GetTextElements() {
                            let count = texts.Size().unwrap_or(0);
                            for idx in 0..count {
                                if let Ok(el) = texts.GetAt(idx) {
                                    if let Ok(txt) = el.Text() {
                                        let s = txt.to_string();
                                        if idx == 0 {
                                            title = s;
                                        } else if !s.trim().is_empty() {
                                            body_parts.push(s);
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        if title.trim().is_empty() && body_parts.is_empty() {
            return None;
        }

        Some(NotificationPayload {
            id,
            app_name,
            title,
            body: body_parts.join(" "),
            timestamp,
        })
    }

    pub fn poll_new_notifications(
        listener: &UserNotificationListener,
        seen_ids: &mut HashSet<u32>,
    ) -> Vec<NotificationPayload> {
        let Ok(op) = listener.GetNotificationsAsync(NotificationKinds::Toast) else {
            return Vec::new();
        };
        let Ok(list) = op.get() else {
            return Vec::new();
        };

        let count = list.Size().unwrap_or(0);
        let mut current_ids = HashSet::with_capacity(count as usize);
        let mut fresh = Vec::new();

        for idx in 0..count {
            if let Ok(notif) = list.GetAt(idx) {
                if let Ok(id) = notif.Id() {
                    current_ids.insert(id);
                    if !seen_ids.contains(&id) {
                        if let Some(payload) = extract_payload(&notif) {
                            fresh.push(payload);
                        }
                    }
                }
            }
        }

        *seen_ids = current_ids;
        fresh
    }

    pub fn remove_notification(id: u32) {
        if let Ok(listener) = UserNotificationListener::Current() {
            let _ = listener.RemoveNotification(id);
        }
    }
}

/// Spawns a background thread that monitors Windows toast notifications via
/// `UserNotificationListener` (when packaged/authorized) and emits `'island:notification'`
/// for newly arriving toasts. Fails gracefully in unpackaged environments.
pub fn spawn_notification_listener(app_handle: AppHandle, running: Arc<AtomicBool>) {
    std::thread::spawn(move || {
        #[cfg(target_os = "windows")]
        {
            let Some(listener) = win_notifications::try_get_authorized_listener() else {
                // Unpackaged or access denied: exit listener thread cleanly with 0 idle CPU.
                return;
            };

            let mut seen_ids: HashSet<u32> = HashSet::new();
            // Seed existing notifications at startup so old toasts don't replay.
            let _ = win_notifications::poll_new_notifications(&listener, &mut seen_ids);

            while running.load(Ordering::Relaxed) {
                let fresh = win_notifications::poll_new_notifications(&listener, &mut seen_ids);
                for payload in fresh {
                    let _ = app_handle.emit("island:notification", payload);
                }

                std::thread::sleep(Duration::from_millis(1000));
            }
        }

        #[cfg(not(target_os = "windows"))]
        {
            let _ = (app_handle, running);
        }
    });
}

#[tauri::command]
pub async fn dismiss_notification(id: u32) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        tokio::task::spawn_blocking(move || {
            win_notifications::remove_notification(id);
        })
        .await
        .map_err(|e| e.to_string())?;
    }
    Ok(())
}
