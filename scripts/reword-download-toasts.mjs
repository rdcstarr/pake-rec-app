// Pake announces a download in its own words — "Download successful, saved to
// download directory~". This rewrites its three English sentences to plain ones.
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = 'node_modules/pake-cli/src-tauri/src/util.rs';

// Pake's sentence, then the one shown instead.
const SENTENCES = [
  ['Start downloading~', 'Download started'],
  ['Download successful, saved to download directory~', 'Saved to your Downloads folder'],
  ['Download failed, please check your network connection~', 'Download failed. Check your connection.'],
];

let source = readFileSync(FILE, 'utf8');
for (const [pake, plain] of SENTENCES) {
  // The assignment, not the bare sentence: util.rs repeats one of them in its own unit test.
  const assigned = `_message = "${pake}";`;

  // It must exist exactly once: a Pake upgrade that rewords or moves it has to
  // fail the build here, not ship its own sentence back silently.
  if (source.indexOf(assigned) < 0 || source.indexOf(assigned) !== source.lastIndexOf(assigned)) {
    console.error(`${FILE}: "${pake}" is not assigned where pake 3.15.7 assigns it — check the new util.rs by hand`);
    process.exit(1);
  }
  source = source.replace(assigned, `_message = "${plain}";`);
}

writeFileSync(FILE, source);
console.log(`reworded ${SENTENCES.length} download toasts in ${FILE}`);
