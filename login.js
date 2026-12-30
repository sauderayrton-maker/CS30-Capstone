//----- Constants -----//
//--//  look and feel  //--//
const BACKGROUND = "#090a09";
const TILE_DARK = "#141614";
const TILE_DARKER = "#0e100e";
const GOLD = "#b7e26b";
const GRAY = "#8b948a";

const COLORS = ["#b7e26b"];

//----- Variables -----//
//--//  form elements  //--//
let userInput, passInput, loginBtn, createBtn, logoImg, canvas;

//--//  background grid  //--//
let tiles = [],
  tileSize = 50,
  cols,
  rows;

//--//  Preloads  //--//
function preload() {
  logoImg = loadImage("logoround.png");
}

//----- Setup -----//
function setup() {
  canvas = createCanvas(windowWidth, windowHeight);
  textFont("Archivo");
  buildGrid();
  buildForm();
}

//----- Making it happen -----//
function draw() {
  background(BACKGROUND);
  rectMode(CORNER);
  for (let t of tiles) {
    t.update();
    t.display();
  }
  drawPanel();
  drawLogo();
  drawAuthMessage();
}

function keyPressed() {
  if (keyCode === ENTER || keyCode === RETURN) {
    login();
  }
}

//----- Layout Helpers -----//
function panelWidth() {
  return floor(width / 3 / tileSize) * tileSize;
}
function formWidth() {
  return min(280, panelWidth() - 80);
}
function formLeft() {
  return panelWidth() / 2 - formWidth() / 2;
}
function centerY() {
  return height / 2;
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

//----- Form -----//
function buildForm() {
  userInput = createInput("");
  userInput.attribute("placeholder", "USERNAME");
  styleInput(userInput, formLeft(), centerY() - 90, formWidth());

  passInput = createInput("", "password");
  passInput.attribute("placeholder", "PASSWORD");
  styleInput(passInput, formLeft(), centerY() + 30, formWidth());

  loginBtn = createButton("login");
  loginBtn.position(formLeft(), centerY() + 125);
  loginBtn.size(formWidth(), 44);
  loginBtn.style("background", GOLD);
  loginBtn.style("border", "1px solid #b7e26b");
  loginBtn.style("color", "#16240a");
  loginBtn.style("border-radius", "999px");
  loginBtn.style("font-family", 'Archivo, system-ui, sans-serif');
  loginBtn.style("font-weight", "600");
  loginBtn.style("cursor", "pointer");

  loginBtn.mouseOver(setButtonActive);
  loginBtn.mouseOut(setButtonInactive);
  loginBtn.mousePressed(login);

  createBtn = createButton("create user");
  createBtn.position(formLeft(), centerY() + 180);
  createBtn.size(formWidth(), 44);
  createBtn.style("background", "transparent");
  createBtn.style("border", "1px solid #22251f");
  createBtn.style("color", GRAY);
  createBtn.style("border-radius", "999px");
  createBtn.style("font-family", 'Archivo, system-ui, sans-serif');
  createBtn.style("font-weight", "600");
  createBtn.style("cursor", "pointer");
  createBtn.mousePressed(createUser);
}

//----- Button States -----//
function setButtonActive() {
  loginBtn.style("background", GOLD);
  loginBtn.style("color", BACKGROUND);
}

function setButtonInactive() {
  loginBtn.style("background", GOLD);
  loginBtn.style("color", "#16240a");
}

//----- Input Styling -----//
function styleInput(input, x, y, w) {
  input.position(x, y);
  input.size(w, 20);
  input.style("background", "#0e100e");
  input.style("border", "1px solid #22251f");
  input.style("border-radius", "10px");
  input.style("padding", "12px 14px");
  input.style("color", GOLD);
}

//----- Panel Shape -----//
function drawPanelShape() {
  let right = panelWidth();
  let stepSize = tileSize * 4;
  beginShape();
  vertex(0, 0);
  vertex(right, 0);
  for (let y = stepSize; y < height; y += stepSize * 2) {
    vertex(right, y);
    vertex(right - tileSize, y);
    vertex(right - tileSize, min(y + stepSize, height));
    vertex(right, min(y + stepSize, height));
  }
  vertex(right, height);
  vertex(0, height);
  endShape(CLOSE);
}

function getEdgePoints() {
  let right = panelWidth();
  let stepSize = tileSize * 4;
  let points = [{ x: right, y: 0 }];
  for (let y = stepSize; y < height; y += stepSize * 2) {
    points.push(
      { x: right, y: y },
      { x: right - tileSize, y: y },
      { x: right - tileSize, y: min(y + stepSize, height) },
      { x: right, y: min(y + stepSize, height) },
    );
  }
  points.push({ x: right, y: height });
  return points;
}

//----- Panel -----//
function drawPanel() {
  noStroke();
  fill(9, 10, 9, 240);
  drawPanelShape();
  fill("#f2f4ee");
  text("Flux login", 40, 24);
  fill("#a8b0a6");
  text("User name", 40, centerY() - 95);
  text("Password", 40, centerY() + 25);
}

//----- Logo -----//
function drawLogo() {
  if (!logoImg) {
    return;
  }
  imageMode(CENTER);
  image(
    logoImg,
    panelWidth() + (width - panelWidth()) / 2,
    height / 2,
    260,
    260,
  );
}

//----- Tile Class -----//
class Tile {
  constructor(x, y, col) {
    this.x = x;
    this.y = y;
    this.baseColor =
      floor(col / 4) % 2 === 0 ? color(TILE_DARK) : color(TILE_DARKER);
    this.currentColor = this.baseColor;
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
    this.currentColor = lerpColor(this.baseColor, this.glowColor, this.charge);
  }

  display() {
    noStroke();
    fill(this.currentColor);
    rect(this.x + 2, this.y + 2, tileSize - 4, tileSize - 4, 10);
  }
}

//----- Auth: Path A — local accounts, hashed, with sessions -----//
let authMessage = "";

async function login() {
  let user = userInput.value().trim();
  let pass = passInput.value();
  try {
    await verifyLogin(user, pass);
    const remember = true;
    startSession(user, remember);
    authMessage = "";
    window.location.replace("index.html");
  } catch (err) {
    authMessage = err && err.message ? err.message : "Login failed.";
  }
}

async function createUser() {
  let user = userInput.value().trim();
  let pass = passInput.value();
  try {
    await createAccount(user, pass);
    startSession(user, true);
    authMessage = "";
    window.location.replace("index.html");
  } catch (err) {
    authMessage = err && err.message ? err.message : "Could not create account.";
  }
}

function drawAuthMessage() {
  if (!authMessage) {
    return;
  }
  fill("#e88f7d");
  textSize(12);
  textAlign(LEFT, TOP);
  text(authMessage, 40, centerY() + 235);
  fill("#8b948a");
  textSize(11);
  text("Local account — lives in this browser, stored hashed.", 40, centerY() + 255);
}

//----- Resize -----//
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  buildGrid();
}
