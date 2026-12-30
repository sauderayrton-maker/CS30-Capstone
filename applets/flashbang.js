//----- Constants -----//
//--//  look and feel: redesigned 2027 Planner — near-black, hairlines, lime  //--//
const BACKGROUND = "#090a09";
const TILE_DARK = "#141614";
const TILE_DARKER = "#0e100e";
const COLORS = ["#b7e26b"];

//----- Variables -----//
let brightness = 255;
let tiles = [],
  tileSize = 50,
  cols,
  rows;

//----- Setup -----//
function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont("system-ui");
  buildGrid();
}

//----- Making it happen -----//
function draw() {
  background(BACKGROUND);
  for (let t of tiles) {
    t.update();
    t.display();
  }
  words();
  changeColor();
}

//----- Grid -----//
function buildGrid() {
  tiles = [];
  cols = ceil(width / tileSize);
  rows = ceil(height / tileSize);
  for (let x = 0; x < cols; x++) {
    for (let y = 0; y < rows; y++) {
      tiles.push(new Tile(x * tileSize, y * tileSize, x));
    }
  }
}

//----- Fade Out -----//
function changeColor() {
  if (brightness > 0) {
    brightness -= 0.5;
  }
}

//----- Text: plain 14px dim sentence, no glyphs -----//
function words() {
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(14);
  fill("#a8b0a6");
  text("Move to stir, click to return.", width / 2, height / 2);
}

//----- Tile Class -----//
class Tile {
  constructor(x, y, col) {
    this.x = x;
    this.y = y;
    this.baseColor =
      floor(col / 4) % 2 === 0 ? color(TILE_DARK) : color(TILE_DARKER);
    this.glowColor = color(random(COLORS));
    this.charge = 0;
  }

  update() {
    let d = dist(mouseX, mouseY, this.x + tileSize / 2, this.y + tileSize / 2);
    if (d < 100) {
      this.charge = map(d, 0, 100, 1, 0);
    } 
    else {
      this.charge = max(0, this.charge - 0.04);
    }
  }

  display() {
    let dark = lerpColor(this.baseColor, this.glowColor, this.charge);
    let fade = map(brightness, 255, 0, 0, 1);
    let flash = lerpColor(color("#090a09"), color("#f2f4ee"), brightness / 255);
    noStroke();
    fill(lerpColor(flash, dark, fade));
    rect(this.x + 2, this.y + 2, tileSize - 4, tileSize - 4, 10);
  }
}

//----- Mouse Handler -----//
function mousePressed() {
  history.back();
}

//----- Resize -----//
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  buildGrid();
}
