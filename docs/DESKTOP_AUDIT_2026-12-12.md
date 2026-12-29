# VOID Mind desktop review · 2026-12-12

## Integration on `2c35268`

This integration applies the audit to the main branch independently of the companion feature branch. The original VM results below refer to the earlier checkout.

Lint, type checking, production build, 86 Vitest cases, 6 lab tests, Rust formatting and 38 Rust tests passed. The separate installed runtime probe passed with Codex 0.180.0-alpha.5.1. Headless Chromium exercised a retained Home prompt, keyboard navigation, deferred conversation loading, workspace creation and persistence across reload in the production build. No account or real model was used.

## Original audit scope

Reviewed on Windows from local base `2c35268`. The browser checks used an isolated production build with synthetic conversations and no connected accounts.

## Conversation integrity

- An unsent message followed selection changes. The composer now separates text by conversation and workspace while mounted. Enter during IME composition leaves the draft alone. Home retains text in memory while visiting provider setup and clears it on submission or reload.
- Home previously reused an empty draft which could carry a different provider or selected sources. A Home submission now creates an independent conversation with the displayed workspace. The earlier empty draft remains available.
- A model ID lookup could resolve across catalogs. Conversation and workspace selectors now use provider and model together. Home, the conversation header and generation share resolution logic. An explicitly unavailable model stays unavailable. A late catalog cannot repopulate a disconnected account after a newer refresh.
- A missing model hid saved history. Offline readers can now read and copy saved messages. Editing and regeneration require an available model. Clipboard failure is reported. Reloaded partial responses are marked stopped.
- The generation loop checks cancellation even if a provider ends normally. Leaving the view releases the global busy state, and a delayed abort from that view cannot overwrite a later generation state.

## Interaction and rendering

The quick switcher accepts arrows and Enter, resets on close and keeps long results scrollable at the minimum window size. Home and Workspaces share conversation rows, with an unavailable-date label for legacy records lacking timestamps. Knowledge offers workspace creation directly. Empty workspaces no longer reserve a blank list column. The existing palette and typographic hierarchy are retained.

The app skips persistence for transient navigation. During streaming it checkpoints token updates every 250 ms, flushes pending work on pagehide and saves terminal changes immediately. An abrupt process exit can lose progress since the last checkpoint. A controlled burst of 50 token updates produced one scheduled write, then one final write in the regression test. The history list groups in one pass and unchanged messages reuse rendered output.

Production entry JavaScript decreased from 659.58 to 487.99 kB, or 209.26 to 157.74 kB gzip. Conversation code loads separately. These are bundle measurements. Startup time and provider latency were not benchmarked.

## Verification boundaries

Headless Chromium exercised Home, Workspaces, Knowledge, Intelligence, Settings and Conversations at 720×560 and 1280×800. Checks included a long title, an interrupted response, quick switching, offline reading, preserving the Home prompt through setup, and creating and reopening a workspace after reload. This does not establish real account authorization, billing, inference quality, installed WebView behavior, native dialogs or live updates. No account or production data was required.

## Checks run

- Production build, lint, type check and 86 Vitest cases passed. A focused run repeated 18 of those cases after the final edits.
- The lab passed 6 Python tests. Rust passed 38 tests in its normal run. The separate installed-runtime probe passed with Codex 0.177.1. The remaining ignored function is an isolated child fixture invoked by lifecycle tests.
- In the browser reload check, fixture seeding runs only when storage is absent. Replacing the stored record on every navigation would erase the very workspace being tested.


## Windows 11 installed validation

PowerShell Direct ran the unsigned debug NSIS package with production frontend assets on an offline Hyper-V guest. SHA-256 matched across the transfer. WebView2 ran on a non-interactive desktop at 96 DPI. The checks used 1280×800 and 720×560 client areas and a maximized 1024×768 desktop.

Closing the final window left the process alive in this environment. The Windows handler now posts a quit message after shutdown requests with no explicit exit code and no remaining webview window. Explicit restarts retain their existing path. After the fix, the process exited on close, reopened with stored data and exited again. This validates the observed non-interactive case. Interactive desktop behavior at other display scales and signed updates remain untested.

The local onboarding path, runtime check, workspace creation, conversation and cancellation used a synthetic loopback server. The partial response survived a late completion. The workspace and conversation remained available on relaunch. The Rust suite passed 38 tests with two ignored. No real model or account was used.

The onboarding screen covered the shell controls. Direct DOM activation could still trigger the hidden buttons. The screen now provides its own draggable title area and reuses the window controls above scrollable content.

The final installer pass checked the close button at its center with elementFromPoint and exercised maximize, restore and minimize by pointer coordinates inside WebView2. Win32 confirmed the window states. The close action used DOM activation and the harness checked process exit twice.
