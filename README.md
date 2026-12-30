# Glass-Studio
CS30 capstone Major Project — from capstone to fleshed-out DAW.

Source roadmap: `../Downloads/glass-studio-roadmap.md` (Dec 29, 2026 rework).
Flashbang page stays exactly as is.

## The idea
Instruments live in the playlist as tracks. The piano roll and drum
sequencer are editors for that instrument's clips — not standalone applets.
Add a sound to the playlist, draw a clip, double-click to edit, swap the
sound anytime. Same notes, new sound. That is MIDI over recordings.

Clip model (one shape, bars/beats only):
`clip = { id, trackId, startBar, lengthBars, loop, type: midi|audio, notes: [{pitch, start, length, velocity}] }`
`track = { id, name, type: drum|instrument|audio|bus, instrument: {kind, preset, params}, volume, pan, mute, solo, height, effects, sends }`

## Run
Open `login.html`, create a local account, then `index.html` loads the studio.
`drumpad.html`, `pianoroll.html`, `playlist.html` also run standalone in their iframes.
No build step. ESLint is configured — run it before pushes.

## What changed for the roadmap
- Recorder killed: no `p5.SoundRecorder`, no WAV-export dance in drum-pad or piano-roll. Export writes clip JSON; final bounce is `OfflineAudioContext` only.
- Playlist is home: `playlist.html` draws clips on track lanes, resizes in bars, double-click opens the editor dock.
- Resizable shell: transport bar, browser/stage/inspector split panes with drag dividers, editor dock tabs, status bar, layout persisted per user.
- Login Path A: `js/auth.js` hashes with SHA-256 + salt (Web Crypto), session token with expiry, per-user project keys, legacy plain-text migration, honest local-account label.
- Shared core: `js/glass-core.js` holds bars/beats math, snap engine (bar/beat/16th/off), track/clip factories, project store with undo + debounced autosave, tiny MIDI file encoder, bounce placeholder.
- Look: planner tokens kept, glass blur recipe only on floating chrome (transport, menus, login card, shortcuts), never over canvas grids. Reduced-transparency fallback included.
- Shortcuts: `?` overlay, Space/Enter/L/arrows/Ctrl+Z/Y/Ctrl+S/Ctrl+D/S/Delete/B/I/1-4. Tooltips carry shortcuts.
- Tech debt started: `.gitignore` covers `node_modules/`, shared code extracted, p5 kept only for the two editors until the plain-Canvas rewrite.

## Build order (each chunk leaves a working app)
Engine core → store + undo/autosave → resizable shell → playlist home → clip editors → mixer + sidechain → login Path A → browser + inspector + shortcuts → bounce + MIDI → design polish → optional backend.
