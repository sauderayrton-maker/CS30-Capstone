/* Glass-Studio storage adapter.
 * Project JSON in localStorage (per user). Audio buffers in IndexedDB.
 * MIDI import decodes the files our encoder writes (format-0, one track).
 */

const GlassStorage = (() => {
  const DB = "glass-studio";
  const STORE = "audio";

  function openDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function putBuffer(id, arrayBuffer) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(arrayBuffer, id);
      tx.oncomplete = () => resolve(id);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getBuffer(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  function projectKey(user) {
    return "flux_" + (user || "guest") + "_project";
  }

  function exportProjectJson(state, filename) {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename || (state.meta.name || "glass-project") + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function importProjectJson(file) {
    return file.text().then((t) => JSON.parse(t));
  }

  /* Minimal MIDI format-0 reader for our own exports. */
  function decodeMidiFile(u8) {
    const notes = [];
    let pos = 0;
    const u16 = () => (u8[pos++] << 8) | u8[pos++];
    const u32 = () => (u8[pos++] << 24) | (u8[pos++] << 16) | (u8[pos++] << 8) | u8[pos++];
    if (u8[0] !== 0x4d || u8[1] !== 0x54 || u8[2] !== 0x68 || u8[3] !== 0x64) {
      throw new Error("Not a MIDI file.");
    }
    pos = 4;
    const headerLen = u32();
    pos += headerLen;
    // Expect one MTrk chunk.
    if (u8[pos] !== 0x4d || u8[pos + 1] !== 0x54 || u8[pos + 2] !== 0x72 || u8[pos + 3] !== 0x6b) {
      throw new Error("No MIDI track found.");
    }
    pos += 4;
    const trackLen = u32();
    const end = pos + trackLen;
    const division = 96;
    const readVar = () => {
      let v = 0;
      for (;;) {
        const b = u8[pos++];
        v = (v << 7) | (b & 0x7f);
        if (!(b & 0x80)) {
          return v;
        }
      }
    };
    let tick = 0;
    const open = new Map();
    while (pos < end) {
      const dt = readVar();
      tick += dt;
      const status = u8[pos++];
      if (status === 0xff) {
        const metaType = u8[pos++];
        const metaLen = readVar();
        pos += metaLen;
        void metaType;
        continue;
      }
      const kind = status & 0xf0;
      const pitch = u8[pos++];
      const vel = u8[pos++];
      const beat = tick / division;
      if (kind === 0x90 && vel > 0) {
        open.set(pitch + ":" + beat, { pitch, start: beat, velocity: vel });
      } else if (kind === 0x90 || kind === 0x80) {
        // Close the most recent open note of this pitch.
        let best = null;
        for (const [k, n] of open) {
          if (n.pitch === pitch && (!best || n.start > best[1].start)) {
            best = [k, n];
          }
        }
        if (best) {
          open.delete(best[0]);
          notes.push({ pitch, start: best[1].start, length: Math.max(0.25, beat - best[1].start), velocity: best[1].velocity });
        }
      }
    }
    void u16;
    return notes;
  }

  return { putBuffer, getBuffer, projectKey, exportProjectJson, importProjectJson, decodeMidiFile };
})();
