/* Customizable keybinds, stored per user. Every button tooltip shows its shortcut. */

const GlassKeys = (() => {
  const DEFAULTS = {
    play: "Space",
    start: "Enter",
    loop: "l",
    undo: "Control+z",
    redo: "Control+y",
    save: "Control+s",
    duplicate: "Control+d",
    split: "s",
    delete: "Delete",
    browser: "b",
    inspector: "i",
    shortcuts: "?",
  };

  function key(user) {
    return "flux_" + (user || "guest") + "_keys";
  }

  function load(user) {
    try {
      const raw = localStorage.getItem(key(user));
      if (raw) {
        return { ...DEFAULTS, ...JSON.parse(raw) };
      }
    } catch {}
    return { ...DEFAULTS };
  }

  function save(user, map) {
    localStorage.setItem(key(user), JSON.stringify(map));
  }

  function describe(map) {
    return Object.entries(map).map(([a, k]) => a + ": " + k).join(" · ");
  }

  return { DEFAULTS, load, save, describe };
})();
