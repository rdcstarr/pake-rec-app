// With the title bar hidden, macOS keeps the window's three buttons where its own
// title bar would have them. Rec App draws a 48px top bar under them, so they
// come down to its middle: centred 24px from the top, the first over the rail's
// icons, 24px from the left. Tauri can place them (traffic_light_position); Pake
// never asks it to, so this adds the call to Pake's window.rs before the build.
//
// The figures: x is the first button's left edge. y moves their centre one for
// one, and measured on Orbit's window y = 20 centres them at 18, so 26 is 24.
// Rec App keeps the bar's first 70px clear for them (`--title-bar-inset-left`).
//
// Only the main window hides its title bar. Pake lets no other one be dragged by
// the page and writes the site's address in their title, so a window opened by a
// link keeps the ordinary bar, and its page is told so.
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = 'node_modules/pake-cli/src-tauri/src/app/window.rs';

// Each line of Pake's that is anchored to, and what stands there instead.
const PATCHES = [
  [
    `    #[cfg(target_os = "macos")]
    let cert_bypass_target = if label == "pake"
`,
    (anchor) => `    let mut own_config = window_config.clone();
    own_config.hide_title_bar &= label == "pake";
    let window_config = &own_config;

${anchor}`,
  ],
  [
    '        window_builder = window_builder.title_bar_style(title_bar_style);\n',
    (anchor) => `${anchor}        if window_config.hide_title_bar {
            window_builder = window_builder.traffic_light_position(tauri::LogicalPosition::new(18.0, 26.0));
        }
`,
  ],
];

let source = readFileSync(FILE, 'utf8');

if (source.includes('traffic_light_position')) {
  console.error(`${FILE}: already places the buttons — a newer pake may do this itself; check the value and drop this script`);
  process.exit(1);
}

for (const [anchor, patch] of PATCHES) {
  // It must exist exactly once: a Pake upgrade that reshapes the window build has
  // to fail the build here, not ship the buttons back up silently.
  if (source.indexOf(anchor) < 0 || source.indexOf(anchor) !== source.lastIndexOf(anchor)) {
    console.error(`${FILE}: the window is not built where pake 3.15.7 builds it — check the new window.rs by hand`);
    process.exit(1);
  }
  source = source.replace(anchor, () => patch(anchor));
}

writeFileSync(FILE, source);
console.log(`placed the main window's buttons in Rec App's top bar in ${FILE}`);
