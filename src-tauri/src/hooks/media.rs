use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc,
};
use std::time::Duration;
use tauri::{AppHandle, Emitter};

#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaPayload {
    pub title: String,
    pub artist: String,
    pub album: Option<String>,
    pub is_playing: bool,
    pub playback_state: String,
    pub thumbnail_base64: Option<String>,
    pub duration_ms: Option<u64>,
    pub position_ms: Option<u64>,
    pub source_app: Option<String>,
}

impl Default for MediaPayload {
    fn default() -> Self {
        Self {
            title: String::new(),
            artist: String::new(),
            album: None,
            is_playing: false,
            playback_state: "stopped".to_string(),
            thumbnail_base64: None,
            duration_ms: None,
            position_ms: None,
            source_app: None,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Default)]
struct TrackKey {
    title: String,
    artist: String,
    album: Option<String>,
    source_app: Option<String>,
}

fn encode_base64(input: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(input.len().div_ceil(3) * 4);
    for chunk in input.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = if chunk.len() > 1 { chunk[1] as u32 } else { 0 };
        let b2 = if chunk.len() > 2 { chunk[2] as u32 } else { 0 };
        let triple = (b0 << 16) | (b1 << 8) | b2;

        out.push(TABLE[((triple >> 18) & 0x3f) as usize] as char);
        out.push(TABLE[((triple >> 12) & 0x3f) as usize] as char);
        out.push(if chunk.len() > 1 {
            TABLE[((triple >> 6) & 0x3f) as usize] as char
        } else {
            '='
        });
        out.push(if chunk.len() > 2 {
            TABLE[(triple & 0x3f) as usize] as char
        } else {
            '='
        });
    }
    out
}

#[cfg(target_os = "windows")]
mod win_smtc {
    use super::{encode_base64, MediaPayload, TrackKey};
    use windows::Media::Control::{
        GlobalSystemMediaTransportControlsSession,
        GlobalSystemMediaTransportControlsSessionManager,
        GlobalSystemMediaTransportControlsSessionPlaybackStatus,
    };
    use windows::Storage::Streams::{DataReader, IRandomAccessStreamReference};

    const MAX_THUMBNAIL_BYTES: u64 = 2 * 1024 * 1024;

    pub fn get_manager() -> Option<GlobalSystemMediaTransportControlsSessionManager> {
        GlobalSystemMediaTransportControlsSessionManager::RequestAsync()
            .ok()?
            .get()
            .ok()
    }

    fn read_thumbnail_data_uri(thumb_ref: &IRandomAccessStreamReference) -> Option<String> {
        let stream = thumb_ref.OpenReadAsync().ok()?.get().ok()?;
        let size = stream.Size().ok()?;
        if size == 0 || size > MAX_THUMBNAIL_BYTES {
            return None;
        }

        let content_type = stream
            .ContentType()
            .map(|s| s.to_string())
            .unwrap_or_else(|_| "image/png".to_string());
        let mime = if content_type.trim().is_empty() {
            "image/png".to_string()
        } else {
            content_type
        };

        let input_stream = stream.GetInputStreamAt(0).ok()?;
        let reader = DataReader::CreateDataReader(&input_stream).ok()?;
        let loaded = reader.LoadAsync(size as u32).ok()?.get().ok()?;
        if loaded == 0 {
            return None;
        }

        let mut bytes = vec![0u8; loaded as usize];
        reader.ReadBytes(&mut bytes).ok()?;
        let _ = reader.Close();

        Some(format!("data:{};base64,{}", mime, encode_base64(&bytes)))
    }

    fn map_playback_status(
        status: GlobalSystemMediaTransportControlsSessionPlaybackStatus,
    ) -> (bool, &'static str) {
        match status {
            GlobalSystemMediaTransportControlsSessionPlaybackStatus::Playing => (true, "playing"),
            GlobalSystemMediaTransportControlsSessionPlaybackStatus::Paused => (false, "paused"),
            _ => (false, "stopped"),
        }
    }

    pub fn read_current_session(
        manager: &GlobalSystemMediaTransportControlsSessionManager,
        cached_key: &mut Option<TrackKey>,
        cached_thumb: &mut Option<String>,
    ) -> MediaPayload {
        let session: GlobalSystemMediaTransportControlsSession =
            match manager.GetCurrentSession() {
                Ok(s) => s,
                Err(_) => {
                    *cached_key = None;
                    *cached_thumb = None;
                    return MediaPayload::default();
                }
            };

        let source_app = session
            .SourceAppUserModelId()
            .ok()
            .map(|s| s.to_string())
            .filter(|s| !s.is_empty());

        let (is_playing, playback_state) = session
            .GetPlaybackInfo()
            .and_then(|info| info.PlaybackStatus())
            .map(map_playback_status)
            .unwrap_or((false, "stopped"));

        let (duration_ms, position_ms) = session
            .GetTimelineProperties()
            .map(|tl| {
                let dur = tl
                    .EndTime()
                    .ok()
                    .and_then(|t| u64::try_from(t.Duration / 10_000).ok());
                let pos = tl
                    .Position()
                    .ok()
                    .and_then(|t| u64::try_from(t.Duration / 10_000).ok());
                (dur, pos)
            })
            .unwrap_or((None, None));

        let props = match session.TryGetMediaPropertiesAsync() {
            Ok(op) => match op.get() {
                Ok(p) => p,
                Err(_) => {
                    return MediaPayload {
                        is_playing,
                        playback_state: playback_state.to_string(),
                        duration_ms,
                        position_ms,
                        source_app,
                        ..MediaPayload::default()
                    };
                }
            },
            Err(_) => {
                return MediaPayload {
                    is_playing,
                    playback_state: playback_state.to_string(),
                    duration_ms,
                    position_ms,
                    source_app,
                    ..MediaPayload::default()
                };
            }
        };

        let title = props.Title().map(|s| s.to_string()).unwrap_or_default();
        let artist = props.Artist().map(|s| s.to_string()).unwrap_or_default();
        let album = props
            .AlbumTitle()
            .ok()
            .map(|s| s.to_string())
            .filter(|s| !s.is_empty());

        let track_key = TrackKey {
            title: title.clone(),
            artist: artist.clone(),
            album: album.clone(),
            source_app: source_app.clone(),
        };

        if cached_key.as_ref() != Some(&track_key) {
            *cached_key = Some(track_key);
            *cached_thumb = props
                .Thumbnail()
                .ok()
                .and_then(|thumb_ref| read_thumbnail_data_uri(&thumb_ref));
        }

        MediaPayload {
            title,
            artist,
            album,
            is_playing,
            playback_state: playback_state.to_string(),
            thumbnail_base64: cached_thumb.clone(),
            duration_ms,
            position_ms,
            source_app,
        }
    }

    pub enum MediaAction {
        PlayPause,
        Next,
        Prev,
    }

    pub fn perform_action(action: MediaAction) {
        let Some(manager) = get_manager() else {
            return;
        };
        let Ok(session) = manager.GetCurrentSession() else {
            return;
        };

        match action {
            MediaAction::PlayPause => {
                if let Ok(op) = session.TryTogglePlayPauseAsync() {
                    let _ = op.get();
                }
            }
            MediaAction::Next => {
                if let Ok(op) = session.TrySkipNextAsync() {
                    let _ = op.get();
                }
            }
            MediaAction::Prev => {
                if let Ok(op) = session.TrySkipPreviousAsync() {
                    let _ = op.get();
                }
            }
        }
    }
}

/// Spawns a background thread that monitors Windows SMTC sessions and emits
/// `'island:media'` whenever playback state or track metadata changes.
pub fn spawn_media_listener(app_handle: AppHandle, running: Arc<AtomicBool>) {
    std::thread::spawn(move || {
        #[cfg(target_os = "windows")]
        {
            let mut manager = win_smtc::get_manager();
            let mut cached_key: Option<TrackKey> = None;
            let mut cached_thumb: Option<String> = None;
            let mut last_emitted: Option<MediaPayload> = None;

            while running.load(Ordering::Relaxed) {
                if manager.is_none() {
                    manager = win_smtc::get_manager();
                }

                if let Some(ref mgr) = manager {
                    let payload =
                        win_smtc::read_current_session(mgr, &mut cached_key, &mut cached_thumb);

                    // Compare state/track fields without churning on timeline position ticks alone.
                    let changed = match &last_emitted {
                        None => !payload.title.is_empty() || payload.is_playing,
                        Some(prev) => {
                            prev.title != payload.title
                                || prev.artist != payload.artist
                                || prev.album != payload.album
                                || prev.is_playing != payload.is_playing
                                || prev.playback_state != payload.playback_state
                                || prev.thumbnail_base64 != payload.thumbnail_base64
                                || prev.source_app != payload.source_app
                        }
                    };

                    if changed {
                        last_emitted = Some(payload.clone());
                        let _ = app_handle.emit("island:media", payload);
                    }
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

#[tauri::command]
pub async fn get_media_state() -> MediaPayload {
    #[cfg(target_os = "windows")]
    {
        tokio::task::spawn_blocking(|| {
            let Some(manager) = win_smtc::get_manager() else {
                return MediaPayload::default();
            };
            let mut key = None;
            let mut thumb = None;
            win_smtc::read_current_session(&manager, &mut key, &mut thumb)
        })
        .await
        .unwrap_or_default()
    }

    #[cfg(not(target_os = "windows"))]
    {
        MediaPayload::default()
    }
}

#[tauri::command]
pub async fn media_play_pause() -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        tokio::task::spawn_blocking(|| {
            win_smtc::perform_action(win_smtc::MediaAction::PlayPause);
        })
        .await
        .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub async fn media_next() -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        tokio::task::spawn_blocking(|| {
            win_smtc::perform_action(win_smtc::MediaAction::Next);
        })
        .await
        .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub async fn media_prev() -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        tokio::task::spawn_blocking(|| {
            win_smtc::perform_action(win_smtc::MediaAction::Prev);
        })
        .await
        .map_err(|e| e.to_string())?;
    }
    Ok(())
}
