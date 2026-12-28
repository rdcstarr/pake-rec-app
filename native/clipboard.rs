//! Reads the clipboard for Rec App's Paste button, on macOS.
use crate::util::get_pake_config;
use objc2_app_kit::{NSPasteboard, NSPasteboardTypeString};
use tauri::{command, Url, WebviewWindow};

/// Gives the copied text to a page of the app's own site, and to no other site; empty when there is none.
#[command]
pub fn read_clipboard(window: WebviewWindow) -> Result<String, String> {
    let (config, _) = get_pake_config();
    let own = Url::parse(&config.windows[0].url).map_err(|error| error.to_string())?;
    let asking = window.url().map_err(|error| error.to_string())?;
    if asking.origin() != own.origin() {
        return Err(format!("The clipboard is not read for {asking}"));
    }

    let text = NSPasteboard::generalPasteboard().stringForType(unsafe { NSPasteboardTypeString });
    Ok(text.map(|text| text.to_string()).unwrap_or_default())
}
