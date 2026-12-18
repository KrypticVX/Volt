# Contributing to Volt

Thanks for wanting to help. The easiest ways:

1. **Report a bug.** Use the bug form under *Issues → New issue*. Attach `%APPDATA%\Volt\volt.log` and `engine.log`, and say which Volt version you have (*Settings* or the sidebar).
2. **Suggest an idea.** Use the idea form. Say what you were trying to do, not only what button you want.
3. **Try the browser extension code.** `extension/` is plain JavaScript (Manifest V3). Load it unpacked in Chrome or Edge and change it freely. The extension reads its pairing key from `key.json`, which Volt writes when it starts, so run Volt once first.

## About the app source

The desktop app is written with Rust and Tauri 2. Its source is not part of this repository yet. If you want to work on it, open an issue and say what you would like to change.

## Rules of the road

- Keep pull requests small and about one thing.
- Do not add tracking, ads or anything that sends data about people's downloads anywhere.
- By sending code you agree it can be used under the terms in this repository.
