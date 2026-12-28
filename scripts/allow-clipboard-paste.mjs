// Rec App's Paste button reads the clipboard with navigator.clipboard.readText().
// WKWebView answers that with a small native "Paste" menu to press a second time,
// and nothing is pasted when it is dismissed. WebKit skips the menu when these two
// preferences are on; wry does not set them, so this does, on each window's
// WKWebView right after Pake's window.rs builds it. They are private to WebKit,
// hence the check that they are still there: without them the menu comes back.
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = 'node_modules/pake-cli/src-tauri/src/app/window.rs';
const ANCHOR = '    let window = window_builder.build()?;\n';
const CALL = `
    #[cfg(target_os = "macos")]
    if let Err(error) = window.with_webview(|webview| unsafe {
        let webview = webview.inner() as *mut objc2::runtime::AnyObject;
        let configuration: *mut objc2::runtime::AnyObject = objc2::msg_send![webview, configuration];
        let preferences: *mut objc2::runtime::AnyObject = objc2::msg_send![configuration, preferences];
        let clipboard: bool = objc2::msg_send![
            preferences,
            respondsToSelector: objc2::sel!(_setJavaScriptCanAccessClipboard:)
        ];
        let paste: bool = objc2::msg_send![
            preferences,
            respondsToSelector: objc2::sel!(_setDOMPasteAllowed:)
        ];
        if clipboard && paste {
            let _: () = objc2::msg_send![preferences, _setJavaScriptCanAccessClipboard: true];
            let _: () = objc2::msg_send![preferences, _setDOMPasteAllowed: true];
        }
    }) {
        eprintln!("[Pake] Failed to allow clipboard paste: {error}");
    }
`;

const source = readFileSync(FILE, 'utf8');

// The anchor must exist exactly once: a Pake upgrade that reshapes the window
// build has to fail the build here, not bring the menu back silently.
if (source.indexOf(ANCHOR) < 0 || source.indexOf(ANCHOR) !== source.lastIndexOf(ANCHOR)) {
  console.error(`${FILE}: the window is not built where pake 3.15.7 builds it — check the new window.rs by hand`);
  process.exit(1);
}

if (source.includes('_setDOMPasteAllowed')) {
  console.error(`${FILE}: already allows the paste — a newer pake may do this itself; drop this script`);
  process.exit(1);
}

writeFileSync(FILE, source.replace(ANCHOR, () => ANCHOR + CALL));
console.log(`allowed clipboard paste in ${FILE}`);
