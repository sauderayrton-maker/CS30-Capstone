//----- Constants -----//
//--//  look and feel  //--//
const CORNERRADIUS = 10;
const SURFACE = "#141614";
const PLAYHEAD_COLOR = "#b7e26b";
const PLAYHEAD_SHADOW = "rgba(183, 226, 107, 0.12)";
const INACTIVE_DRUM_COLOR = "#141614";
const INACTIVE_DRUM_ALT = "#0e100e";
const INACTIVE_COLUMN_HIGHLIGHT = "#1a1c1a";
const HEADER_TEXT_ACTIVE = "#f2f4ee";
const HEADER_TEXT_INACTIVE = "#8b948a";
const ACTIVE_NOTE_COLOR = "#b7e26b";
const ACTIVE_NOTE_BRIGHT = "#f2f4ee";
const BG = "#090a09";
const COLOR_KICK = "#b7e26b";
const COLOR_SNARE = "#b7e26b";
const COLOR_CLAP = "#b7e26b";
const COLOR_TOM = "#b7e26b";
const COLOR_HHCL = "#b7e26b";
const COLOR_HHOP = "#b7e26b";
const COLOR_COWBELL = "#b7e26b";
const COLOR_CRASH = "#b7e26b";
const BORDER_KICK = "#22251f";
const BORDER_SNARE = "#22251f";
const BORDER_CLAP = "#22251f";
const BORDER_TOM = "#22251f";
const BORDER_HHCL = "#22251f";
const BORDER_HHOP = "#22251f";
const BORDER_COWBELL = "#22251f";
const BORDER_CRASH = "#22251f";
const LABEL_W = 88;
const HEADER_H = 36;
const PAD = 8;
const GAP = 4;
const BEAT_GAP = 10; // bigger gap every 4 steps

//--//  State  //--//
const ACTIVE_NOTE = 1;
const INACTIVE_DRUM = 0;

//----- Variables -----//
//--//  rows setup  //--//
let labels = [
  "KICK",
  "SNARE",
  "CLAP",
  "TOM",
  "HH CL",
  "HH OP",
  "COWBELL",
  "CRASH",
];
let colors = [
  COLOR_KICK,
  COLOR_SNARE,
  COLOR_CLAP,
  COLOR_TOM,
  COLOR_HHCL,
  COLOR_HHOP,
  COLOR_COWBELL,
  COLOR_CRASH,
];
let borders = [
  BORDER_KICK,
  BORDER_SNARE,
  BORDER_CLAP,
  BORDER_TOM,
  BORDER_HHCL,
  BORDER_HHOP,
  BORDER_COWBELL,
  BORDER_CRASH,
];

//--//  General  //--//
let rows;
let cols;
let noteW;
let noteH;
let beatsArray = [];
let isPlaying = false;
let bpm = 120;
// Roadmap: recorder killed. Drum sequencer edits MIDI clips on the drum
// track — no SoundRecorder, no WAV-export dance. Bounce happens once
// at the end via OfflineAudioContext in the engine.
let currentNote = 0;
let nextNote = 0;
let kick, snare, openHat, closedHat;
let crash, clap, cowBell, tom;
let p5Canvas;

//--//  Preloads  //--//
function preload() {
  kick = loadSound("assets/drums/kick-808.wav");
  snare = loadSound("assets/drums/snare-lofi01.wav");
  openHat = loadSound("assets/drums/openhat-slick.wav");
  closedHat = loadSound("assets/drums/hihat-808.wav");
  crash = loadSound("assets/drums/crash-808.wav");
  clap = loadSound("assets/drums/clap-808.wav");
  cowBell = loadSound("assets/drums/cowbell-808.wav");
  tom = loadSound("assets/drums/tom-808.wav");
}

//----- Setup -----//
function setup() {
  let renderer = createCanvas(windowWidth, windowHeight);
  p5Canvas = renderer;
  textFont("Archivo");
  cols = 16;
  rows = 8;
  noteW = (width - LABEL_W - PAD * 2 - GAP * (cols - 1) - BEAT_GAP * 3) / cols;
  noteH = (height - HEADER_H - PAD * 2 - GAP * (rows - 1)) / rows;
  makeGrid(cols, rows);
}

//----- Making it happen -----//
function draw() {
  background(BG);
  drawHeader();
  drawLabels();
  drawDrumPad();
  if (isPlaying) {
    start();
    drawPlayhead();
  }
  textSize(30);
  textAlign(CENTER, CENTER);
}

//----- Timing -----//
function start() {
  let interval = 60 / bpm * 1000 / 4; // ms per 16th note
  if (millis() >= nextNote) {
    lightColumn(currentNote);
    currentNote = (currentNote + 1) % cols;
    nextNote = millis() + interval;
  }
}

//--//  goes through each col and plays sound if note  //--//
function lightColumn(col) {
  if (beatsArray[0][col] === ACTIVE_NOTE) {
    kick.play();
  }
  if (beatsArray[1][col] === ACTIVE_NOTE) {
    snare.play();
  }
  if (beatsArray[2][col] === ACTIVE_NOTE) {
    clap.play();
  }
  if (beatsArray[3][col] === ACTIVE_NOTE) {
    tom.play();
  }
  if (beatsArray[4][col] === ACTIVE_NOTE) {
    closedHat.play();
  }
  if (beatsArray[5][col] === ACTIVE_NOTE) {
    openHat.play();
  }
  if (beatsArray[6][col] === ACTIVE_NOTE) {
    cowBell.play();
  }
  if (beatsArray[7][col] === ACTIVE_NOTE) {
    crash.play();
  }
}

//----- Header -----//
function drawHeader() {
  noStroke();
  fill(BG);
  rect(0, 0, width, HEADER_H);
  stroke("#22251f");
  strokeWeight(1);
  line(0, HEADER_H, width, HEADER_H);
  noStroke();
  fill(HEADER_TEXT_ACTIVE);
  textSize(11);
  textAlign(LEFT, CENTER);
  text(bpm + " BPM", PAD + 6, HEADER_H / 2);
  textAlign(CENTER, CENTER);
  for (let x = 0; x < cols; x++) {
    let px = getNoteX(x) + noteW / 2;
    if (x % 4 === 0) {
      fill(HEADER_TEXT_ACTIVE);
      textSize(11);
      text(floor(x / 4) + 1, px, HEADER_H / 2); // beat number
    } 
    else {
      fill(HEADER_TEXT_INACTIVE);
      textSize(9);
      text(x + 1, px, HEADER_H / 2);
    }
  }
}

//----- Labels -----//
function drawLabels() {
  for (let y = 0; y < rows; y++) {
    let py = getNoteY(y);
    noStroke();
    fill(SURFACE);
    rect(PAD, py, LABEL_W - PAD * 2, noteH, CORNERRADIUS);
    fill(colors[y]);
    rect(PAD, py, 3, noteH, CORNERRADIUS / 2, 0, 0, CORNERRADIUS / 2); // accent stripe
    fill("#a8b0a6");
    textSize(9);
    textAlign(LEFT, CENTER);
    text(labels[y], PAD + 10, py + noteH / 2);
  }
}

//----- Draws the Grid and Fills Colors -----//
function drawDrumPad() {
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let px = getNoteX(x);
      let py = getNoteY(y);
      if (isPlaying && x === currentNote && beatsArray[y][x] === ACTIVE_NOTE) {
        fill(ACTIVE_NOTE_BRIGHT); // active + playing = flash
      } 
      else if (isPlaying && x === currentNote) {
        fill(INACTIVE_COLUMN_HIGHLIGHT);
      } 
      else if (beatsArray[y][x] === ACTIVE_NOTE) {
        fill(colors[y]);
      } 
      else {
        fill(floor(x / 4) % 2 === 0 ? INACTIVE_DRUM_COLOR : INACTIVE_DRUM_ALT); // alternating shades per beat group
      }
      if (
        beatsArray[y][x] === ACTIVE_NOTE &&
        !(isPlaying && x === currentNote)
      ) {
        stroke(borders[y]);
        strokeWeight(1);
      } 
      else {
        noStroke();
      }
      rect(px, py, noteW, noteH, CORNERRADIUS / 2);
    }
  }
}

//----- Playhead -----//
function drawPlayhead() {
  let px = getNoteX(currentNote);
  noStroke();
  fill(PLAYHEAD_SHADOW);
  rect(px, HEADER_H, noteW, height - HEADER_H, CORNERRADIUS / 4);
  fill(PLAYHEAD_COLOR);
  triangle(
    px,
    HEADER_H - 1,
    px + noteW,
    HEADER_H - 1,
    px + noteW / 2,
    HEADER_H + 8,
  );
}

//----- Note Position Helpers -----//
function getNoteX(x) {
  return LABEL_W + PAD + x * (noteW + GAP) + floor(x / 4) * (BEAT_GAP - GAP); // accounts for beat gaps
}

function getNoteY(y) {
  return HEADER_H + PAD + y * (noteH + GAP);
}

//----- Creates Grid Array -----//
function makeGrid(cols, rows) {
  for (let y = 0; y < rows; y++) {
    beatsArray[y] = [];
    for (let x = 0; x < cols; x++) {
      beatsArray[y][x] = INACTIVE_DRUM;
    }
  }
}

function toggleNote(x, y) {
  beatsArray[y][x] =
    beatsArray[y][x] === ACTIVE_NOTE ? INACTIVE_DRUM : ACTIVE_NOTE;
}

//----- Keybinds -----//
function mouseClicked() {
  if (mouseY < HEADER_H || mouseX < LABEL_W) {
    return;
  }
  for (let x = 0; x < cols; x++) {
    for (let y = 0; y < rows; y++) {
      let px = getNoteX(x);
      let py = getNoteY(y);
      if (
        mouseX >= px &&
        mouseX < px + noteW &&
        mouseY >= py &&
        mouseY < py + noteH
      ) {
        toggleNote(x, y);
      }
    }
  }
}

function keyPressed() {
  if (key === "s" || key === "S") {
    saveGrid();
  }
  if (key === "e" || key === "E") {
    exportSound();
  }
  if (key === "l" || key === "L") {
    loadGrid();
  }
  if (key === "c" || key === "C") {
    makeGrid(cols, rows);
  }
  if (key === " ") {
    isPlaying = !isPlaying;
    if (isPlaying) {
      currentNote = 0;
      nextNote = millis();
    }
  }
  if (keyCode === UP_ARROW) {
    bpm = min(bpm + 5, 300);
  }
  if (keyCode === DOWN_ARROW) {
    bpm = max(bpm - 5, 40);
  }
  if (key === "5") {
    closedHat.play();
  }
  if (key === "3") {
    clap.play();
  }
  if (key === "6" || key === "O") {
    openHat.play();
  }
  if (key === "1") {
    kick.play();
  }
  if (key === "8") {
    crash.play();
  }
  if (key === "4") {
    tom.play();
  }
  if (key === "2") {
    snare.play();
  }
  if (key === "7") {
    cowBell.play();
  }
}

//----- Saves grid to local storage -----//
function saveGrid() {
  localStorage.setItem("drumPad", JSON.stringify(beatsArray));
}

//----- Loads grid to use again -----//
function loadGrid() {
  let saved = localStorage.getItem("drumPad");
  if (saved) {
    beatsArray = JSON.parse(saved);
  }
}

//----- Resize -----//
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  noteW = (width - LABEL_W - PAD * 2 - GAP * (cols - 1) - BEAT_GAP * 3) / cols;
  noteH = (height - HEADER_H - PAD * 2 - GAP * (rows - 1)) / rows;
}

function exportSound() {
  // Roadmap: no recorder. Export the pattern as data (MIDI clip JSON).
  // Final WAV bounce is an OfflineAudioContext render, not a recording.
  let pattern = { bpm: bpm, cols: cols, rows: rows, grid: beatsArray };
  localStorage.setItem("drumPad_export", JSON.stringify(pattern));
}

// ---- ai slop ----- //

//----- p5.js Focus / Blur handling -----//
// https://gemini.google.com/app/dea5b331aef3a90e
window.addEventListener("blur", function () {
  if (p5Canvas) {
    p5Canvas.style("filter", "blur(5px) grayscale(20%)");
    p5Canvas.style("transition", "filter 0.3s ease");
    p5Canvas.style("pointer-events", "none");
  }
});

window.addEventListener("focus", function () {
  if (p5Canvas) {
    p5Canvas.style("filter", "none");
    p5Canvas.style("pointer-events", "auto");
  }
});
// Drum Pad done!!!
