# Desktop updates

`features/updates/updateStore.ts` owns the one-hour scheduler, persistent automatic/manual preference, update resource lifecycle, announcement state and confirmed installation/restart. `UpdatePanel.tsx` composes source-owned controls with Base UI Dialog and Progress. It is mounted at app level so progress survives navigation and waits until onboarding/boot/plan notices are finished before opening.

Checks never download or install. The user chooses Update and restart; Later defers the version for the current session. Unknown download length is indeterminate and displays downloaded MB, rather than an invented percentage. Errors remain retryable. A failed relaunch retries restart without reinstalling.

Tauri updater and process plugins have explicit check/download-and-install/restart permissions. The HTTPS feed remains `updater/latest.json` on `main`, including all five platform/format routes. The updater key is independent of VOID. Keep the unchanged private key outside checkouts with an access-controlled backup, and only in the `TAURI_SIGNING_PRIVATE_KEY` secret of the protected `release-signing` environment. Do not retain a repository-scoped duplicate or publish backup paths. The environment restricts deployment to `main` and version tags with owner approval; only the signing step receives the key.

Release builds validate and package Windows/Linux without credentials. A fresh signer installs independently locked tools without lifecycle scripts or build caches, signs all four packages and verifies the unchanged public key, signatures, checksums and routes. A separate key-free job publishes curated `docs/releases/<tag>.md` notes and immutable assets, then opens a single-file PR for the feed. Review and merge it after `Security checks` passes; approve bot-created CI runs if requested. Publishing alone does not deliver updates until that PR is merged. Feed rollbacks and replacement of published assets are rejected.

Manual release dispatch runs from `main` against an existing annotated tag already on `main`. `verify_only` defaults to true, allowing build/signature verification without publishing or modifying the feed. Tags and historical assets must not be moved or replaced. Keep workspace package/lock versions aligned. Native versions retain the numeric prerelease mapping (`0.2.0-alpha.2` maps to `0.2.0-2`); the manifest uses that native version.

Validation jobs never receive the signing key. Workflow artifacts expire after seven days and must contain synthetic QA data, never account profiles, credentials or production conversations. Secret scanning and push protection supplement the history scan; they do not replace review. Future commits use the GitHub noreply address; existing history is preserved.

Explicit `linux-x86_64-rpm`, `linux-x86_64-deb` and `linux-x86_64-appimage` entries route updates to the installed package format. A generic AppImage entry remains for compatibility. RPM and DEB assets are signed with the same updater key and installation may request system package-manager authorization.

## Alpha.2 evidence

Application source `c9430de`, annotated tag `v0.2.0-alpha.2`, passed [desktop validation 40923161511](https://github.com/SCamposs/void-mind/actions/runs/40923161511) and [release 40923204739](https://github.com/SCamposs/void-mind/actions/runs/40923204739). Frontend validation includes 81 tests. Native tests report 38 passes on Windows and 37 on Linux, with two existing ignored cases on each platform. All three packages were generated; no installer was executed on the user's PC.

The isolated Linux native acceptance receipt contains 13 passing checks, including changing automatic checks to manual-only mode through Settings and preserving that preference after an actual application session restart. This checks preference persistence, not an actual version upgrade or the update installer's relaunch path.

Downloaded NSIS/DEB/AppImage files matched their three SHA-256 receipts. Package signatures, trusted comments and modified-payload rejection were independently checked against the public key committed in the app. All four manifest routes matched their signature files. The ten public GitHub Release asset digests matched the local receipts. The DEB signature and explicit format routes were finalized as release metadata without replacing tagged binaries or rewriting tags. Subsequent metadata-only edits do not alter the validated application source.

Anonymous publication verification initially found that `SCamposs/void-mind` was private, making the raw feed and release downloads unavailable without repository access. Alpha.2 was temporarily held as a draft. The owner then explicitly chose to make the existing repository public. Anonymous requests now verify the raw feed, four format routes and ten release assets; alpha.2 is published again. No separate distribution repository or embedded GitHub token is needed. [Issue #7](https://github.com/SCamposs/void-mind/issues/7) records the resolved distribution blocker.

Real Windows/Linux installation, upgrade, restart and operating-system prompts remain [manual validation #6](https://github.com/SCamposs/void-mind/issues/6). Publication does not close that issue or the existing provider acceptance follow-ups.

Windows NSIS explicitly uses `currentUser`; updater `installMode` is `quiet`. This avoids the user-scope selection page and suits the existing per-user installation default. It does not bypass operating-system security prompts or provide Authenticode signing. The custom app dialog reports download progress; Windows installation may close the app until restart. Real installation/progress/restart remains [manual validation #6](https://github.com/SCamposs/void-mind/issues/6), not a result inferred from mocks.

## Fedora and Nobara RPM

The Linux job reuses the release binary and bundles it with the CLI pinned in
`.github/rpm`. This handles prerelease ordering (for example, `1.0.0~alpha`
precedes `1.0.0`) without changing the app version or the other bundlers.
The protected signer produces `VOID-Mind-Linux-x64.rpm.sig` for Tauri and
a SHA-256 receipt. DNF installs a local file. There is no embedded OpenPGP
signature or configured package repository.

To reproduce on Linux with Node, Rust, the desktop dependencies and `rpm`
installed, run from the repository root after `npm ci` in `.`.

```sh
(cd apps/desktop && npm run tauri -- build --no-bundle)
bash .github/scripts/package-rpm.sh unsigned
```

## Linux AppImage compatibility

On Nobara with Mesa 26.2.6 and Wayland 1.26, the bundled Wayland client
prevented the host EGL driver from loading. The original v0.2.0-alpha.2 image showed
a black window and logged `EGL_BAD_PARAMETER`. The same application rendered
in a virtual KWin session with XWayland and in Xvfb after repacking.

The Linux job finalizes the **unsigned** Type 2 AppImage before staging it
for signing. The script extracts the image, removes private copies of the
Wayland client, cursor, EGL bridge and server libraries, and keeps the original
runtime. It opens the rebuilt image again and compares the launcher and
application bytes before replacing the input atomically. A new bundled
Wayland implementation, EGL, GLX, GLdispatch or GBM library requires review.

For a local packaging check, install `squashfs-tools` and run from the repository
root on a disposable unsigned build with updater artifacts disabled. The
script executes the AppImage runtime, so use a trusted local build only.

```sh
python3 .github/scripts/test_appimage.py
python3 .github/scripts/finalize-appimage.py apps/desktop/src-tauri/target/release/bundle/appimage/*.AppImage void-mind-desktop
```

Check the rendered window on a recent Mesa host without library overrides.
A successful process exit alone can hide a failed WebKit subprocess.
Never repack an already published asset for distribution. Deliver the change
with a new version, signatures and SHA-256 checksums.
