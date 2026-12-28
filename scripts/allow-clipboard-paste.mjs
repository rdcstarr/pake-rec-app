// Rec App's Paste button reads the clipboard with navigator.clipboard.readText().
// WKWebView answers that with a small native "Paste" menu to press a second time,
// and nothing is pasted when it is dismissed. This adds a command to Pake that
// reads the clipboard natively, and a script that has the page call it.
//
// WebKit has two private preferences that skip the menu, and they are not used on
// purpose: they open the clipboard to every frame in the window, xvideos' player
// included, even without a press.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';

const ROOT = 'node_modules/pake-cli/src-tauri';

// File, the text of Pake's anchored to, and what is written after it.
const INSERTS = [
  ['Cargo.toml', 'objc2-app-kit = { version = "0.3", features = ["NSApplication", ', '"NSPasteboard", '],
  ['src/app/mod.rs', 'pub mod cert;\n', '#[cfg(target_os = "macos")]\npub mod clipboard;\n'],
  [
    'src/app/window.rs',
    '        .initialization_script(include_str!("../inject/custom.js"));\n',
    `
    #[cfg(target_os = "macos")]
    {
        window_builder =
            window_builder.initialization_script(include_str!("../inject/clipboard.js"));
    }
`,
  ],
  [
    'src/lib.rs',
    '            webview_navigate,\n',
    '            #[cfg(target_os = "macos")]\n            app::clipboard::read_clipboard,\n',
  ],
];

for (const [name, anchor, added] of INSERTS) {
  const file = `${ROOT}/${name}`;
  const source = readFileSync(file, 'utf8');

  // It must exist exactly once: a Pake upgrade that moves it has to fail the build
  // here, not bring the menu back silently.
  if (source.indexOf(anchor) < 0 || source.indexOf(anchor) !== source.lastIndexOf(anchor)) {
    console.error(`${file}: not shaped as pake 3.15.7 ships it — check the new file by hand`);
    process.exit(1);
  }
  writeFileSync(file, source.replace(anchor, () => anchor + added));
}

copyFileSync('native/clipboard.rs', `${ROOT}/src/app/clipboard.rs`);
copyFileSync('native/clipboard.js', `${ROOT}/src/inject/clipboard.js`);
console.log(`gave Rec App's pages the clipboard in ${ROOT}`);
