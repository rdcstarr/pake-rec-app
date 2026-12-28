// WKWebView answers navigator.clipboard.readText() with a "Paste" menu of its own to press a second
// time. The page's own frame asks the app instead (read_clipboard in clipboard.rs). Frames from other
// sites never get this script, so they keep WebKit's menu. A press is still needed, as WebKit asks.
if (window.Clipboard) {
  Clipboard.prototype.readText = async () => {
    if (!navigator.userActivation.isActive) {
      throw new DOMException("The clipboard is read only after a press.", "NotAllowedError");
    }

    return window.__TAURI__.core.invoke("read_clipboard");
  };
}
