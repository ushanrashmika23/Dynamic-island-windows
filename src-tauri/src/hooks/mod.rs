pub mod fullscreen;
pub mod media;

use std::sync::{
    atomic::AtomicBool,
    Arc,
};
use tauri::AppHandle;

/// Spawns background tasks for Windows SMTC media monitoring and foreground
/// fullscreen detection, returning the shared `AtomicBool` shutdown flag.
pub fn start_hooks(app: AppHandle) -> Arc<AtomicBool> {
    let running = Arc::new(AtomicBool::new(true));

    media::spawn_media_listener(app.clone(), Arc::clone(&running));
    fullscreen::spawn_fullscreen_listener(app, Arc::clone(&running));

    running
}
