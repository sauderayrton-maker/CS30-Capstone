/* Glass-Studio shared core.
 * Extracted from drum-pad.js + piano-roll.js duplicates:
 * transport math, snap/grid math, project store, storage adapter.
 * Everything is bars and beats, never pixels or seconds.
 * Pixels are zoom. Seconds are BPM math at playback.
 */

const GlassCore = (() => {
  const DEFAULT_STATE = () => ({
    bpm: 120,
    swing: 0,
    tracks: [],
    clips: [],
    mixer: { master: 0.8, reverbSend: 0.25, delaySend: 0.18 },
    layout: { browser: 240, inspector: 280, dock: 320 },
    meta: { name: "Untitled", user: "guest", updatedAt: Date.now() },
  });

  let seq = 1;
  const uid = (prefix) => prefix + "_" + seq++ + "_" + Date.now().toString(36);

  /* Bars/beats math. */
  function beatsToSeconds(beats, bpm) {
    return (beats * 60) / bpm;
  }

  function swingOffset(swing01, sixteenthIndex) {
    // One swing pass, never stacked. Offbeats lay back by up to ~55%.
    if (sixteenthIndex % 2 === 1) {
      return swing01 * 0.12;
    }
    return 0;
  }

  /* Snap engine shared by playlist / piano roll / drum sequencer. */
  const SNAP_DIVISIONS = { bar: 4, beat: 1, "16th": 0.25, off: 0 };
  let snapSetting = "beat";

  function setSnap(mode) {
    if (mode in SNAP_DIVISIONS) {
      snapSetting = mode;
    }
  }

  function getSnap() {
    return snapSetting;
  }

  function snapBeats(beats) {
    const div = SNAP_DIVISIONS[snapSetting];
    if (!div) {
      return beats;
    }
    return Math.round(beats / div) * div;
  }

  /* Track + clip factories — one shape for everything. */
  function makeTrack(kind, name) {
    const presets = {
      drum: { kind: "kit", preset: "house-kit", params: {} },
      instrument: { kind: "synth", preset: "supersaw", params: {} },
      audio: { kind: "audio", preset: "import", params: {} },
      bus: { kind: "bus", preset: "group", params: {} },
    };
    return {
      id: uid("track"),
      name: name || (kind === "drum" ? "Drums" : "Keys"),
      color: "mint",
      type: kind,
      instrument: presets[kind] || presets.instrument,
      volume: 0.8,
      pan: 0,
      mute: false,
      solo: false,
      height: 72,
      parentId: null,
      sidechain: kind === "instrument" ? 0.5 : 0,
      effects: [
        { kind: "filter", cutoff: 12000 },
        { kind: "sat", amount: 0 },
      ],
      sends: { reverb: 0.25, delay: 0.18 },
    };
  }

  function makeClip(trackId, type, startBar, lengthBars) {
    return {
      id: uid("clip"),
      trackId,
      name: type === "midi" ? "MIDI clip" : "Audio clip",
      color: "mint",
      startBar: snapBeats(startBar),
      lengthBars,
      loop: true,
      type,
      notes: type === "midi" ? [] : undefined,
      bufferId: undefined,
      offsetSec: 0,
      gainDb: 0,
    };
  }

  function makeNote(pitch, start, length, velocity) {
    return { pitch, start, length, velocity: velocity ?? 90 };
  }

  /* Project store with undo + autosave (debounced). */
  function createStore(storage, user) {
    let state = DEFAULT_STATE();
    state.meta.user = user || "guest";
    let history = [];
    let timer = null;

    const key = () =>
      storage && storage.projectKey
        ? storage.projectKey()
        : "flux_guest_project";

    function snapshot() {
      history.push(JSON.stringify(state));
      if (history.length > 60) {
        history.shift();
      }
    }

    function scheduleSave(onSaved) {
      clearTimeout(timer);
      timer = setTimeout(() => {
        state.meta.updatedAt = Date.now();
        try {
          localStorage.setItem(key(), JSON.stringify(state));
        } catch {
          /* storage full or blocked — keep playing, report in status bar */
        }
        if (onSaved) {
          onSaved(state);
        }
      }, 350);
    }

    return {
      get() {
        return state;
      },
      load() {
        try {
          const raw = localStorage.getItem(key());
          if (raw) {
            state = { ...DEFAULT_STATE(), ...JSON.parse(raw) };
          }
        } catch {
          state = DEFAULT_STATE();
        }
        history = [];
        return state;
      },
      update(fn, onSaved) {
        snapshot();
        fn(state);
        scheduleSave(onSaved);
        return state;
      },
      undo(onSaved) {
        const prev = history.pop();
        if (!prev) {
          return state;
        }
        state = JSON.parse(prev);
        scheduleSave(onSaved);
        return state;
      },
    };
  }

  /* Tiny MIDI file writer: format-0, one track, 16th-note grid. */
  function encodeMidiFile(notes, bpm) {
    // notes: [{pitch (midi), start (beats), length (beats), velocity}]
    // Minimal encoder — no library, standard format.
    const division = 96; // ticks per quarter
    const events = [];
    for (const n of notes) {
      const on = Math.round(n.start * division);
      const off = Math.round((n.start + n.length) * division);
      events.push({ tick: on, bytes: [0x90, n.pitch, n.velocity || 90] });
      events.push({ tick: off, bytes: [0x80, n.pitch, 64] });
    }
    events.sort((a, b) => a.tick - b.tick);
    const track = [];
    const tempo = Math.round(60000000 / (bpm || 120));
    track.push(0x00, 0xff, 0x51, 0x03, (tempo >> 16) & 0xff, (tempo >> 8) & 0xff, tempo & 0xff);
    let last = 0;
    const varLen = (v) => {
      const out = [v & 0x7f];
      v >>= 7;
      while (v > 0) {
        out.unshift(0x80 | (v & 0x7f));
        v >>= 7;
      }
      return out;
    };
    for (const e of events) {
      track.push(...varLen(e.tick - last), ...e.bytes);
      last = e.tick;
    }
    track.push(0x00, 0xff, 0x2f, 0x00);
    const header = [
      0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06,
      0x00, 0x00, 0x00, 0x01,
      (division >> 8) & 0xff, division & 0xff,
    ];
    const trackHead = [
      0x4d, 0x54, 0x72, 0x6b,
      (track.length >>> 24) & 0xff, (track.length >>> 16) & 0xff,
      (track.length >>> 8) & 0xff, track.length & 0xff,
    ];
    return new Uint8Array([...header, ...trackHead, ...track]);
  }

  function downloadBytes(bytes, filename, mime) {
    const blob = new Blob([bytes], { type: mime || "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  /* Project JSON round-trip keeps the same store shape everywhere. */
  function exportProject(state) {
    return JSON.stringify(state);
  }

  function importProject(json) {
    const parsed = typeof json === "string" ? JSON.parse(json) : json;
    return { ...DEFAULT_STATE(), ...parsed };
  }

  /* Offline bounce stub: exact render path lives on the master bus.
   * Real engine renders here with OfflineAudioContext at export time. */
  function bouncePlaceholder() {
    return { ok: false, reason: "Use GlassEngine.bounceWav — no recorder." };
  }

  return {
    beatsToSeconds,
    swingOffset,
    setSnap,
    getSnap,
    snapBeats,
    makeTrack,
    makeClip,
    makeNote,
    createStore,
    encodeMidiFile,
    downloadBytes,
    exportProject,
    importProject,
    bouncePlaceholder,
  };
})();
