# Rec App, as a desktop app

[Rec App](https://app.recwebnetwork.com) packaged with [Pake](https://github.com/tw93/Pake)
into a native window: the system webview, not a bundled browser, so the whole
thing is a few megabytes rather than a few hundred.

## Install

On a Mac with Apple Silicon:

```bash
curl -fsSL https://get.rec.tools/rec-app | bash
```

On Windows, download the `.msi` from
[the latest release](https://github.com/rdcstarr/pake-rec-app/releases/latest).

Nothing is signed or notarised: the installer clears the macOS quarantine flag,
and Windows shows a SmartScreen warning.

## Updates

On macOS the app looks for a newer release shortly after launch and every six
hours, and under **Check for Updates…** in its menu. **Install & Relaunch** runs
the same installer again and reopens the app; the sign-in stays. Versions before
1.1.0 have no updater: install once more by hand. On Windows, install the new
`.msi` over the old one.

## Signing in

Email and password. Tick **Keep me signed in on this device**: the window keeps
its cookies across restarts, and that box keeps the session alive between them.

## Not on Linux

The sign-in page runs Cloudflare Turnstile. Under WebKitGTK 2.52.6, the engine
Pake uses on Linux, the page's process is killed about a second after the check
starts and the form freezes on "Verifying…". With Turnstile's script blocked the
same page stays up. Measured offscreen on Ubuntu 26.04, in the packaged app and
in a bare webview. macOS and Windows use other engines.

## The window on macOS

The window has no title bar of its own: Rec App's top bar is the title bar. The
page reads `window.pakeConfig` before its first paint, keeps the bar's left end
clear for the three buttons and marks what drags the window. Should a macOS
release move the buttons, the figures are in `scripts/place-window-buttons.mjs`.
Windows keeps its ordinary title bar, and so does a second window on macOS, opened
by a link: Pake lets only the main one be dragged by the page.

## One host

`safeDomain` lists `app.recwebnetwork.com` and nothing else, so any other link
opens in the browser. It **replaces** the set of URLs that stay in the app, so
the app's own host has to be in it; `scripts/check-config.mjs` fails the build
when the login or the workspaces would open outside.

## What is changed in Pake

Each script patches Pake's source before the build and fails it if a Pake
upgrade has moved what it anchors to.

| Script | What it does |
| --- | --- |
| `drop-context-menu.mjs` | Removes Pake's right-click menu, so Rec App's own menus open |
| `place-window-buttons.mjs` | Puts the macOS window's buttons in the middle of Rec App's top bar |
| `drop-drag-strip.mjs` | Removes the invisible strip Pake lays over that bar to drag the window |
| `drop-top-padding.mjs` | Removes the stylesheet that pads the top of the page for other sites |
| `allow-swipe-navigation.mjs` | Turns on the trackpad's back and forward swipe on macOS |
| `allow-clipboard-paste.mjs` | Adds `native/clipboard.rs`, so Rec App's Paste button reads the clipboard on macOS without a second prompt, and nothing from another site does |
| `add-updater.mjs` | Adds `native/updater.rs`, which updates the app from its releases on macOS |
| `reword-download-toasts.mjs` | Says plainly that a download started, was saved or failed |

## Releasing

Pushing a `v*` tag builds both platforms in GitHub Actions and publishes them
under names that never change, which is what lets `install.sh` use a permanent
URL. `workflow_dispatch` builds without publishing.
