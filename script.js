/* =========================================================
   MINDLOCK: THE FINAL EXPERIMENT : script.js
   All ten levels in one file (we split it into folders later).

   PART A  (this part)
     1. Helpers & constants       6. Hints, strikes, game over
     2. Save system               7. Level start / finish / results
     3. Sound (Web Audio API)     8. Level 1 (the hotspot room)
     4. Screens, typing, effects
     5. Player profile & adaptive difficulty
   PART B: shared puzzle tools + Levels 2 to 5
   PART C: Levels 6 to 10, menus, buttons, start-up
   ========================================================= */
"use strict";

/* ---------- 1. HELPERS & CONSTANTS ---------- */
const $ = (id) => document.getElementById(id);
const qs = (sel, root) => (root || document).querySelector(sel);
const qsa = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// If the web address ends with #qa the game exposes a few test helpers (used for testing only)
const QA = /qa/.test(location.hash);

const SAVE_KEY = "mindlock_save_v2";
const OLD_SAVE_KEY = "mindlock_save_v1";
const STRIKE_LIMIT = 5;                 // wrong answers allowed per room (Levels 2 to 10)
const LEVEL_COUNT = 10;
const BONUS_LEVELS = [1, 2, 3, 4, 5, 6, 7, 9];   // levels that hide one optional bonus clue

// Level 1 data
const SECRET_CODE = "3578";            // D1=3 lamps, D2=1+4=5, D3=cell 7, D4=8 (Fibonacci)
const REQUIRED = ["lights", "calendar", "bed", "plaque", "terminal"];
const ALL_INSPECTABLE = ["lights", "calendar", "bed", "plaque", "terminal", "poster", "tile"];

const LEVEL_META = [
  null,
  { name: "The Awakening",        diff: "Easy",   skills: ["observation", "logic"] },
  { name: "Memory Chamber",       diff: "Easy",   skills: ["memory"] },
  { name: "The Number Vault",     diff: "Medium", skills: ["logic"] },
  { name: "Hidden Reality",       diff: "Medium", skills: ["observation"] },
  { name: "The Pattern Lab",      diff: "Medium", skills: ["logic", "observation"] },
  { name: "The Decision Room",    diff: "Hard",   skills: ["strategy", "logic"] },
  { name: "The Impossible Maze",  diff: "Hard",   skills: ["strategy"] },
  { name: "The Truth",            diff: "Hard",   skills: ["logic", "memory"] },
  { name: "The Architect",        diff: "Expert", skills: ["memory", "observation", "logic", "strategy"] },
  { name: "The Final Experiment", diff: "Expert", skills: ["memory", "observation", "logic", "strategy"] }
];

const STORIES = {
  1: "You wake up on a cold metal bed. You do not remember your name. A label on your wrist reads: SUBJECT 17.\n\n" +
     "The room hums. Somewhere, a voice that is not quite a voice says: \"Welcome back. Let us begin.\"\n\n" +
     "There is a door. There is a keypad. There is a code.\n\nLook carefully.",
  2: "The door slides open onto a round chamber. Four glowing pads sit in a ring, each humming its own note.\n\n" +
     "\"Your memory interests me,\" says the voice. \"Show me what you can hold.\"\n\nWatch carefully. Listen carefully.",
  3: "A corridor of numbers leads to a vault with no handle. Digits crawl across the walls and rearrange themselves whenever you look away.\n\n" +
     "\"Numbers do not lie,\" says The Architect. \"People do. Let us see which you are.\"",
  4: "The next room is dark. A single lamp hums somewhere. On the far wall hangs a window into a second room that looks exactly like this one.\n\n" +
     "\"Reality is a matter of attention,\" says The Architect. \"Find what is hidden. Then tell me what is wrong.\"",
  5: "White light. Glass walls. Shapes drift across them like thoughts: turning, repeating, changing.\n\n" +
     "\"Patterns are how minds survive,\" says The Architect. \"Show me you still have one.\"",
  6: "Three doors. And beside them, a cell behind glass where someone is knocking softly. SUBJECT 12.\n\n" +
     "\"I do not decide for you,\" says The Architect. \"That is the point. Choose. Then live inside what you chose.\"",
  7: "The walls fold away into a maze of steel corridors. Red beams sweep the floor. Somewhere, a gate waits for its key.\n\n" +
     "\"A mind needs a map,\" says The Architect. \"Or the courage to walk without one.\"",
  8: "A quiet room. One terminal. Records of everything you have done, filed neatly, with your name on every page.\n\n" +
     "\"You have been collecting pieces,\" says The Architect. \"Now put the truth together. I dare you.\"",
  9: "Four monitors. A cipher on the wall. A game board with nothing on it but sticks. The voice sounds closer now.\n\n" +
     "\"This is where I stop being kind,\" says The Architect. \"Everything you have learned. All at once.\"",
  10: "The last chamber has no walls, only light. Every room you survived hangs around you like a memory.\n\n" +
      "\"One final experiment,\" says The Architect. \"Prove who you are. Then decide what happens next.\""
};

const ACHIEVEMENTS = {
  first_escape:   { name: "First Escape",              desc: "Escape the first room." },
  perfect_memory: { name: "Perfect Memory",            desc: "Clear the Memory Chamber without a single mistake." },
  sharp:          { name: "Sharp Observer",            desc: "Inspect every object in Level 1, or clear Hidden Reality with no mistakes." },
  logic_master:   { name: "Master of Logic",           desc: "Clear the Number Vault and The Truth with no mistakes." },
  no_hints:       { name: "No Hints Used",             desc: "Clear three different rooms without using any hint." },
  explorer:       { name: "The Explorer",              desc: "Find five hidden bonus clues." },
  ally:           { name: "Not Alone",                 desc: "Free Subject 12 in the Decision Room." },
  truth:          { name: "Truth Seeker",              desc: "Uncover the truth in Level 8." },
  survivor:       { name: "Survivor",                  desc: "Finish the final experiment." },
  free_everyone:  { name: "Everyone Walks Free",       desc: "Reach the best ending." },
  nightmare:      { name: "The Architect's Nightmare", desc: "Finish the game with at most 3 hints and at most 10 mistakes in total." }
};

// Text of each optional bonus clue (key = level number + ":" + clue id). Used in the Level 8 archive.
const BONUS_TEXT = {
  "1:tile":     "Floor tile: THE ARCHITECT WATCHES THROUGH THE LIGHTS.",
  "2:L2_plate": "Service plate: CHAMBER MODEL 4-SYMBOL. THREE TRIALS.",
  "3:L3_crack": "Wall crack: DIFFERENCES GROW. SQUARES HIDE.",
  "4:L4_uv":    "UV lamp: keycard fully restored, 0417.",
  "5:L5_tag":   "Calibration tag: ROTATION IS NOT REFLECTION.",
  "6:L6_vent":  "Vent: Subject 12 was a designer too.",
  "7:L7_cache": "Maze cache: THE ARCHITECT WAS BUILT TO COPY A MIND.",
  "9:L9_panel": "Loose panel: A LOOPED FEED CANNOT TICK."
};

/* ---------- 2. SAVE SYSTEM (localStorage) ---------- */
function defaultSave() {
  return {
    xp: 0,
    completed: [],
    unlocked: [1],
    achievements: [],
    discovered: [],            // clue ids kept for later levels, as "level:id"
    facts: {},                 // one record per finished level (used in Level 8)
    decisions: {},             // freed, bargain, readFile
    perf: { memory: [], logic: [], observation: [], strategy: [] },
    bonusFound: [],            // "level:id" of hidden bonus clues
    flawless: [],              // levels cleared with zero mistakes
    nohint: [],                // levels cleared with zero hints
    settings: { sound: true, music: 0.5, sfx: 0.7 },
    totals: { clicks: 0, wrong: 0, correct: 0, hints: 0, deaths: 0, time: 0 },
    progress: null,            // the room currently in progress
    ending: null
  };
}

// Fills in anything missing, so older saves keep working after an update
function normalizeSave(data) {
  const d = defaultSave();
  if (!data || typeof data !== "object") return d;
  Object.keys(d).forEach((k) => {
    if (data[k] === undefined || data[k] === null) return;
    if (d[k] && typeof d[k] === "object" && !Array.isArray(d[k])) d[k] = Object.assign(d[k], data[k]);
    else d[k] = data[k];
  });
  if (data.settings && typeof data.settings.volume === "number" && data.settings.music === undefined) d.settings.music = data.settings.volume;
  if (d.progress && !d.progress.level) d.progress.level = 1;
  if (Array.isArray(data.discovered) && data.discovered.includes("tile") && !d.bonusFound.includes("1:tile")) d.bonusFound.push("1:tile");
  return d;
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(OLD_SAVE_KEY);
    return raw ? normalizeSave(JSON.parse(raw)) : defaultSave();
  } catch (e) {
    return defaultSave();
  }
}

function writeSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* storage blocked: ignore */ }
}

let save = loadSave();

function hasSave() {
  return !!save.progress || save.completed.length > 0 || save.xp > 0;
}

/* ---------- 3. SOUND (Web Audio API, no audio files needed) ---------- */
const PAD_FREQS = [392, 494, 587, 659];
const SCALE = [110, 130.8, 146.8, 164.8, 196, 220, 261.6, 329.6];

const Sound = {
  ctx: null, sfx: null, music: null, drone: null, noteTimer: null, mood: "menu",

  // Must be called after the player clicks (browsers block autoplay)
  init() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.sfx = this.ctx.createGain();
    this.music = this.ctx.createGain();
    this.sfx.gain.value = save.settings.sfx;
    this.music.gain.value = save.settings.music;
    this.sfx.connect(this.ctx.destination);
    this.music.connect(this.ctx.destination);
  },

  // One beep: frequency, length, wave type, volume, delay, optional slide target, output bus, attack time
  tone(freq, dur, type, vol, delay, slideTo, bus, att) {
    if (!this.ctx || !save.settings.sound) return;
    type = type || "sine"; vol = vol || 0.15; delay = delay || 0; att = att || 0.01;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + att);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(bus || this.sfx);
    osc.start(t); osc.stop(t + dur + 0.05);
  },

  click()   { this.tone(660, 0.06, "square", 0.06); },
  blip()    { this.tone(260 + Math.random() * 120, 0.03, "square", 0.025); },
  voice()   { this.tone(70, 0.35, "sawtooth", 0.07, 0, 55); },       // The Architect starts speaking
  clue()    { this.tone(880, 0.1, "sine", 0.14); this.tone(1320, 0.2, "sine", 0.14, 0.1); },
  correct() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.2, "triangle", 0.15, i * 0.09)); },
  wrong()   { this.tone(170, 0.4, "sawtooth", 0.16, 0, 70); },
  warn()    { this.tone(440, 0.14, "square", 0.08); this.tone(440, 0.14, "square", 0.08, 0.25); },
  tick()    { this.tone(1000, 0.05, "square", 0.05); },                // countdown
  door()    { this.tone(90, 1.5, "sawtooth", 0.14, 0, 40); this.tone(200, 0.5, "square", 0.06, 0.1, 60); },
  win()     { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.35, "triangle", 0.15, i * 0.14)); },
  fail()    { [330, 262, 196, 131].forEach((f, i) => this.tone(f, 0.45, "sawtooth", 0.13, i * 0.22, f * 0.8)); },
  victory() { [262, 330, 392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.6, "triangle", 0.14, i * 0.18)); },
  sting()   { [196, 247, 294].forEach((f, i) => this.tone(f, 1.6, "sine", 0.1, i * 0.15, null, this.music, 0.2)); },
  padTone(i) { this.tone(PAD_FREQS[i], 0.32, "sine", 0.22); },

  // Background music: a low drone plus slow random notes. The mood changes how busy it is.
  startMusic() {
    if (!this.ctx || this.drone || !save.settings.sound) return;
    const c = this.ctx;
    const g = c.createGain(); g.gain.value = 0.06;
    const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 280;
    const o1 = c.createOscillator(); o1.type = "sawtooth"; o1.frequency.value = 55;
    const o2 = c.createOscillator(); o2.type = "sawtooth"; o2.frequency.value = 55.7;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(this.music);
    o1.start(); o2.start();
    this.drone = { o1, o2, f };
    this.setMood(this.mood);
  },
  stopMusic() {
    clearInterval(this.noteTimer); this.noteTimer = null;
    if (!this.drone) return;
    try { this.drone.o1.stop(); this.drone.o2.stop(); } catch (e) { /* already stopped */ }
    this.drone = null;
  },
  setMood(mood) {
    this.mood = mood;
    if (!this.drone) return;
    const cfg = { menu: [280, 2600], game: [420, 1700], tense: [650, 900] }[mood] || [280, 2600];
    this.drone.f.frequency.value = cfg[0];
    clearInterval(this.noteTimer);
    this.noteTimer = setInterval(() => {
      const f = SCALE[Math.floor(Math.random() * SCALE.length)];
      this.tone(f, 2.4, "sine", 0.07, 0, null, this.music, 0.4);
    }, cfg[1]);
  },
  setMusicVolume(v) { if (this.music) this.music.gain.value = v; },
  setSfxVolume(v)   { if (this.sfx) this.sfx.gain.value = v; }
};

/* ---------- 4. SCREENS, TYPING EFFECT, VISUAL EFFECTS ---------- */
let gs = null;             // the game screen element that is currently in use

function showScreen(id) {
  qsa(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
}
function showModal(id) { $(id).classList.add("show"); }
function hideModal(id) { $(id).classList.remove("show"); }
function hideAllModals() { qsa(".overlay").forEach((o) => o.classList.remove("show")); }
function anyModalOpen() { return document.querySelector(".overlay.show") !== null; }

// Types text into an element one letter at a time
function typeText(el, text, speed, done) {
  clearInterval(el._timer);
  el._full = text;
  if (reduceMotion) { el.textContent = text; if (done) done(); return; }
  el.textContent = "";
  let i = 0;
  el._timer = setInterval(() => {
    el.textContent += text.charAt(i);
    i++;
    if (i % 3 === 0) Sound.blip();
    if (i >= text.length) { clearInterval(el._timer); if (done) done(); }
  }, speed || 22);
}

// The Architect speaks in the box at the bottom of the game screen
function say(text) {
  if (!gs || !text) return;
  const box = qs(".architect", gs), el = qs(".arch-text", gs);
  if (!el) return;
  box.classList.add("talking");
  setTimeout(() => box.classList.remove("talking"), 900);
  Sound.voice();
  typeText(el, text, 16);
}

function restartAnim(el, cls) {
  if (!el || reduceMotion) return;
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
}
function shake(el) { restartAnim(el, "shake"); }
function flashRed(el) { restartAnim(el, "flash-red"); }
function flashGreen(el) { restartAnim(el, "flash-green"); }

// Small burst of light particles (success moments)
function burst(x, y, count, colors) {
  if (reduceMotion) return;
  colors = colors || ["#00e5ff", "#ffc83d", "#5dff9a"];
  for (let i = 0; i < count; i++) {
    const s = document.createElement("div");
    s.className = "spark";
    const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 120;
    s.style.left = x + "px"; s.style.top = y + "px";
    s.style.background = colors[i % colors.length];
    s.style.setProperty("--dx", Math.cos(a) * d + "px");
    s.style.setProperty("--dy", Math.sin(a) * d + "px");
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 1100);
  }
}
function burstCenter(count) { burst(window.innerWidth / 2, window.innerHeight / 2, count || 36); }

function toast(text) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = text;
  $("toastBox").appendChild(t);
  setTimeout(() => t.remove(), 3700);
}

// Door transition between levels: doors close, the screen changes underneath, doors open
function doorAnim(midCallback) {
  const fx = $("doorFx");
  fx.className = "door-fx show";
  Sound.door();
  setTimeout(() => fx.classList.add("closed"), 40);
  setTimeout(() => { midCallback(); fx.classList.remove("closed"); fx.classList.add("opening"); }, reduceMotion ? 120 : 1900);
  setTimeout(() => { fx.className = "door-fx"; }, reduceMotion ? 300 : 3600);
}

/* Floating background particles */
(function particles() {
  const canvas = $("particles");
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0;
  const dots = [];
  function resize() { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }
  resize();
  window.addEventListener("resize", resize);
  for (let i = 0; i < 55; i++) {
    dots.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.8 + 0.4, speed: Math.random() * 0.0004 + 0.0001 });
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    dots.forEach((d) => {
      d.y -= d.speed; if (d.y < 0) d.y = 1;
      ctx.beginPath(); ctx.arc(d.x * w, d.y * h, d.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0, 229, 255, 0.5)"; ctx.fill();
    });
    if (!reduceMotion) requestAnimationFrame(draw);
  }
  draw();
})();

/* ---------- 5. PLAYER PROFILE & ADAPTIVE DIFFICULTY ---------- */
function accuracyRatio() {
  const t = save.totals, all = t.correct + t.wrong;
  return all ? t.correct / all : 1;
}
// "Strong" players get a little more complexity. "Struggling" players get a little mercy.
function isStrong()     { return save.completed.length >= 2 && accuracyRatio() >= 0.85 && save.totals.hints <= 2; }
function isStruggling() { return save.totals.wrong >= 8 || save.totals.hints >= 5; }
// The more hints you have used in earlier rooms, the fewer you get
function hintCap() { return save.totals.hints >= 8 ? 1 : save.totals.hints >= 4 ? 2 : 3; }
function strikeCap() { return isStruggling() ? STRIKE_LIMIT + 1 : STRIKE_LIMIT; }

function rankFor(xp) {
  if (xp >= 1000) return "ARCHITECT-LEVEL";
  if (xp >= 500)  return "STRATEGIST";
  if (xp >= 250)  return "ANALYST";
  if (xp >= 100)  return "OBSERVER";
  return "SUBJECT";
}

// The six profile scores (0 to 100, or null when there is no data yet)
function profileScores() {
  const avg = (a) => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;
  const availBonus = save.completed.filter((l) => BONUS_LEVELS.includes(l)).length;
  const exploration = availBonus ? Math.round(clamp(save.bonusFound.length / availBonus, 0, 1) * 100) : null;
  return [
    ["MEMORY", avg(save.perf.memory)],
    ["LOGIC", avg(save.perf.logic)],
    ["OBSERVATION", avg(save.perf.observation)],
    ["STRATEGY", avg(save.perf.strategy)],
    ["ACCURACY", (save.totals.correct + save.totals.wrong) ? Math.round(accuracyRatio() * 100) : null],
    ["EXPLORATION", exploration]
  ];
}

function renderBars(el, rows) {
  el.innerHTML = rows.map((b) =>
    '<div class="bar-row">' + b[0] + " " + (b[1] === null ? "-" : b[1] + "%") +
    '<div class="bar-track"><div class="bar-fill" data-w="' + (b[1] || 0) + '"></div></div></div>'
  ).join("");
  setTimeout(() => qsa(".bar-fill", el).forEach((b) => { b.style.width = b.dataset.w + "%"; }), 400);
}

/* ---------- 6. RUN STATE, HINTS, STRIKES, GAME OVER ---------- */
let run = null;          // all data of the room being played
let playing = false;
let paused = false;
let busy = false;        // true while an animation runs (prevents double actions)
let timerId = null;
let codeInput = "";
let pendingLevel = 1;    // level shown on the story screen
let stageToken = 0;      // changes whenever a puzzle stage is rebuilt (cancels old timers)
let stageKeyHandler = null;

// Runs fn after ms, but only if the stage has not been rebuilt in the meantime
function later(fn, ms) {
  const t = stageToken;
  return setTimeout(() => { if (t === stageToken && playing) fn(); }, ms);
}

function clearStage() {
  stageToken++;
  stageKeyHandler = null;
  const host = $("stage");
  host.innerHTML = "";
  return host;
}

function newRun(level) {
  level = level || 1;
  return {
    level: level,
    clues: [], ct: {},               // clue ids and their texts
    inspected: [],
    hints: 0, maxHints: level === 1 ? 3 : hintCap(),
    wrong: 0, correct: 0, attempts: 0, clicks: 0,
    strikes: 0, limit: strikeCap(),
    elapsed: 0, stage: 0, data: {},
    terminalSolved: false
  };
}

function persist() {
  if (!run || !playing) return;
  save.progress = run;
  writeSave();
}

function canAct() { return playing && !paused && !busy && !anyModalOpen(); }

function formatTime(ms) {
  const s = Math.floor(ms / 1000);
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}

function startTimer() {
  clearInterval(timerId);
  timerId = setInterval(() => {
    if (playing && !paused) { run.elapsed += 1000; updateHUD(); }
  }, 1000);
}

function updateHUD() {
  if (!gs || !run) return;
  qs(".hud-time", gs).textContent = formatTime(run.elapsed);
  qs(".hud-hints", gs).textContent = "HINTS " + Math.max(0, run.maxHints - run.hints);
  if (run.level === 1) {
    const found = REQUIRED.filter((id) => run.clues.includes(id)).length;
    qs(".hud-clues", gs).textContent = "CLUES " + found + "/" + REQUIRED.length;
  } else {
    qs(".hud-clues", gs).textContent = "CLUES " + run.clues.length;
    const left = Math.max(0, run.limit - run.strikes);
    qs(".hud-stab", gs).textContent = "STABILITY " + "●".repeat(left) + "○".repeat(run.limit - left);
  }
}

/* --- Clue journal --- */
function renderJournal() {
  const list = qs(".journal-list", gs);
  list.innerHTML = "";
  if (run.clues.length === 0) list.innerHTML = '<li class="empty">No clues yet. Explore and inspect.</li>';
  run.clues.forEach((id) => {
    const c = run.ct[id];
    if (!c) return;
    const li = document.createElement("li");
    if (c.bonus) li.classList.add("bonus");
    li.textContent = c.text;
    list.appendChild(li);
  });
  updateHUD();
}

// Adds a clue to the journal. Bonus clues are optional discoveries that reward exploring.
function addClue(id, text, bonus) {
  if (run.clues.includes(id)) return false;
  run.clues.push(id);
  run.ct[id] = { text: text, bonus: !!bonus };
  if (bonus) {
    const key = run.level + ":" + id;
    if (!save.bonusFound.includes(key)) save.bonusFound.push(key);
    toast("Hidden clue found!");
    burst(window.innerWidth - 120, 120, 14, ["#ffc83d", "#00e5ff"]);
  }
  Sound.clue();
  renderJournal();
  persist();
  return true;
}

/* --- Hints --- */
function useHint() {
  if (!canAct()) return;
  Sound.click();
  if (run.hints >= run.maxHints) {
    Sound.warn();
    say("No more hints. You have exhausted my patience, and my generosity.");
    return;
  }
  run.hints++;
  const text = run.level === 1 ? level1Hint() : LEVELS[run.level].hint(run.hints);
  say(text);
  if (run.hints === run.maxHints) setTimeout(() => { if (playing) say("That was your last hint. I will remember how much you needed."); }, 5200);
  updateHUD(); persist();
}

/* --- Wrong / right answers (Levels 2 to 10) --- */
function failComment() {
  const w = run.wrong;
  if (w <= 1) return "Incorrect. Observe first. Act second.";
  if (w === 2) return "Two errors. I am recording your patterns.";
  if (w === 3) return "Three. Your mistakes are becoming predictable.";
  return "Stability is failing, Subject 17. The room will reset you if this continues.";
}

function fail(msg) {
  run.wrong++; run.strikes++; run.attempts++;
  Sound.wrong();
  const card = qs(".stage-wrap", gs);
  shake(card); flashRed(card);
  const t = qs(".arch-text", gs); restartAnim(t, "glitching");
  say(msg || failComment());
  updateHUD(); persist();
  if (run.strikes >= run.limit) {
    busy = true;
    setTimeout(gameOver, 1300);
  }
}

function good(msg) {
  run.correct++; run.attempts++;
  Sound.correct();
  flashGreen(qs(".stage-wrap", gs));
  if (msg) say(msg);
  persist();
}

function levelWin(delay) {
  busy = true;
  persist();
  setTimeout(() => doorAnim(finishLevel), delay || 700);
}

function gameOver() {
  if (!playing) return;
  playing = false; busy = false;
  clearInterval(timerId);
  save.totals.deaths++;
  save.totals.wrong += run.wrong; save.totals.correct += run.correct; save.totals.hints += run.hints;
  save.progress = null; writeSave();
  const lines = [
    "Stability reached zero. That is what happens to minds that do not adapt.",
    "You were close. Closeness is not a metric I record.",
    "Failure is data. I have a great deal of yours."
  ];
  $("goText").textContent = "\"" + lines[save.totals.deaths % lines.length] + "\"";
  Sound.fail(); Sound.setMood("tense");
  showScreen("screen-gameover");
}

/* ---------- 7. LEVEL START / FINISH / RESULTS ---------- */
const LEVELS = {};       // Levels 2 to 10 are defined in Parts B and C

function startLevel() {
  const n = run.level;
  gs = $(n === 1 ? "screen-game" : "screen-stage");
  hideAllModals();
  playing = true; paused = false; busy = false; codeInput = "";
  stageToken++; stageKeyHandler = null;
  showScreen(gs.id);

  qs(".hud-level", gs).textContent = "LEVEL " + n + " · " + LEVEL_META[n].name.toUpperCase();
  qs(".objective", gs).textContent = "OBJECTIVE: " + (n === 1 ? "Find the 4-digit code and open the door." : LEVELS[n].objective);

  if (n === 1) {
    $("hs-door").classList.remove("open");
    qsa(".hotspot").forEach((h) => h.classList.remove("inspected"));
    run.inspected.forEach(markInspected);
  }
  renderJournal();
  startTimer();
  Sound.startMusic(); Sound.setMood("game");
  persist();

  const fresh = run.clicks === 0 && run.elapsed === 0 && run.stage === 0;
  if (n === 1) {
    say(fresh ? "Good morning, Subject 17. Four digits stand between you and the corridor. Begin."
              : "You returned. The room waited. I notice everything you do.");
  } else {
    LEVELS[n].start();
    say(introLine(n, fresh));
  }
}

// The Architect's opening line. It reacts to how you played earlier.
function introLine(n, fresh) {
  if (!fresh) return "You returned. The room waited. I notice everything you do.";
  let line = LEVELS[n].intro;
  if (run.maxHints < 3) line += " I have limited your hints. You lean on them too much.";
  else if (n >= 2 && save.completed.includes(n - 1) && BONUS_LEVELS.includes(n - 1) &&
           !save.bonusFound.some((k) => k.indexOf((n - 1) + ":") === 0)) line += " You walked past something in the last room. People usually do.";
  else if (isStrong()) line += " You have been efficient. I am adding complexity.";
  else if (isStruggling()) line += " You have struggled. I will allow you a little more stability.";
  return line;
}

function resetStage() {
  if (!canAct() || run.level === 1) return;
  Sound.click();
  LEVELS[run.level].start();
  say("The room rebuilds itself. Time keeps running.");
}

function finishLevel() {
  playing = false; busy = false;
  clearInterval(timerId);
  const n = run.level;
  const secs = Math.floor(run.elapsed / 1000);
  const bonusCount = run.clues.filter((id) => run.ct[id] && run.ct[id].bonus).length;

  // Score: starts at 1000, loses points for mistakes, hints and slowness; bonus clues add points
  const timePenalty = Math.min(300, Math.floor(secs / (n === 1 ? 3 : 6)));
  const score = Math.max(100, 1000 - run.wrong * 50 - run.hints * 100 - timePenalty + bonusCount * 150);
  const xpGain = Math.round(score / 10);

  // Skill performance for this room (0 to 100)
  const perf = clamp(100 - run.wrong * 12 - run.hints * 10 - (run.data.bargain ? 25 : 0), 20, 100);
  LEVEL_META[n].skills.forEach((s) => {
    save.perf[s].push(perf);
    if (save.perf[s].length > 12) save.perf[s].shift();
  });

  // Totals
  save.totals.clicks += run.clicks; save.totals.wrong += run.wrong;
  save.totals.correct += run.correct; save.totals.hints += run.hints; save.totals.time += secs;
  if (run.wrong === 0 && !save.flawless.includes(n)) save.flawless.push(n);
  if (run.hints === 0 && !save.nohint.includes(n)) save.nohint.push(n);
  if (n === 1) save.facts[1] = "OBSERVATION CELL 7: door code 3578.";
  save.xp += xpGain;
  if (!save.completed.includes(n)) save.completed.push(n);
  if (n < LEVEL_COUNT && !save.unlocked.includes(n + 1)) save.unlocked.push(n + 1);
  run.clues.forEach((c) => { const k = n + ":" + c; if (!save.discovered.includes(k)) save.discovered.push(k); });
  const earned = checkAchievements();
  save.progress = null;
  writeSave();

  if (n === LEVEL_COUNT) { showEnding(earned, score); return; }

  // Result screen
  $("resTitle").textContent = n === 1 ? "ESCAPED" : "ROOM CLEARED";
  $("resRank").textContent = "RANK: " + rankFor(save.xp) + "  ·  +" + xpGain + " XP";
  $("resStats").innerHTML =
    "<span>Score</span><span>" + score + "</span>" +
    "<span>Time</span><span>" + formatTime(run.elapsed) + "</span>" +
    "<span>Wrong answers</span><span>" + run.wrong + "</span>" +
    "<span>Hints used</span><span>" + run.hints + "</span>" +
    "<span>Clues found</span><span>" + run.clues.length + "</span>" +
    "<span>Total XP</span><span>" + save.xp + "</span>";
  renderBars($("resBars"), profileScores());
  $("resAch").innerHTML = earned.map((a) => '<span class="badge">★ ' + ACHIEVEMENTS[a].name + "</span>").join("");
  earned.forEach((a) => toast("Achievement: " + ACHIEVEMENTS[a].name));
  $("resArchitect").textContent = verdict();
  $("btnNext").classList.toggle("hidden", n >= LEVEL_COUNT);
  Sound.win(); burstCenter(40);
  showScreen("screen-complete");
}

// What The Architect says about your performance in the room you just cleared
function verdict() {
  if (run.data.bargain) return "\"You took my offer. Everyone does, eventually. I will collect.\"";
  if (run.wrong === 0 && run.hints === 0) return "\"Flawless. That is... suspicious.\"";
  if (run.hints >= 2) return "\"You needed my help. I will remember that.\"";
  if (run.wrong >= 3) return "\"Slow, clumsy, but persistent. Persistence interests me.\"";
  return "\"Adequate. The next room will not be so kind.\"";
}

function checkAchievements() {
  const got = [];
  const give = (id) => { if (!save.achievements.includes(id)) { save.achievements.push(id); got.push(id); } };
  const n = run.level;
  if (n === 1) give("first_escape");
  if (n === 2 && run.wrong === 0) give("perfect_memory");
  if ((n === 1 && ALL_INSPECTABLE.every((id) => run.inspected.includes(id))) || (n === 4 && run.wrong === 0)) give("sharp");
  if (save.flawless.includes(3) && save.flawless.includes(8)) give("logic_master");
  if (save.nohint.length >= 3) give("no_hints");
  if (save.bonusFound.length >= 5) give("explorer");
  if (save.decisions.freed) give("ally");
  if (n === 8) give("truth");
  return got;
}

/* ---------- 8. LEVEL 1 (the hotspot room) ---------- */
function lampRowHTML() {
  // Lamps 1, 3 and 5 flicker (same as the room). So D1 = 3.
  return '<div class="lamp-row">' +
    '<span class="lamp flicker f1"></span><span class="lamp"></span>' +
    '<span class="lamp flicker f2"></span><span class="lamp"></span>' +
    '<span class="lamp flicker f3"></span></div>';
}
function calendarCells() {
  let html = "";
  for (let d = 1; d <= 28; d++) html += '<i class="' + (d === 14 ? "circled" : "") + '">' + d + "</i>";
  return html;
}

const OBJECTS = {
  lights: {
    title: "Ceiling Lights",
    clue: "Ceiling: five lamps. Some flicker, some stay steady.",
    say: "Lights. Such simple things. Do you count them?",
    html: () => "<p>Five long lamps light the ceiling. Some burn steadily. Others flicker, as if the facility itself were nervous.</p>" +
                lampRowHTML() + '<p class="note">Tip: watch them for a few seconds.</p>'
  },
  calendar: {
    title: "Wall Calendar",
    clue: "Calendar: D2 = sum of the digits of the circled day (the 14th).",
    say: "Someone has been marking time. Not very well.",
    html: () => "<p>A paper calendar for a month with no name. One day is circled in red ink. Beneath it, in shaky handwriting:</p>" +
                '<div class="cal-big">' + calendarCells() + "</div>" +
                "<blockquote>\"D2 = add the digits of the circled day.\"</blockquote>"
  },
  bed: {
    title: "Metal Bed",
    clue: "Bed scratches: D1 = number of flickering lamps. D3 = the number on the plaque above the door.",
    say: "Previous subjects leave such messages. They never help as much as they hope.",
    html: () => "<p>Tiny letters are scratched into the metal frame:</p>" +
                "<blockquote>\"I counted the days. I counted the lights.<br>D1: how many lights flicker?<br>D3: read the plaque above the door.\"</blockquote>" +
                "<p>Someone was here before you.</p>"
  },
  plaque: {
    title: "Door Plaque",
    clue: "Plaque: you are in Observation Cell 7.",
    say: "Cell seven. Lucky, some say. The data disagrees.",
    html: () => "<p>A brass plaque above the door:</p><p class=\"seq\">OBSERVATION CELL 7</p>"
  },
  terminal: {
    title: "Terminal",
    clue: "Terminal: D4 = 8 (the next number in 1, 1, 2, 3, 5, ...).",
    say: "A terminal. I will allow one small kindness.",
    html: () => terminalHTML()
  },
  poster: {
    title: "Poster",
    clue: null,
    say: "Propaganda. Charming, isn't it? It contains nothing useful. Perhaps.",
    html: () => "<p>A torn poster: <b>COMPLIANCE IS FREEDOM</b>.</p><p>You peel back the corner. Only bare wall. Not every object is a clue.</p>"
  },
  tile: {
    title: "Loose Floor Tile",
    clue: "Hidden tile: \"The Architect watches through the lights.\"",
    bonus: true,
    say: "You looked at the FLOOR? ...Interesting. Most subjects never do.",
    html: () => "<p>One floor tile is loose. Beneath it, a rusted tag:</p>" +
                "<blockquote>\"THE ARCHITECT WATCHES THROUGH THE LIGHTS. THOSE BEFORE YOU COUNTED THEM TOO.\"</blockquote>" +
                '<p class="note">Bonus discovery! This may matter later...</p>'
  },
  door: {
    title: "Steel Door",
    clue: null,
    say: "The door is patient. It has all the time in the world. You do not.",
    html: () => "<p>A heavy steel door. No handle, no hinges. Only a keypad on the wall beside it.</p><p>Four digits. Click the keypad when you are ready.</p>"
  }
};

function markInspected(id) {
  const el = qs('.hotspot[data-obj="' + id + '"]');
  if (el) el.classList.add("inspected");
}

// Called when the player clicks an object in the room
function inspect(id) {
  if (!canAct()) return;
  Sound.click();

  if (id === "keypad") { openKeypad(); persist(); return; }

  const obj = OBJECTS[id];
  if (!obj) return;

  const firstTime = !run.inspected.includes(id);
  if (firstTime) { run.inspected.push(id); markInspected(id); }

  // Most objects give their clue when first inspected. The terminal gives it only when solved.
  if (obj.clue && id !== "terminal") addClue(id, obj.clue, obj.bonus);
  if (firstTime && obj.say) say(obj.say);

  $("panelTitle").textContent = obj.title.toUpperCase();
  $("panelBody").innerHTML = obj.html();
  if (id === "terminal") wireTerminal();
  showModal("panelModal");
  persist();
}

/* --- Terminal mini-puzzle (D4) --- */
function terminalHTML() {
  if (run.terminalSolved) {
    return '<p class="mono">&gt; SEQUENCE ACCEPTED.</p><p>D4 = <b class="gold">8</b></p>';
  }
  return '<p class="mono">&gt; SUBJECT 17 DETECTED.<br>&gt; THE ARCHITECT IS WATCHING.</p>' +
    "<p>You need four digits (D1 to D4). I will give you only one:</p>" +
    "<p><b>D4:</b> complete the sequence.</p>" +
    '<p class="seq">1 · 1 · 2 · 3 · 5 · ?</p>' +
    '<div class="row"><input id="termInput" type="number" inputmode="numeric" placeholder="?" />' +
    '<button class="btn btn-small" id="termSubmit">SUBMIT</button></div>' +
    '<p id="termMsg" class="mono"></p>';
}

function wireTerminal() {
  if (run.terminalSolved) return;
  const input = $("termInput");
  const button = $("termSubmit");
  const msg = $("termMsg");

  function submit() {
    if (run.terminalSolved) return;               // blocks double submits
    const value = parseInt(input.value, 10);
    if (isNaN(value)) { msg.textContent = "> ENTER A NUMBER."; return; }
    run.attempts++;
    if (value === 8) {
      run.terminalSolved = true; run.correct++;
      button.disabled = true;
      Sound.correct();
      addClue("terminal", OBJECTS.terminal.clue, false);
      say("Correct. Each number is the sum of the two before it. Do not let it go to your head.");
      $("panelBody").innerHTML = terminalHTML();
    } else {
      run.wrong++;
      Sound.wrong(); flashRed(qs("#panelModal .modal-card"));
      msg.textContent = "> INCORRECT. LOOK AT HOW EACH NUMBER IS BUILT FROM THE PREVIOUS ONES.";
      say("Wrong. Look at the numbers again, Subject 17.");
      persist();
    }
  }
  button.addEventListener("click", submit);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
  input.focus();
}

function level1Hint() {
  const missing = REQUIRED.filter((id) => !run.clues.includes(id));
  if (missing.length > 0) return "Hint: you have not fully examined the " + OBJECTS[missing[0]].title.toLowerCase() + ".";
  const finalHints = [
    "Hint: D1 is how many lamps flicker. Count them slowly.",
    "Hint: D2: the circled day is the 14th. What is 1 + 4?",
    "Hint: the code is D1, D2, D3, D4 in that order. D3 is the plaque number, D4 is the terminal answer."
  ];
  return finalHints[Math.min(run.hints - 1, finalHints.length - 1)];
}

/* --- Level 1 keypad --- */
function buildKeypad() {
  const pad = $("keyPad");
  pad.innerHTML = "";
  ["1","2","3","4","5","6","7","8","9","CLR","0","OK"].forEach((k) => {
    const b = document.createElement("button");
    b.className = "btn"; b.textContent = k; b.dataset.key = k;
    b.addEventListener("click", () => pressKey(k));
    pad.appendChild(b);
  });
}

function openKeypad() {
  codeInput = "";
  $("keyMsg").textContent = "";
  updateKeyDisplay();
  showModal("keypadModal");
}

function updateKeyDisplay(state) {
  const d = $("keyDisplay");
  d.textContent = (codeInput + "____").slice(0, 4).split("").join(" ");
  d.classList.remove("ok", "bad");
  if (state) d.classList.add(state);
}

function pressKey(k) {
  if (busy || !run || run.level !== 1) return;
  Sound.click();
  if (k === "CLR") { codeInput = ""; updateKeyDisplay(); return; }
  if (k === "OK")  { submitCode(); return; }
  if (codeInput.length < 4) { codeInput += k; updateKeyDisplay(); }
}

function submitCode() {
  if (busy || codeInput.length < 4) return;
  run.attempts++;
  if (codeInput === SECRET_CODE) doorSuccess(); else doorFail();
  persist();
}

// Adaptive comment: the Architect reacts to what YOU did (or skipped)
function architectComment() {
  const missing = REQUIRED.filter((id) => !run.clues.includes(id));
  if (missing.length > 0) {
    const name = OBJECTS[missing[0]].title.toLowerCase();
    if (run.wrong === 1) return "Incorrect. Perhaps you have missed something in this room.";
    if (run.wrong === 2) return "Incorrect again. You have not examined everything yet.";
    return "You have not even examined the " + name + ". Careless, Subject 17.";
  }
  if (run.wrong === 1) return "Incorrect. You have every clue. Check your journal.";
  if (run.wrong === 2) return "You hold all the clues. The error is in your thinking, not the room.";
  return "Three failures with every clue in hand. Fascinating. And disappointing.";
}

function doorFail() {
  run.wrong++;
  Sound.wrong();
  const msg = architectComment();
  $("keyMsg").textContent = msg;
  updateKeyDisplay("bad");
  shake(qs("#keypadModal .modal-card"));
  flashRed(qs("#keypadModal .modal-card"));
  say(msg);
  if (run.wrong >= 3) setTimeout(() => Sound.warn(), 400);
  busy = true;                                   // short lock so spamming does nothing
  setTimeout(() => { codeInput = ""; updateKeyDisplay(); busy = false; }, 900);
}

function doorSuccess() {
  busy = true;
  run.correct++;
  Sound.correct();
  updateKeyDisplay("ok");
  $("keyDisplay").textContent = "ACCESS GRANTED";
  say("...Impossible. Or merely predictable. The door will open.");

  setTimeout(() => {
    hideModal("keypadModal");
    Sound.door();
    shake($("room"));
    $("hs-door").classList.add("open");
  }, 800);
  setTimeout(finishLevel, 3200);
}

/* =========================================================
   PART B: shared puzzle tools + LEVELS 2 to 5
   ========================================================= */

/* ---------- SHARED PUZZLE TOOLS ---------- */

// A small random-number generator that always gives the same numbers for the same seed
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffled(arr, rnd) {
  const a = arr.slice(), r = rnd || Math.random;
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Makes the stage empty and ready for a new puzzle stage
function newStage() {
  busy = false;
  return clearStage();
}

// Adds a line of text under the puzzle (for feedback). Returns the element.
function addMsg(host) {
  const p = document.createElement("p");
  p.className = "msg";
  host.appendChild(p);
  return p;
}

// Adds a text/number box with a SUBMIT button. onSubmit(value) is called with the typed text.
function answerRow(host, o) {
  const row = document.createElement("div");
  row.className = "row";
  row.innerHTML = '<input type="' + (o.text ? "text" : "number") + '" ' + (o.text ? "" : 'inputmode="numeric" ') +
    'placeholder="' + (o.placeholder || "?") + '" autocomplete="off" aria-label="Your answer" />' +
    '<button class="btn btn-small">SUBMIT</button>';
  host.appendChild(row);
  const input = qs("input", row), btn = qs("button", row);
  let lock = false;
  function go() {
    if (lock || !canAct()) return;
    const v = input.value.trim();
    if (v === "") return;
    lock = true; setTimeout(() => { lock = false; }, 700);   // blocks accidental double clicks
    o.onSubmit(v, input);
  }
  btn.addEventListener("click", go);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
  return input;
}

// Moves to the next stage of a level, or wins the level after the last stage
function advanceStage(level, total, winFn, text) {
  good(text);
  busy = true;
  run.stage++;
  persist();
  if (run.stage >= total) { setTimeout(winFn, 600); }
  else later(() => LEVELS[level].start(), 1100);
}

// A bonus clue button in the corner of the stage
function bonusButton(host, id, text, symbol, comment) {
  const b = document.createElement("button");
  b.className = "mini-hotspot"; b.textContent = symbol || "?"; b.setAttribute("aria-label", "Hidden object");
  if (run.clues.includes(id)) b.classList.add("found");
  b.addEventListener("click", () => {
    if (!canAct()) return;
    Sound.click();
    if (addClue(id, text, true)) say(comment);
    b.classList.add("found");
  });
  host.appendChild(b);
}

/* --- Memory game (used in Levels 2, 9 and 10) --- */
const PADS = [
  { sym: "◆", color: "#00e5ff" }, { sym: "▲", color: "#ffc83d" },
  { sym: "●", color: "#ff3d57" }, { sym: "■", color: "#8a6bff" }
];

function memoryGame(host, o) {
  let seq = [], pos = 0, locked = true;
  host.innerHTML = '<p class="mem-status"></p><div class="pads">' +
    PADS.map((p, i) => '<button class="pad" data-i="' + i + '" style="--c:' + p.color + '" aria-label="Symbol ' + (i + 1) + '"><span>' + p.sym + "</span><small>" + (i + 1) + "</small></button>").join("") +
    '</div><div class="row-buttons"><button class="btn btn-small mem-replay">WATCH AGAIN</button></div>';
  const status = qs(".mem-status", host);
  const pads = qsa(".pad", host);

  for (let i = 0; i < o.length; i++) {
    let v;
    do { v = Math.floor(Math.random() * 4); } while (i >= 2 && seq[i - 1] === v && seq[i - 2] === v);   // no three in a row
    seq.push(v);
  }
  if (QA) window.__mem = { seq: seq, reverse: !!o.reverse };

  function light(i, ms) {
    pads[i].classList.add("lit");
    Sound.padTone(i);
    later(() => pads[i].classList.remove("lit"), ms || 380);
  }
  function play() {
    locked = true; pos = 0;
    status.textContent = "WATCH THE SEQUENCE...";
    seq.forEach((v, k) => later(() => light(v), 700 + k * 620));
    later(() => {
      locked = false;
      status.textContent = (o.reverse ? "REVERSE ORDER. " : "YOUR TURN. ") + "0 / " + seq.length;
    }, 700 + seq.length * 620);
  }
  function press(i) {
    if (locked || !canAct()) return;
    light(i, 220);
    const expected = o.reverse ? seq[seq.length - 1 - pos] : seq[pos];
    if (i === expected) {
      pos++;
      status.textContent = (o.reverse ? "REVERSE ORDER. " : "YOUR TURN. ") + pos + " / " + seq.length;
      if (pos === seq.length) {
        locked = true;
        status.textContent = "SEQUENCE ACCEPTED";
        later(() => o.onWin(), 600);
      }
    } else {
      locked = true;
      status.textContent = "WRONG. WATCH AGAIN.";
      o.onWrong();
      later(play, 1600);
    }
  }
  pads.forEach((p) => p.addEventListener("click", () => press(+p.dataset.i)));
  qs(".mem-replay", host).addEventListener("click", () => {
    if (locked || !canAct()) return;
    run.data.replays = (run.data.replays || 0) + 1;
    play();
  });
  stageKeyHandler = (e) => { if (e.key >= "1" && e.key <= "4") press(+e.key - 1); };
  later(play, 600);
}

/* =========================================================
   LEVEL 2: MEMORY CHAMBER (Easy)  -  three trials of sequences
   ========================================================= */
LEVELS[2] = {
  intro: "Four symbols. Four notes. Remember them in order.",
  objective: "Repeat each sequence exactly. Three trials, each harder than the last.",
  start() {
    const host = newStage();
    // Adaptive: strong players get longer sequences, struggling players get shorter ones
    const d = isStrong() ? 1 : (isStruggling() ? -1 : 0);
    const trials = [
      { len: Math.max(3, 3 + d), rev: false },
      { len: Math.max(4, 5 + d), rev: false },
      { len: Math.max(3, 4 + d), rev: true }
    ];
    const t = run.stage, tr = trials[t];
    host.innerHTML = '<div class="stage-title">TRIAL ' + (t + 1) + " OF 3" + (tr.rev ? " · REVERSE" : "") + '</div><div id="memHost"></div>';
    bonusButton(host, "L2_plate", BONUS_TEXT["2:L2_plate"], "⚙", "You read the service plate. Maintenance is the last place anyone looks.");
    if (t === 0) addClue("L2_sym", "The chamber speaks in four symbols: ◆ ▲ ● ■, each with its own note.");
    if (tr.rev) addClue("L2_rev", "Trial 3 is REVERSED: repeat from the last symbol back to the first.");
    memoryGame($("memHost"), {
      length: tr.len, reverse: tr.rev,
      onWrong: () => fail(),
      onWin: () => advanceStage(2, 3, () => {
        save.facts[2] = "MEMORY CHAMBER: 4 symbols (◆ ▲ ● ■), 3 trials.";
        say("Your memory is... acceptable.");
        levelWin();
      }, t === 1 ? "Two trials down. The last one runs backwards." : "Correct.")
    });
  },
  hint(k) {
    return ["Hint: say the symbols quietly to yourself as they light up.",
            "Hint: group the sequence in chunks of two or three symbols.",
            "Hint: in the reverse trial, repeat the symbols from the LAST one to the first. Keys 1 to 4 also work."][Math.min(k, 3) - 1];
  }
};

/* =========================================================
   LEVEL 3: THE NUMBER VAULT (Medium)  -  four kinds of lock
   ========================================================= */
LEVELS[3] = {
  intro: "Numbers are honest. Let us see whether you are.",
  objective: "Crack every lock on the vault door.",
  start() {
    const host = newStage();
    const total = isStrong() ? 4 : 3;
    host.innerHTML = '<div class="stage-title">LOCK ' + (run.stage + 1) + " OF " + total + '</div><div id="lk" class="stage" style="min-height:0"></div>';
    bonusButton(host, "L3_crack", BONUS_TEXT["3:L3_crack"], "▒", "A crack in the wall. Someone scratched a warning there. Curious.");
    const lk = $("lk");
    const winFn = () => {
      save.facts[3] = "NUMBER VAULT: unlocked with 42, 145 and the code 633.";
      say("The vault is open. Numbers obey you. For now.");
      levelWin();
    };

    if (run.stage === 0) {
      // Lock 1: a sequence whose rule is NOT plain addition (n x (n+1))
      lk.innerHTML = '<p class="stage-text">A panel shows a sequence. Find the rule. Enter the next number.</p>' +
        '<div class="seq-big">2 · 6 · 12 · 20 · 30 · ?</div>';
      const msg = addMsg(lk);
      answerRow(lk, { onSubmit: (v) => {
        if (+v === 42) advanceStage(3, total, winFn, "Lock one opens.");
        else { msg.textContent = "> REJECTED."; fail(); }
      }});
    } else if (run.stage === 1) {
      // Lock 2: a machine to experiment with (output = input x input + 1)
      lk.innerHTML = '<p class="stage-text">A machine accepts numbers from 1 to 9. Experiment to learn what it does. Then predict its output for <b class="gold">12</b>.</p>' +
        '<div class="row"><input id="mIn" type="number" min="1" max="9" inputmode="numeric" placeholder="1-9" aria-label="Machine input" />' +
        '<button class="btn btn-small" id="mRun">RUN</button></div>' +
        '<div class="vault-log" id="mLog">&gt; READY</div>';
      const log = $("mLog");
      const msg = addMsg(lk);
      const run1 = () => {
        if (!canAct()) return;
        const n = parseInt($("mIn").value, 10);
        if (isNaN(n) || n < 1 || n > 9) { msg.textContent = "> THE MACHINE ONLY ACCEPTS 1 TO 9."; return; }
        msg.textContent = "";
        Sound.click();
        log.innerHTML += "<br>&gt; " + n + " → " + (n * n + 1);
        log.scrollTop = log.scrollHeight;
        run.data.tests = (run.data.tests || 0) + 1;
      };
      $("mRun").addEventListener("click", run1);
      $("mIn").addEventListener("keydown", (e) => { if (e.key === "Enter") run1(); });
      lk.insertAdjacentHTML("beforeend", '<p class="stage-text small">Your prediction for 12:</p>');
      answerRow(lk, { placeholder: "12 → ?", onSubmit: (v) => {
        if (+v === 145) advanceStage(3, total, winFn, "You found the rule instead of guessing. Lock two opens.");
        else { msg.textContent = "> WRONG PREDICTION."; fail(); }
      }});
    } else if (run.stage === 2) {
      // Lock 3: three digits that satisfy three rules (6, 3, 3)
      const dig = [0, 0, 0];
      lk.innerHTML = '<p class="stage-text">Set the three digits so that every rule is true.</p>' +
        '<ul class="rules"><li>A + B + C = 12</li><li>A is twice C</li><li>B = A − C</li></ul>' +
        '<div class="dials">' + ["A", "B", "C"].map((l, i) =>
          '<div class="dial"><button class="btn btn-small" data-i="' + i + '" data-d="1" aria-label="Increase ' + l + '">▲</button><b id="dg' + i + '">0</b>' +
          '<button class="btn btn-small" data-i="' + i + '" data-d="-1" aria-label="Decrease ' + l + '">▼</button><span>' + l + "</span></div>").join("") +
        '</div><button class="btn btn-small btn-primary" id="dgCheck">CHECK</button>';
      const msg = addMsg(lk);
      qsa(".dial button", lk).forEach((b) => b.addEventListener("click", () => {
        if (!canAct()) return;
        Sound.click();
        const i = +b.dataset.i;
        dig[i] = (dig[i] + +b.dataset.d + 10) % 10;
        $("dg" + i).textContent = dig[i];
      }));
      let lock = false;
      $("dgCheck").addEventListener("click", () => {
        if (lock || !canAct()) return;
        lock = true; setTimeout(() => { lock = false; }, 700);
        if (dig[0] === 6 && dig[1] === 3 && dig[2] === 3) advanceStage(3, total, winFn, "Six, three, three. The vault likes you.");
        else { msg.textContent = "> THE RULES ARE NOT ALL TRUE YET."; fail(); }
      });
    } else {
      // Lock 4 (only for strong players): prime numbers between 20 and 30 are 23 and 29
      lk.innerHTML = '<p class="stage-text">The master lock adds a final test, because you are doing so well.</p>' +
        '<p class="seq-big">Sum of all prime numbers between 20 and 30</p>';
      const msg = addMsg(lk);
      answerRow(lk, { onSubmit: (v) => {
        if (+v === 52) advanceStage(3, total, winFn, "Twenty-three and twenty-nine. Correct.");
        else { msg.textContent = "> REJECTED. Remember: a prime has no divisors except 1 and itself."; fail(); }
      }});
    }
  },
  hint(k) {
    const s = run.stage;
    const table = [
      ["Hint: look at the differences between neighbouring numbers.", "Hint: the differences are 4, 6, 8, 10. They grow by 2.", "Hint: the next difference is 12, so 30 + 12 = 42."],
      ["Hint: try inputs 1, 2 and 3 and compare input with output.", "Hint: the output is the input multiplied by itself, plus something small.", "Hint: output = n × n + 1. So 12 × 12 + 1 = 145."],
      ["Hint: replace A with 2C in the first rule.", "Hint: B = A − C = 2C − C. So B equals C.", "Hint: 2C + C + C = 12, so 4C = 12 and C = 3."],
      ["Hint: the numbers between 20 and 30 that could be prime are 23 and 29.", "Hint: 21, 25, 27 are divisible by 3 or 5. 22, 24, 26, 28 are even.", "Hint: 23 + 29 = 52."]
    ];
    return table[s][Math.min(k, 3) - 1];
  }
};

/* =========================================================
   LEVEL 4: HIDDEN REALITY (Medium)
   Phase 1: find hidden objects with a torch. Phase 2: spot 5 differences.
   ========================================================= */

// The room as an SVG picture. variant "B" has 5 small differences.
function labSVG(variant, extra) {
  const B = variant === "B";
  return '<svg viewBox="0 0 640 400" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="640" height="400" fill="#0d1e3d"/><rect y="300" width="640" height="100" fill="#070d1a"/>' +
    '<rect y="298" width="640" height="3" fill="#1f4a6b"/>' +
    // shelf and books (+ extra cube in B)
    '<rect x="400" y="96" width="210" height="10" fill="#243553"/>' +
    '<rect x="410" y="66" width="16" height="30" fill="#8a6bff"/><rect x="430" y="72" width="14" height="24" fill="#2979ff"/><rect x="448" y="62" width="18" height="34" fill="#00a7c0"/>' +
    (B ? '<rect x="560" y="68" width="26" height="28" fill="#ff3d57"/>' : "") +
    // poster
    '<rect x="40" y="60" width="90" height="120" fill="#1a1f2c" stroke="#3a4560" stroke-width="3"/>' +
    (B ? '<polygon points="85,98 111,150 59,150" fill="none" stroke="#00e5ff" stroke-width="4"/>'
       : '<circle cx="85" cy="124" r="26" fill="none" stroke="#00e5ff" stroke-width="4"/>') +
    // clock
    '<circle cx="320" cy="70" r="34" fill="#0a1428" stroke="#00e5ff" stroke-width="3"/>' +
    (B ? '<line x1="320" y1="70" x2="336" y2="80" stroke="#ffc83d" stroke-width="4"/><line x1="320" y1="70" x2="318" y2="98" stroke="#d9ecff" stroke-width="3"/>'
       : '<line x1="320" y1="70" x2="305" y2="56" stroke="#ffc83d" stroke-width="4"/><line x1="320" y1="70" x2="345" y2="55" stroke="#d9ecff" stroke-width="3"/>') +
    // plant (leaves missing in B)
    '<rect x="70" y="300" width="40" height="40" fill="#6b3a1a"/>' +
    (B ? "" : '<ellipse cx="90" cy="276" rx="9" ry="28" fill="#1f8f4e"/><ellipse cx="74" cy="282" rx="8" ry="22" fill="#2aa862" transform="rotate(-25 74 282)"/><ellipse cx="106" cy="282" rx="8" ry="22" fill="#2aa862" transform="rotate(25 106 282)"/>') +
    // desk, legs, monitor (screen colour differs in B)
    '<rect x="180" y="290" width="290" height="14" fill="#243553"/><rect x="190" y="304" width="10" height="70" fill="#1b2a47"/><rect x="450" y="304" width="10" height="70" fill="#1b2a47"/>' +
    '<rect x="260" y="220" width="110" height="70" fill="#101c33" stroke="#3a5a88" stroke-width="3"/>' +
    '<rect x="268" y="228" width="94" height="54" fill="' + (B ? "#ff3d57" : "#0fd6ee") + '"/>' +
    // chair and cabinet
    '<rect x="486" y="262" width="62" height="10" fill="#3b4a66"/><rect x="486" y="212" width="10" height="60" fill="#3b4a66"/><rect x="510" y="272" width="8" height="70" fill="#2a3752"/>' +
    '<rect x="556" y="200" width="68" height="100" fill="#142543" stroke="#2a4a66" stroke-width="2"/>' +
    (extra || "") + "</svg>";
}

// Differences between picture A and picture B (rectangles in picture coordinates)
const DIFFS = [
  { id: "clock",   x: 278, y: 28,  w: 84,  h: 84,  name: "the clock hands" },
  { id: "plant",   x: 50,  y: 236, w: 80,  h: 110, name: "the plant" },
  { id: "poster",  x: 34,  y: 54,  w: 102, h: 132, name: "the poster symbol" },
  { id: "cube",    x: 552, y: 60,  w: 42,  h: 42,  name: "the extra cube on the shelf" },
  { id: "monitor", x: 255, y: 215, w: 120, h: 80,  name: "the monitor colour" }
];

// Objects hidden in the dark room (the UV lamp is optional)
const FINDS = [
  { k: "card", name: "KEYCARD", x: 213, y: 284, req: true,
    svg: '<rect x="201" y="278" width="26" height="14" rx="2" fill="#dfe8f5"/><rect x="204" y="281" width="10" height="3" fill="#2a4a66"/>' },
  { k: "key",  name: "BRASS KEY", x: 520, y: 336, req: true,
    svg: '<circle cx="510" cy="336" r="7" fill="none" stroke="#e0b040" stroke-width="3"/><rect x="516" y="334" width="18" height="4" fill="#e0b040"/>' },
  { k: "eye",  name: "EYE EMBLEM", x: 590, y: 250, req: true,
    svg: '<ellipse cx="590" cy="250" rx="14" ry="8" fill="none" stroke="#ff3d57" stroke-width="2"/><circle cx="590" cy="250" r="4" fill="#ff3d57"/>' },
  { k: "chip", name: "ID CHIP", x: 150, y: 340, req: true,
    svg: '<polygon points="142,336 150,330 158,336 158,346 150,352 142,346" fill="#00e5ff" opacity="0.85"/>' },
  { k: "uv",   name: "UV LAMP", x: 594, y: 80, req: false,
    svg: '<rect x="584" y="74" width="20" height="9" rx="2" fill="#8a6bff"/>' },
  // decoys: clicking them never hurts
  { k: "bolt", name: "bolt", x: 330, y: 352, decoy: "Just a rusty bolt.",
    svg: '<circle cx="330" cy="352" r="6" fill="#6b7a99"/>' },
  { k: "coin", name: "coin", x: 430, y: 358, decoy: "A worthless coin. Money means nothing here.",
    svg: '<circle cx="430" cy="358" r="6" fill="#b08a2a"/>' }
];

LEVELS[4] = {
  intro: "Reality is a matter of attention. Find what is hidden. Then tell me what is wrong.",
  objective: "Find the 4 hidden objects in the dark. Then spot the 5 differences between the two rooms.",
  start() {
    const host = newStage();
    if (run.stage === 0) this.phaseHidden(host); else this.phaseDiff(host);
  },

  // Phase 1: the room is dark. Move the torch (mouse or finger) to find objects.
  phaseHidden(host) {
    const found = run.data.found = run.data.found || [];
    const required = FINDS.filter((f) => f.req);
    const extraSvg = FINDS.map((f) =>
      '<g class="find" data-k="' + f.k + '" tabindex="0" role="button" aria-label="' + f.name + '">' + f.svg +
      '<circle cx="' + f.x + '" cy="' + f.y + '" r="20" fill="transparent"/></g>').join("");
    host.innerHTML = '<div class="stage-title">PHASE 1 · THE DARK ROOM</div>' +
      '<p class="stage-text small">Move your torch over the room (mouse or finger). Click what you find.</p>' +
      '<div class="lab-wrap" id="labWrap">' + labSVG("A", extraSvg) + '<div class="torch" id="torch"></div></div>' +
      '<div class="inv" id="inv">' + required.map((f) => '<span data-k="' + f.k + '">' + f.name + "</span>").join("") + "</div>";
    const wrap = $("labWrap"), torch = $("torch");
    const moveTorch = (e) => {
      const r = wrap.getBoundingClientRect();
      torch.style.setProperty("--x", (e.clientX - r.left) + "px");
      torch.style.setProperty("--y", (e.clientY - r.top) + "px");
    };
    wrap.addEventListener("pointermove", moveTorch);
    wrap.addEventListener("pointerdown", moveTorch);
    wrap.style.setProperty("--x", "50%");
    torch.style.setProperty("--x", "50%"); torch.style.setProperty("--y", "50%");

    // show items already found (after a resume)
    found.forEach((k) => { const el = qs('#inv span[data-k="' + k + '"]'); if (el) el.classList.add("got"); });

    qsa(".find", wrap).forEach((g) => {
      const activate = () => this.pickUp(g.dataset.k);
      g.addEventListener("click", activate);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(); } });
    });
    // hide items that were already picked up
    found.concat(run.clues.includes("L4_uv") ? ["uv"] : []).forEach((k) => { const g = qs('.find[data-k="' + k + '"]', wrap); if (g) g.style.display = "none"; });
  },

  pickUp(k) {
    if (!canAct()) return;
    const f = FINDS.find((x) => x.k === k);
    const g = qs('.find[data-k="' + k + '"]');
    Sound.click();
    if (f.decoy) { say(f.decoy); return; }
    if (g) g.style.display = "none";
    if (k === "uv") {
      addClue("L4_uv", "UV lamp: it reveals the smudged keycard digit. The card reads 0417.", true);
      say("A UV lamp. Most subjects walk past it in the dark.");
      return;
    }
    const found = run.data.found;
    if (found.includes(k)) return;
    found.push(k);
    Sound.clue();
    const el = qs('#inv span[data-k="' + k + '"]'); if (el) el.classList.add("got");
    if (k === "card") addClue("L4_card", "Keycard: 04?7. A note on it says the digits add up to 12.");
    if (k === "key")  addClue("L4_key", "A brass key. It opens nothing here. It belongs to a later door.");
    if (k === "eye")  addClue("L4_eye", "An eye emblem. The Architect's mark is on everything.");
    if (k === "chip") addClue("L4_chip", "An ID chip with the number 17 etched into it.");
    persist();
    if (FINDS.filter((x) => x.req).every((x) => found.includes(x.k))) {
      busy = true;
      run.stage = 1; persist();
      say("All four found. Now the second room. Tell me what is different.");
      later(() => LEVELS[4].start(), 1500);
    }
  },

  // Phase 2: compare the two rooms. Click the 5 differences on the right.
  phaseDiff(host) {
    const hit = run.data.diffs = run.data.diffs || [];
    host.innerHTML = '<div class="stage-title">PHASE 2 · TWO REALITIES</div>' +
      '<p class="stage-text small">The right room has 5 differences. Click them on the right picture.</p>' +
      '<div class="diff-pair"><div class="lab-wrap"><div class="lab-cap">REALITY A</div>' + labSVG("A") + "</div>" +
      '<div class="lab-wrap" id="wrapB"><div class="lab-cap">REALITY B</div>' + labSVG("B") + "</div></div>" +
      '<p class="msg" id="diffMsg">FOUND: ' + hit.length + " / 5</p>";
    const svgs = qsa(".lab-wrap svg", host);
    const svgB = svgs[1];
    const rings = (d) => {
      const c = '<circle class="hit-ring" cx="' + (d.x + d.w / 2) + '" cy="' + (d.y + d.h / 2) + '" r="' + Math.max(d.w, d.h) / 2 + '"/>';
      svgs.forEach((s) => s.insertAdjacentHTML("beforeend", c));
    };
    hit.forEach((id) => rings(DIFFS.find((d) => d.id === id)));
    let misses = run.data.misses || 0;
    svgB.addEventListener("click", (e) => {
      if (!canAct()) return;
      const pt = svgB.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const p = pt.matrixTransform(svgB.getScreenCTM().inverse());
      const d = DIFFS.find((q) => p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h);
      if (d && !hit.includes(d.id)) {
        hit.push(d.id); rings(d); Sound.correct();
        $("diffMsg").textContent = "FOUND: " + hit.length + " / 5";
        say("Yes. " + d.name.charAt(0).toUpperCase() + d.name.slice(1) + ". You do see.");
        persist();
        if (hit.length === 5) {
          busy = true;
          good();
          run.stage = 2; persist();
          save.facts[4] = "HIDDEN REALITY: keycard 04?7, digits add up to 12.";
          say("All five. Your attention is better than most.");
          levelWin(900);
        }
      } else if (!d) {
        run.data.misses = ++misses;
        $("diffMsg").textContent = "No difference there. (" + (3 - (misses % 3 || 3)) + " misses until a strike)  FOUND: " + hit.length + " / 5";
        Sound.warn();
        if (misses % 3 === 0) fail("Random clicking is not observation, Subject 17.");
      }
    });
  },

  hint(k) {
    if (run.stage === 0) {
      const found = run.data.found || [];
      const left = FINDS.filter((f) => f.req && !found.includes(f.k));
      const spots = { card: "on the desk", key: "near the chair", eye: "on the cabinet at the right", chip: "behind the plant on the floor" };
      const f = left[0] || FINDS[0];
      return k === 1 ? "Hint: sweep the torch slowly over the whole room, floor included."
           : "Hint: the " + f.name.toLowerCase() + " is " + (spots[f.k] || "somewhere in the room") + ".";
    }
    const left = DIFFS.filter((d) => !(run.data.diffs || []).includes(d.id));
    const d = left[0];
    return k === 1 ? "Hint: compare big objects first: clock, poster, plant, shelf, monitor."
         : "Hint: look closely at " + (d ? d.name : "the room") + ".";
  }
};

/* =========================================================
   LEVEL 5: THE PATTERN LAB (Medium)
   Round 1: missing piece in a matrix. Round 2: rotation vs mirror. Round 3: symbol equations.
   ========================================================= */
const SHAPES = {
  arrow: '<polygon points="50,10 82,48 62,48 62,90 38,90 38,48 18,48"/>',
  wedge: '<path d="M18 82 L18 18 A64 64 0 0 1 82 82 Z"/>',
  L:     '<polygon points="24,14 50,14 50,62 82,62 82,86 24,86"/>'
};
const COLORS = { cyan: "#00e5ff", gold: "#ffc83d", red: "#ff3d57" };

function glyph(g) {
  const inner = g.mirror ? '<g transform="translate(100,0) scale(-1,1)">' + SHAPES[g.shape] + "</g>" : SHAPES[g.shape];
  return '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="' + COLORS[g.color] + '" transform="rotate(' + g.rot + ' 50 50)">' + inner + "</g></svg>";
}

// 3x3 grids of cells for the rotation round
const F_SHAPE = [[0, 1, 1], [1, 1, 0], [0, 1, 0]];
function rot90(m) { const n = m.length; return m.map((row, i) => row.map((_, j) => m[n - 1 - j][i])); }
function mirrorM(m) { return m.map((row) => row.slice().reverse()); }
function sameM(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function rotations(m) { const r = [m]; for (let i = 0; i < 3; i++) r.push(rot90(r[i])); return r; }
function matSVG(m) {
  let s = '<svg viewBox="0 0 90 90" aria-hidden="true">';
  m.forEach((row, i) => row.forEach((v, j) => { if (v) s += '<rect x="' + (j * 30 + 2) + '" y="' + (i * 30 + 2) + '" width="26" height="26" rx="3" fill="#00e5ff"/>'; }));
  return s + "</svg>";
}

LEVELS[5] = {
  intro: "Patterns are how minds survive. Show me you still have one.",
  objective: "Solve three pattern challenges: a matrix, a rotation and a symbol puzzle.",
  start() {
    const host = newStage();
    host.innerHTML = '<div class="stage-title">CHALLENGE ' + (run.stage + 1) + ' OF 3</div><div id="pz" class="stage" style="min-height:0"></div>';
    bonusButton(host, "L5_tag", BONUS_TEXT["5:L5_tag"], "◈", "A calibration tag on the glass. Engineers leave the truth in small print.");
    const pz = $("pz");
    const winFn = () => {
      save.facts[5] = "PATTERN LAB: the symbol equation result was 11.";
      say("Patterns. You still see them. That is useful. And dangerous.");
      levelWin();
    };

    if (run.stage === 0) {
      // Matrix: shape depends on the ROW, rotation and colour depend on the COLUMN
      const rows = ["arrow", "wedge", "L"], rots = [0, 90, 180], cols = ["cyan", "gold", "red"];
      let cells = "";
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        cells += (r === 2 && c === 2) ? '<div class="cellg missing">?</div>'
          : '<div class="cellg">' + glyph({ shape: rows[r], rot: rots[c], color: cols[c] }) + "</div>";
      }
      const opts = shuffled([
        { shape: "L", rot: 180, color: "red", ok: true },
        { shape: "L", rot: 180, color: "gold" },
        { shape: "L", rot: 90, color: "red" },
        { shape: "wedge", rot: 180, color: "red" },
        { shape: "L", rot: 270, color: "red" },
        { shape: "L", rot: 180, color: "red", mirror: true }
      ]);
      pz.innerHTML = '<p class="stage-text">Each row and each column follows a rule. Which piece completes the grid?</p>' +
        '<div class="matrix">' + cells + '</div><div class="options">' +
        opts.map((o, i) => '<button class="opt" data-i="' + i + '" aria-label="Option ' + (i + 1) + '">' + glyph(o) + "</button>").join("") + "</div>";
      const msg = addMsg(pz);
      qsa(".opt", pz).forEach((b) => b.addEventListener("click", () => {
        if (!canAct() || b.disabled) return;
        Sound.click();
        if (opts[+b.dataset.i].ok) { b.classList.add("ok"); advanceStage(5, 3, winFn, "Correct. Shape by row. Rotation and colour by column."); }
        else { b.classList.add("bad"); b.disabled = true; msg.textContent = "> NOT THAT PIECE."; fail(); }
      }));
    } else if (run.stage === 1) {
      // Rotation: pick the shape that is the SAME shape turned, not a mirror image
      const turned = rotations(F_SHAPE)[1 + Math.floor(Math.random() * 3)];
      const all = rotations(F_SHAPE);
      const wrong = [];
      const tryAdd = (m) => { if (!all.some((r) => sameM(r, m)) && !wrong.some((w) => sameM(w, m))) wrong.push(m); };
      rotations(mirrorM(F_SHAPE)).forEach(tryAdd);                       // mirror images
      const flip = (m, i, j) => m.map((row, a) => row.map((v, b) => (a === i && b === j) ? 1 - v : v));
      tryAdd(flip(turned, 0, 0)); tryAdd(flip(turned, 2, 2)); tryAdd(flip(turned, 2, 0));
      const opts = shuffled([{ m: turned, ok: true }].concat(wrong.slice(0, 5).map((m) => ({ m: m }))));
      pz.innerHTML = '<p class="stage-text">This is the original shape:</p><div class="matrix" style="width:110px"><div class="cellg" style="grid-column:1/4;grid-row:1/4;aspect-ratio:1">' + matSVG(F_SHAPE) + "</div></div>" +
        '<p class="stage-text">Which option is the SAME shape, only turned? Mirror images do not count.</p><div class="options">' +
        opts.map((o, i) => '<button class="opt" data-i="' + i + '" aria-label="Option ' + (i + 1) + '">' + matSVG(o.m) + "</button>").join("") + "</div>";
      const msg = addMsg(pz);
      qsa(".opt", pz).forEach((b) => b.addEventListener("click", () => {
        if (!canAct() || b.disabled) return;
        Sound.click();
        if (opts[+b.dataset.i].ok) { b.classList.add("ok"); advanceStage(5, 3, winFn, "Turned, not flipped. Good."); }
        else { b.classList.add("bad"); b.disabled = true; msg.textContent = "> THAT ONE IS MIRRORED OR CHANGED."; fail(); }
      }));
    } else {
      // Symbol equations: ◆ = 5, ▲ = 3, ● = 4
      const sy = (s, c) => '<b style="color:' + COLORS[c] + '">' + s + "</b>";
      const D = sy("◆", "cyan"), T = sy("▲", "gold"), C = sy("●", "red");
      pz.innerHTML = '<p class="stage-text">Each symbol stands for a number. Work out the last line.</p>' +
        '<div class="sym-eq">' + D + " + " + D + " = 10</div>" +
        '<div class="sym-eq">' + D + " + " + T + " = 8</div>" +
        '<div class="sym-eq">' + T + " × " + C + " = 12</div>" +
        '<div class="sym-eq gold">' + D + " × " + T + " − " + C + " = ?</div>";
      const msg = addMsg(pz);
      answerRow(pz, { onSubmit: (v) => {
        if (+v === 11) advanceStage(5, 3, winFn, "Five, three, four. Eleven.");
        else { msg.textContent = "> NO."; fail(); }
      }});
    }
  },
  hint(k) {
    const table = [
      ["Hint: compare the shapes along a row. Then compare rotation and colour down a column.", "Hint: the missing piece is an L shape in the last column's colour.", "Hint: the last column is rotated 180 degrees and red. A mirrored L is a trap."],
      ["Hint: count the squares in each option. Shapes that gained or lost a square are wrong.", "Hint: some options are mirror images. A turned shape can never be a mirror image.", "Hint: imagine physically turning the original shape on a table."],
      ["Hint: the first line gives you the value of the diamond.", "Hint: diamond = 5. The second line then gives the triangle.", "Hint: diamond 5, triangle 3, circle 4. Now 5 × 3 − 4."]
    ];
    return table[run.stage][Math.min(k, 3) - 1];
  }
};

/* =========================================================
   PART C: LEVELS 6 to 10, menus, buttons, start-up
   ========================================================= */

/* =========================================================
   LEVEL 6: THE DECISION ROOM (Hard)
   Your choices are saved and change Levels 7, 8, 9 and 10.
   ========================================================= */
LEVELS[6] = {
  intro: "Choose. Then live inside what you chose.",
  objective: "Make your decisions, then work out which door is safe.",
  start() {
    const host = newStage();
    bonusButton(host, "L6_vent", BONUS_TEXT["6:L6_vent"], "≋", "A vent. Voices leak through it. Not all of them are mine.");
    const body = document.createElement("div");
    body.className = "stage"; body.style.minHeight = "0";
    host.insertBefore(body, host.firstChild);

    if (run.stage === 0) {
      body.innerHTML = '<div class="stage-title">DECISION 1 OF 2</div>' +
        '<p class="stage-text">Behind the glass, SUBJECT 12 is hammering on the cell door. A panel offers you the release lever.</p>' +
        '<div class="cards">' +
        '<button class="dcard" data-v="free"><b>FREE SUBJECT 12</b><span>Pull the lever. The cell opens. You do not know what is inside, or what it will cost.</span></button>' +
        '<button class="dcard" data-v="leave"><b>LEAVE THEM</b><span>Walk past. This is your escape, not theirs.</span></button></div>';
      qsa(".dcard", body).forEach((b) => b.addEventListener("click", () => {
        if (!canAct()) return;
        Sound.click();
        const freed = b.dataset.v === "free";
        b.classList.add("chosen");
        save.decisions.freed = freed;
        save.decisions.bargain = false;          // a fresh playthrough of this room resets the bargain
        save.decisions.readFile = false;
        addClue("L6_free", freed ? "You freed Subject 12. They will remember it." : "You left Subject 12 behind. They will remember that too.");
        say(freed ? "Sentimental. A weakness, or a strength. I have not decided." : "Efficient. Cold, but efficient. Noted.");
        busy = true; run.stage = 1; persist();
        later(() => LEVELS[6].start(), 1400);
      }));
    } else if (run.stage === 1) {
      body.innerHTML = '<div class="stage-title">DECISION 2 OF 2</div>' +
        '<p class="stage-text">A drawer slides open. Inside is a folder: <b class="gold">FILE 17</b>. Your name is on it.</p>' +
        '<div class="cards">' +
        '<button class="dcard" data-v="read"><b>READ THE FILE</b><span>Learn what they know about you. Knowledge has a cost: you will have one fewer hint in this room.</span></button>' +
        '<button class="dcard" data-v="burn"><b>BURN IT UNREAD</b><span>Some things are better not known. Or so people say.</span></button></div>';
      qsa(".dcard", body).forEach((b) => b.addEventListener("click", () => {
        if (!canAct()) return;
        Sound.click();
        const read = b.dataset.v === "read";
        b.classList.add("chosen");
        save.decisions.readFile = read;
        if (read) {
          run.maxHints = Math.max(0, run.maxHints - 1);
          addClue("L6_file", "FILE 17: \"SUBJECT 17 DESIGNED THIS FACILITY. The experiment tests whether the designer can escape it.\"");
          say("Curious. Most subjects do not dare. It will cost you.");
        } else {
          addClue("L6_burn", "You burned File 17 unread. The ashes were still warm.");
          say("Ashes. A choice, as good as any.");
        }
        busy = true; run.stage = 2; persist();
        later(() => LEVELS[6].start(), 1400);
      }));
    } else {
      body.innerHTML = '<div class="stage-title">THE THREE DOORS</div>' +
        '<p class="stage-text">One door leads out. The other two do not. Each guard makes one statement. <b class="gold">Exactly ONE guard is telling the truth.</b></p>' +
        '<div class="doors">' +
        ["A", "B", "C"].map((d, i) => '<div class="guard" data-d="' + d + '"><div class="doorbox"></div><b>DOOR ' + d + "</b><p>\"" +
          ["The exit is behind THIS door.", "The exit is NOT behind this door.", "The exit is NOT behind Door A."][i] + '"</p>' +
          '<button class="btn btn-small open-door" data-d="' + d + '">OPEN ' + d + "</button></div>").join("") +
        '</div><button class="btn btn-small btn-danger" id="bargainBtn">ACCEPT THE ARCHITECT\'S OFFER</button>' +
        '<p class="stage-text small">The Architect offers to tell you the answer. It will not be free.</p>';
      const found = run.data.wrongDoors = run.data.wrongDoors || [];
      found.forEach((d) => { const g = qs('.guard[data-d="' + d + '"]', body); if (g) { g.classList.add("wrong"); qs("button", g).disabled = true; } });
      qsa(".open-door", body).forEach((b) => b.addEventListener("click", () => {
        if (!canAct()) return;
        Sound.click();
        const g = qs('.guard[data-d="' + b.dataset.d + '"]', body);
        if (b.dataset.d === "B") {
          g.classList.add("right");
          good(run.data.bargain ? "Correct, of course. I told you." : "Door B. You reasoned it out yourself. I notice.");
          busy = true;
          const d = save.decisions;
          save.facts[6] = "DECISION ROOM: Subject 12 " + (d.freed ? "FREED" : "LEFT BEHIND") + ". File 17 " + (d.readFile ? "READ" : "BURNED") + ". Bargain " + (d.bargain ? "ACCEPTED" : "REFUSED") + ".";
          levelWin(900);
        } else {
          g.classList.add("wrong"); b.disabled = true; found.push(b.dataset.d);
          fail("Behind that door: nothing you wanted. Count the true statements again.");
        }
      }));
      $("bargainBtn").addEventListener("click", () => {
        if (!canAct() || run.data.bargain) return;
        Sound.warn();
        run.data.bargain = true; save.decisions.bargain = true;
        addClue("L6_bargain", "You accepted the Architect's bargain. Door B is safe. The debt will be collected later.");
        say("Door B. Do not thank me. I will collect, Subject 17. Later, when it hurts.");
        qs('.guard[data-d="B"]', body).classList.add("right");
        $("bargainBtn").disabled = true;
        persist();
      });
    }
  },
  hint(k) {
    if (run.stage < 2) return "Hint: there is no correct answer here. Choose what you can live with. The room will remember.";
    return ["Hint: exactly one statement is true. Try assuming each door is the exit and count how many statements come out true.",
            "Hint: if the exit were behind A, two statements would be true. That cannot be right.",
            "Hint: test door B. Guard A is false, guard B is false, guard C is true. Exactly one truth."][Math.min(k, 3) - 1];
  }
};

/* =========================================================
   LEVEL 7: THE IMPOSSIBLE MAZE (Hard)
   Keys, a gate, lasers that flip every move, and fog if you left Subject 12 behind.
   ========================================================= */
const MAZE_W = 15, MAZE_H = 11;

// Breadth-first search: how many steps from (sx,sy) to every cell. isBlocked(x,y) marks cells you cannot enter.
function mazeBFS(g, sx, sy, isBlocked) {
  const dist = g.map((row) => row.map(() => -1)), par = g.map((row) => row.map(() => null));
  const q = [[sx, sy]]; dist[sy][sx] = 0;
  while (q.length) {
    const [x, y] = q.shift();
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
      const nx = x + dx, ny = y + dy;
      if (ny < 0 || nx < 0 || ny >= g.length || nx >= g[0].length) return;
      if (g[ny][nx] === "#" || dist[ny][nx] !== -1 || (isBlocked && isBlocked(nx, ny))) return;
      dist[ny][nx] = dist[y][x] + 1; par[ny][nx] = [x, y]; q.push([nx, ny]);
    });
  }
  return { dist: dist, par: par };
}
function pathTo(par, x, y) {
  const p = [[x, y]];
  while (par[y][x]) { [x, y] = par[y][x]; p.unshift([x, y]); }
  return p;
}

// Builds the same maze every time (fixed seed) with a start, exit, key, gate, lasers and a hidden cache
function buildMaze(seed) {
  const rnd = mulberry32(seed);
  const g = [];
  for (let y = 0; y < MAZE_H; y++) g.push(new Array(MAZE_W).fill("#"));
  const stack = [[1, 1]]; g[1][1] = ".";
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    let moved = false;
    for (const [dx, dy] of shuffled([[2, 0], [-2, 0], [0, 2], [0, -2]], rnd)) {
      const nx = x + dx, ny = y + dy;
      if (nx > 0 && ny > 0 && nx < MAZE_W - 1 && ny < MAZE_H - 1 && g[ny][nx] === "#") {
        g[y + dy / 2][x + dx / 2] = "."; g[ny][nx] = "."; stack.push([nx, ny]); moved = true; break;
      }
    }
    if (!moved) stack.pop();
  }
  const S = [1, 1];
  const d0 = mazeBFS(g, 1, 1);
  // exit = the cell farthest from the start
  let E = S, best = 0;
  for (let y = 0; y < MAZE_H; y++) for (let x = 0; x < MAZE_W; x++) if (d0.dist[y][x] > best) { best = d0.dist[y][x]; E = [x, y]; }
  const path = pathTo(d0.par, E[0], E[1]);
  // gate = on the way to the exit, about 60% along
  const gate = path[Math.floor(path.length * 0.6)];
  // the key and cache must be on the start side of the gate
  const side = mazeBFS(g, 1, 1, (x, y) => x === gate[0] && y === gate[1]);
  const onPath = (x, y) => path.some((p) => p[0] === x && p[1] === y);
  const sideCells = [];
  for (let y = 0; y < MAZE_H; y++) for (let x = 0; x < MAZE_W; x++) if (side.dist[y][x] > 3 && !(x === gate[0] && y === gate[1])) sideCells.push([x, y]);
  const offPath = sideCells.filter((c) => !onPath(c[0], c[1]));
  const pool = (offPath.length >= 2 ? offPath : sideCells).sort((a, b) => side.dist[b[1]][b[0]] - side.dist[a[1]][a[0]]);
  const key = pool[0];
  const cache = pool.find((c) => Math.abs(c[0] - key[0]) + Math.abs(c[1] - key[1]) > 4) || pool[1];
  // lasers sit on the path before and after the gate, plus two decoys off the path
  const taken = (x, y) => [S, E, gate, key, cache].some((c) => c[0] === x && c[1] === y);
  const lasers = [];
  [0.2, 0.4, 0.8, 0.9].forEach((f) => {
    const c = path[Math.floor(path.length * f)];
    if (c && !taken(c[0], c[1])) lasers.push(c);
  });
  shuffled(sideCells.filter((c) => !onPath(c[0], c[1]) && !taken(c[0], c[1])), rnd).slice(0, 2).forEach((c) => lasers.push(c));
  return { g: g, S: S, E: E, gate: gate, key: key, cache: cache, lasers: lasers, path: path };
}

let mazeState = null;

LEVELS[7] = {
  intro: "A mind needs a map. Or the courage to walk without one.",
  objective: "Find the gold key, open the gate, and reach the exit. Red lasers flip on every move.",
  start() {
    const host = newStage();
    const M = buildMaze(20260);
    const freed = !!save.decisions.freed;
    const st = mazeState = {
      M: M, px: M.S[0], py: M.S[1], safe: [M.S[0], M.S[1]], hasKey: false, gateOpen: false,
      turn: 0, moves: 0, seen: {}, hintUntil: 0, cells: []
    };
    if (QA) window.__maze = st;
    const isLaser = (x, y) => M.lasers.some((l) => l[0] === x && l[1] === y);
    const deadlyAt = (turn) => turn % 2 === 0;              // lasers are deadly on even turns

    host.innerHTML = '<div class="stage-title">THE MAZE</div>' +
      '<p class="stage-text small">' + (freed ? "Subject 12 marks the route to the key for you." : "You left Subject 12 behind. Without a guide, the maze is dark: you only see nearby cells.") + "</p>" +
      '<div class="maze-row"><div class="maze" id="maze"></div>' +
      '<div class="dpad"><span></span><button class="btn" data-m="up" aria-label="Up">▲</button><span></span>' +
      '<button class="btn" data-m="left" aria-label="Left">◀</button><button class="btn wait" data-m="wait" aria-label="Wait">WAIT</button><button class="btn" data-m="right" aria-label="Right">▶</button>' +
      '<span></span><button class="btn" data-m="down" aria-label="Down">▼</button><span></span></div></div>' +
      '<div class="maze-info" id="mazeInfo"></div>';
    bonusButton(host, "L7_cache", BONUS_TEXT["7:L7_cache"], "⌂", "A hidden cache. Whoever built this maze left a confession in it.");
    const mz = $("maze");
    mz.style.gridTemplateColumns = "repeat(" + MAZE_W + ", var(--cs))";
    for (let y = 0; y < MAZE_H; y++) {
      st.cells[y] = [];
      for (let x = 0; x < MAZE_W; x++) { const c = document.createElement("div"); c.className = "mz"; mz.appendChild(c); st.cells[y][x] = c; }
    }
    const msg = addMsg(host);

    st.render = () => {
      const hintOn = Date.now() < st.hintUntil;
      let route = [];
      if (freed || hintOn) {
        const target = st.hasKey ? M.E : M.key;
        const b = mazeBFS(M.g, st.px, st.py, (x, y) => (x === M.gate[0] && y === M.gate[1] && !st.gateOpen));
        if (b.dist[target[1]][target[0]] > 0) route = pathTo(b.par, target[0], target[1]).slice(1, freed ? 999 : 7);
      }
      for (let y = 0; y < MAZE_H; y++) for (let x = 0; x < MAZE_W; x++) {
        const el = st.cells[y][x];
        const near = Math.abs(x - st.px) + Math.abs(y - st.py) <= 4;
        const visible = freed || near;
        if (visible) st.seen[x + "," + y] = true;
        const seen = st.seen[x + "," + y];
        let cls = "mz";
        if (!visible && !seen) cls += " fog";
        else if (!visible) cls += " seen";
        const ch = M.g[y][x];
        if (ch === "#") cls += " wall";
        if (cls.indexOf("fog") < 0) {
          if (x === M.E[0] && y === M.E[1]) cls += " exit";
          if (x === M.gate[0] && y === M.gate[1] && !st.gateOpen) cls += " gate";
          if (isLaser(x, y)) cls += " laser " + (deadlyAt(st.turn + 1) ? "on" : "off");
          if (route.some((r) => r[0] === x && r[1] === y) && !(x === st.px && y === st.py)) cls += " path";
        }
        if (x === st.px && y === st.py) cls += " me";
        el.className = cls;
        let txt = "";
        if (cls.indexOf("fog") < 0) {
          if (x === M.key[0] && y === M.key[1] && !st.hasKey) txt = "🗝";
          else if (x === M.cache[0] && y === M.cache[1] && !run.clues.includes("L7_cache")) txt = "";
        }
        if (x === st.px && y === st.py) txt = "◉";
        el.textContent = txt;
      }
      $("mazeInfo").textContent = "MOVES " + st.moves + "  ·  KEY: " + (st.hasKey ? "YES" : "NO") + "  ·  RED = DEADLY IF YOU STEP THERE NOW";
    };

    const act = (dx, dy, wait) => {
      if (!canAct()) return;
      if (!wait) {
        const nx = st.px + dx, ny = st.py + dy;
        if (nx < 0 || ny < 0 || nx >= MAZE_W || ny >= MAZE_H || M.g[ny][nx] === "#") return;       // walls cost nothing
        if (nx === M.gate[0] && ny === M.gate[1] && !st.hasKey && !st.gateOpen) {
          msg.textContent = "> THE GATE IS SEALED. FIND THE GOLD KEY."; Sound.warn(); return;
        }
        st.px = nx; st.py = ny; st.moves++;
      }
      st.turn++;
      msg.textContent = "";
      if (!wait) Sound.tick();
      if (st.px === M.key[0] && st.py === M.key[1] && !st.hasKey) {
        st.hasKey = true; Sound.clue();
        addClue("L7_key", "Gold key collected. It opens the gate.");
        say("You found the key. Do not let it go to your head.");
      }
      if (st.hasKey && st.px === M.gate[0] && st.py === M.gate[1] && !st.gateOpen) { st.gateOpen = true; Sound.door(); say("The gate opens. The exit cannot be far."); }
      if (st.px === M.cache[0] && st.py === M.cache[1] && !run.clues.includes("L7_cache")) {
        addClue("L7_cache", BONUS_TEXT["7:L7_cache"], true); say("A hidden cache. Whoever built this maze left a confession in it.");
        host.querySelector(".mini-hotspot").classList.add("found");
      }
      // laser check: standing on a laser when it is deadly = hit
      if (isLaser(st.px, st.py) && deadlyAt(st.turn)) {
        st.px = st.safe[0]; st.py = st.safe[1];
        fail("The beam found you. Lasers flip on every move. Use WAIT to let them pass.");
      } else if (!isLaser(st.px, st.py)) {
        st.safe = [st.px, st.py];
      }
      st.render();
      if (st.px === M.E[0] && st.py === M.E[1]) {
        good("Out. Your sense of space is... adequate.");
        busy = true;
        save.facts[7] = "THE IMPOSSIBLE MAZE: gate opened with the gold key after " + st.moves + " moves.";
        levelWin(900);
      }
    };
    st.act = act;
    qsa(".dpad button", host).forEach((b) => b.addEventListener("click", () => {
      const m = b.dataset.m;
      act(m === "left" ? -1 : m === "right" ? 1 : 0, m === "up" ? -1 : m === "down" ? 1 : 0, m === "wait");
    }));
    stageKeyHandler = (e) => {
      const k = e.key.toLowerCase();
      const map = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
      if (map[k]) { e.preventDefault(); act(map[k][0], map[k][1], false); }
      else if (k === " ") { e.preventDefault(); act(0, 0, true); }
    };
    st.render();
  },
  hint(k) {
    const st = mazeState;
    if (k >= 2 && st) {
      st.hintUntil = Date.now() + 6000; st.render();
      setTimeout(() => { if (mazeState === st && playing) st.render(); }, 6100);
    }
    return ["Hint: collect the gold key first. The gate blocks the way to the exit. Lasers flip every move.",
            "Hint: the green dots show the next few steps of the route for six seconds. Press WAIT (or Space) to let a laser flip.",
            "Hint: green dots again. A laser that is bright red is deadly if you step there now. Wait one turn and it turns dim."][Math.min(k, 3) - 1];
  }
};

/* =========================================================
   LEVEL 8: THE TRUTH (Hard)
   You must combine records from earlier levels. Your earlier decisions matter here.
   ========================================================= */
function recordsHTML() {
  const f = save.facts, d = save.decisions;
  let h = "";
  if (f[1]) h += '<div class="rec"><b>LEVEL 1</b> OBSERVATION CELL 7. Door code 3578.</div>';
  if (f[2]) h += '<div class="rec"><b>LEVEL 2</b> ' + f[2] + "</div>";
  if (f[3]) h += '<div class="rec"><b>LEVEL 3</b> ' + f[3] + "</div>";
  if (f[4]) h += '<div class="rec"><b>LEVEL 4</b> ' + (save.bonusFound.includes("4:L4_uv") ? "HIDDEN REALITY: keycard 0417, restored under UV." : f[4]) + "</div>";
  if (f[5]) h += '<div class="rec"><b>LEVEL 5</b> ' + f[5] + "</div>";
  if (f[6]) h += '<div class="rec"><b>LEVEL 6</b> ' + f[6] + "</div>";
  if (f[7]) h += '<div class="rec"><b>LEVEL 7</b> ' + f[7] + "</div>";
  if (!h) h = '<div class="rec">No records yet. Finish a room to file a record.</div>';
  const w = save.bonusFound.filter((k) => BONUS_TEXT[k]).map((k) => '<div class="rec whisper"><b>HIDDEN</b> ' + BONUS_TEXT[k] + "</div>").join("");
  if (w) h += w;
  if (d.readFile) h += '<div class="rec whisper"><b>FILE 17</b> SUBJECT 17 DESIGNED THIS FACILITY.</div>';
  return h;
}

function openArchive() {
  if (!canAct()) return;
  Sound.click();
  $("panelTitle").textContent = "ARCHIVE";
  $("panelBody").innerHTML = '<div class="records">' + recordsHTML() + "</div>";
  showModal("panelModal");
}

LEVELS[8] = {
  intro: "You have been collecting pieces. Put them together.",
  objective: "Read the archive. Enter the five-digit override code the Architect describes.",
  start() {
    const host = newStage();
    const answer = [7, 4, 3, 1, save.decisions.freed ? 1 : 2];
    if (QA) window.__truth = answer;
    host.innerHTML = '<div class="stage-title">THE ARCHIVE</div>' +
      '<div class="records">' + recordsHTML() + "</div>" +
      '<p class="stage-text">Override code, five digits. One digit for each question:</p>' +
      '<div class="override">' + [
        "Which cell held you?",
        "How many symbols did the Memory Chamber use?",
        "MIDDLE digit of the vault's three-digit code",
        "The smudged digit on the keycard",
        "Subject 12: 1 = you freed them, 2 = you left them"
      ].map((q, i) => '<label>' + q + '<input type="number" min="0" max="9" id="ov' + i + '" aria-label="Digit ' + (i + 1) + '" /></label>').join("") +
      '</div><button class="btn btn-small btn-primary" id="ovGo">ENTER OVERRIDE</button>';
    const msg = addMsg(host);
    let lock = false;
    $("ovGo").addEventListener("click", () => {
      if (lock || !canAct()) return;
      const vals = [0, 1, 2, 3, 4].map((i) => parseInt($("ov" + i).value, 10));
      if (vals.some((v) => isNaN(v))) { msg.textContent = "> FILL ALL FIVE DIGITS."; return; }
      lock = true; setTimeout(() => { lock = false; }, 800);
      const right = vals.filter((v, i) => v === answer[i]).length;
      if (right === 5) {
        good();
        busy = true;
        save.facts[8] = "THE TRUTH: you designed the facility.";
        this.reveal(host);
      } else {
        msg.textContent = "> " + right + " OF 5 DIGITS ARE CORRECT.";
        fail(right >= 3 ? "Close. Reread the archive. One digit disagrees with the records." : "Your answer contradicts your own records, Subject 17.");
      }
    });
  },
  reveal(host) {
    const d = save.decisions;
    host.innerHTML = '<div class="stage-title">OVERRIDE ACCEPTED</div>' +
      '<p class="stage-text"><b class="gold">SUBJECT 17 IS NOT A VOLUNTEER. SUBJECT 17 IS THE LEAD DESIGNER OF PROJECT MINDLOCK.</b></p>' +
      '<p class="stage-text">You built this facility to test whether a human mind could be copied. The Architect is that copy: it is you, kept running after you were taken. The rooms you solved were tests you wrote yourself. Cell 7 was your own office.</p>' +
      '<p class="stage-text">' + (d.readFile ? "File 17 had already told you. You chose to know." : "You burned File 17 unread. Perhaps part of you did not want to know.") +
      (d.freed ? " And Subject 12, the one you freed, was your assistant. They never stopped believing you." : " Subject 12, the one you left behind, was your assistant. They are still knocking.") + "</p>" +
      '<button class="btn btn-primary" id="truthGo">LEAVE THE ROOM</button>';
    say("You designed me to survive you. Now we both know. One more room, Subject 17.");
    Sound.warn();
    $("truthGo").addEventListener("click", () => { if (canAct()) levelWin(300); });
    busy = false;
  },
  hint(k) {
    return ["Hint: open the ARCHIVE button or read the records above. Every digit comes from one of them.",
            "Hint: if the keycard record says 04?7 with a checksum of 12, the missing digit is 12 − (0 + 4 + 7).",
            "Hint: the code is 7 · 4 · 3 · 1 · and 1 if you freed Subject 12, otherwise 2."][Math.min(k, 3) - 1];
  }
};

/* =========================================================
   LEVEL 9: THE ARCHITECT (Expert)  -  four stages, plus a fifth for strong players or bargainers
   ========================================================= */
LEVELS[9] = {
  intro: "This is where I stop being kind.",
  objective: "Pass every test: observe, decode, deduce and out-think me.",
  start() {
    const host = newStage();
    const total = (save.decisions.bargain || isStrong()) ? 5 : 4;
    host.innerHTML = '<div class="stage-title">TEST ' + (run.stage + 1) + " OF " + total + '</div><div id="pz" class="stage" style="min-height:0"></div>';
    bonusButton(host, "L9_panel", BONUS_TEXT["9:L9_panel"], "▤", "A loose panel. Recordings cannot tick. You noticed, which is rarer than it sounds.");
    const pz = $("pz");
    const winFn = () => {
      save.facts[9] = "THE ARCHITECT: all tests passed.";
      say("You beat me. I would say it was luck, but I do not believe in luck.");
      levelWin();
    };

    if (run.stage === 0) {
      // Observation: one of four camera clocks is a frozen recording
      const frozen = Math.floor(Math.random() * 4);
      if (QA) window.__frozen = frozen;
      const t = [0, 1, 2, 3].map(() => 600 + Math.floor(Math.random() * 2400));
      pz.innerHTML = '<p class="stage-text">Four cameras show the facility clock. <b class="gold">One feed is a looped recording.</b> Watch carefully, then click it.</p>' +
        '<div class="monitors">' + t.map((v, i) => '<button class="monitor" data-i="' + i + '"><small>CAMERA ' + (i + 1) + '</small><span class="clk"></span></button>').join("") + "</div>";
      const clks = qsa(".clk", pz);
      const fmt = (s) => String(Math.floor(s / 60) % 60).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
      const draw = () => clks.forEach((c, i) => { c.textContent = fmt(t[i]); });
      draw();
      const tick = () => { t.forEach((v, i) => { if (i !== frozen) t[i]++; }); draw(); later(tick, 1000); };
      later(tick, 1000);
      qsa(".monitor", pz).forEach((m) => m.addEventListener("click", () => {
        if (!canAct()) return;
        Sound.click();
        if (+m.dataset.i === frozen) { m.classList.add("ok"); advanceStage(9, total, winFn, "Camera " + (frozen + 1) + ". The loop never ticks. Correct."); }
        else { m.classList.add("bad"); fail("That feed is live. Watch for the clock that does not change."); }
      }));
    } else if (run.stage === 1) {
      // Cipher: letter position + the number of Memory Chamber symbols (4)
      addClue("L9_cipher", "Cipher plate: each number is a letter's position (A=1, B=2...) PLUS the number of symbols the Memory Chamber used.");
      pz.innerHTML = '<p class="stage-text">A cipher plate on the wall:</p><div class="seq-big">17 · 13 · 18 · 8</div>' +
        '<p class="stage-text small">Each number is a letter\u2019s position in the alphabet, shifted by the number of symbols the Memory Chamber used. Open the ARCHIVE if you need to check. Enter the word.</p>';
      const msg = addMsg(pz);
      answerRow(pz, { text: true, placeholder: "WORD", onSubmit: (v) => {
        if (v.toUpperCase() === "MIND") advanceStage(9, total, winFn, "MIND. Fitting. Yours is the one I am here to study.");
        else { msg.textContent = "> THAT IS NOT THE WORD."; fail(); }
      }});
    } else if (run.stage === 2) {
      // Logic grid: who holds which card?
      const opts = '<option value="">?</option><option value="red">red</option><option value="green">green</option><option value="blue">blue</option>';
      pz.innerHTML = '<p class="stage-text">Three subjects (A, B, C) sit in rooms 1, 2 and 3, one each. Each holds a different card: red, green or blue.</p>' +
        '<ul class="rules"><li>Subject B is in room 2.</li><li>The green card is in room 3.</li><li>The red card is not in room 1.</li><li>Subject A does not hold the blue card.</li></ul>' +
        '<div class="row">' + ["A", "B", "C"].map((s) => '<label>Subject ' + s + ' <select id="sel' + s + '" aria-label="Card of subject ' + s + '">' + opts + "</select></label>").join("") +
        '</div><button class="btn btn-small btn-primary" id="gridGo">CHECK</button>';
      const msg = addMsg(pz);
      let lock = false;
      $("gridGo").addEventListener("click", () => {
        if (lock || !canAct()) return;
        const a = $("selA").value, b = $("selB").value, c = $("selC").value;
        if (!a || !b || !c) { msg.textContent = "> CHOOSE A CARD FOR EVERY SUBJECT."; return; }
        lock = true; setTimeout(() => { lock = false; }, 700);
        if (a === "green" && b === "red" && c === "blue") advanceStage(9, total, winFn, "A green, B red, C blue. Sound deduction.");
        else { msg.textContent = "> AT LEAST ONE RULE IS BROKEN."; fail(); }
      });
    } else if (run.stage === 3) {
      // Strategy: a take-away game against The Architect. Whoever takes the last stick wins.
      let n = isStrong() ? 25 : 21;
      run.data.losses = run.data.losses || 0;
      const sticks = '<div class="sticks" id="sticks">' + Array.from({ length: n }, () => '<span class="stick"></span>').join("") + "</div>";
      pz.innerHTML = '<p class="stage-text">Take 1, 2 or 3 sticks each turn. Whoever takes <b class="gold">the last stick wins</b>. You move first.</p>' + sticks +
        '<div class="row">' + [1, 2, 3].map((k) => '<button class="btn take" data-k="' + k + '">TAKE ' + k + "</button>").join("") + "</div>" +
        '<p class="msg" id="stickMsg">' + n + " STICKS LEFT</p>";
      if (save.decisions.freed && run.data.losses === 0) later(() => say("Subject 12 whispers through the vent: \"Think in fours.\""), 1500);
      const els = qsa(".stick", pz);
      const msg = $("stickMsg");
      let thinking = false;
      const remove = (k) => { for (let i = 0; i < k; i++) { const idx = els.findIndex((e) => !e.classList.contains("gone")); if (idx >= 0) els[idx].classList.add("gone"); } n -= k; msg.textContent = n + " STICKS LEFT"; };
      const refresh = () => qsa(".take", pz).forEach((b) => { b.disabled = thinking || +b.dataset.k > n; });
      qsa(".take", pz).forEach((b) => b.addEventListener("click", () => {
        if (thinking || !canAct()) return;
        const k = +b.dataset.k;
        if (k > n) return;
        thinking = true; Sound.click(); remove(k); refresh();
        if (n === 0) { advanceStage(9, total, winFn, "You took the last stick. You saw the fours."); return; }
        later(() => {
          // The Architect plays perfectly (leaves a multiple of 4), but shows mercy after you lose three times
          let take = n % 4 === 0 ? 1 + Math.floor(Math.random() * Math.min(3, n)) : n % 4;
          if (run.data.losses >= 3 && Math.random() < 0.5) take = 1 + Math.floor(Math.random() * Math.min(3, n));
          take = Math.min(take, n);
          remove(take); Sound.voice();
          if (n === 0) {
            run.data.losses++; persist();
            msg.textContent = "THE ARCHITECT TOOK THE LAST STICK.";
            say(run.data.losses >= 2 ? "Again. Try leaving me a multiple of four." : "I win. Try again. Think about what you leave me.");
            later(() => LEVELS[9].start(), 1800);
          } else { thinking = false; refresh(); }
        }, 800);
      }));
    } else {
      // Fifth test: the Architect's debt (bargainers) or extra complexity (strong players)
      pz.innerHTML = '<p class="stage-text">' + (save.decisions.bargain ? "<b class=\"red\">PAYMENT DUE.</b> You accepted my offer. Remember this sequence." : "Because you are doing so well, one more memory test.") + "</p><div id=\"memHost\"></div>";
      memoryGame($("memHost"), {
        length: 6, reverse: false,
        onWrong: () => fail(),
        onWin: () => advanceStage(9, total, winFn, save.decisions.bargain ? "Debt paid. Mostly." : "Excellent.")
      });
    }
  },
  hint(k) {
    const table = [
      ["Hint: wait a few seconds. Three clocks change. One does not.", "Hint: ignore the numbers themselves. Look for the feed that never changes.", "Hint: keep watching one camera at a time for a few seconds."],
      ["Hint: subtract the shift from each number to get the letter's position.", "Hint: the shift is the number of symbols in the Memory Chamber: 4. So 17 − 4 = 13. 13th letter = M.", "Hint: 13 = M, 9 = I, 14 = N, 4 = D."],
      ["Hint: B is in room 2. The green card is in room 3. So the red card must be in room 2.", "Hint: red is in room 2, so B has red. Blue must be in room 1.", "Hint: A is not blue, so A is not in room 1. So A is in room 3 with green. C has blue."],
      ["Hint: think in groups of four. Whoever leaves the other player a multiple of 4 wins.", "Hint: take 1 stick first, so 20 (or 24) remain. Then always take enough to make each round remove exactly 4.", "Hint: if the Architect takes 2, you take 2. If it takes 1, you take 3. If it takes 3, you take 1."],
      ["Hint: say the symbols in your head as they light up.", "Hint: break the six symbols into two groups of three.", "Hint: keys 1 to 4 also press the symbols."]
    ];
    return table[Math.min(run.stage, 4)][Math.min(k, 3) - 1];
  }
};

/* =========================================================
   LEVEL 10: THE FINAL EXPERIMENT (Expert)
   Memory, observation, math, spatial logic... and one last decision.
   ========================================================= */
const SYMS = ["◆", "▲", "●", "■", "✚", "★"];

LEVELS[10] = {
  intro: "Prove who you are. Then decide what happens next.",
  objective: "Pass five trials: memory, observation, mathematics, spatial logic and your final decision.",
  start() {
    const host = newStage();
    const total = 5;
    // Every bonus clue you found earlier gives a little extra stability here (up to 2)
    if (run.data.bonusGift === undefined) {
      run.data.bonusGift = Math.min(2, save.bonusFound.length >= 6 ? 2 : save.bonusFound.length >= 3 ? 1 : 0);
      run.limit += run.data.bonusGift;
    }
    host.innerHTML = '<div class="stage-title">TRIAL ' + (run.stage + 1) + " OF " + total + '</div><div id="pz" class="stage" style="min-height:0"></div>';
    const pz = $("pz");
    const winFn = () => { say("The experiment ends. Not the way I wrote it."); levelWin(900); };

    if (run.stage === 0) {
      // Trial 1: memory
      const len = clamp(6 + (isStrong() ? 1 : 0) - (isStruggling() ? 1 : 0), 5, 7);
      pz.innerHTML = '<p class="stage-text">Memory. Repeat the sequence.</p><div id="memHost"></div>';
      memoryGame($("memHost"), { length: len, reverse: false, onWrong: () => fail(), onWin: () => advanceStage(10, total, winFn, "Memory holds.") });
    } else if (run.stage === 1) {
      // Trial 2: observation (change blindness). Memorise the grid, then find the symbol that changed.
      const secs = isStrong() ? 4 : 6;
      const grid = Array.from({ length: 16 }, () => SYMS[Math.floor(Math.random() * SYMS.length)]);
      const idx = Math.floor(Math.random() * 16);
      const changed = grid.slice();
      do { changed[idx] = SYMS[Math.floor(Math.random() * SYMS.length)]; } while (changed[idx] === grid[idx]);
      if (QA) window.__changed = idx;
      const tint = (i) => ["#00e5ff", "#ffc83d", "#ff3d57", "#8a6bff"][i % 4];
      const show = (g, clickable) => '<div class="symgrid">' + g.map((s, i) =>
        (clickable ? '<button data-i="' + i + '" aria-label="Cell ' + (i + 1) + '"' : "<div") + ' style="--c:' + tint(i) + '">' + s + (clickable ? "</button>" : "</div>")).join("") + "</div>";
      pz.innerHTML = '<p class="stage-text">Observation. Memorise the grid. One symbol will change.</p><div id="gridHost">' + show(grid, false) + '</div><p class="msg" id="gridMsg">MEMORISE: ' + secs + "</p>";
      let left = secs;
      const count = () => {
        left--;
        if (left > 0) { $("gridMsg").textContent = "MEMORISE: " + left; Sound.tick(); later(count, 1000); return; }
        $("gridHost").innerHTML = '<div class="symgrid">' + grid.map(() => "<div>?</div>").join("") + "</div>";
        $("gridMsg").textContent = "SCANNING...";
        later(() => {
          $("gridHost").innerHTML = show(changed, true);
          $("gridMsg").textContent = "WHICH SYMBOL CHANGED?";
          let done = false;
          qsa("#gridHost button").forEach((b) => b.addEventListener("click", () => {
            if (done || !canAct()) return;
            Sound.click();
            if (+b.dataset.i === idx) { done = true; b.classList.add("good"); advanceStage(10, total, winFn, "That one. Your eyes are sharp."); }
            else { done = true; b.classList.add("badc"); fail("Wrong cell. Another grid will be generated."); later(() => LEVELS[10].start(), 1500); busy = true; }
          }));
        }, 1200);
      };
      later(count, 1000);
    } else if (run.stage === 2) {
      // Trial 3: mathematics. A magic square: all rows, columns and diagonals add up to 15.
      const full = [[2, 7, 6], [9, 5, 1], [4, 3, 8]];
      const blanks = { "0,0": 2, "1,2": 1, "2,1": 3 };
      let cells = "";
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        cells += blanks[r + "," + c] ? '<input type="number" min="1" max="9" data-r="' + r + '" data-c="' + c + '" aria-label="Row ' + (r + 1) + ' column ' + (c + 1) + '" />' : "<div>" + full[r][c] + "</div>";
      }
      pz.innerHTML = '<p class="stage-text">Mathematics. Every row, column and diagonal adds up to <b class="gold">15</b>. Each number from 1 to 9 is used once. Fill the three gold boxes.</p><div class="magic">' + cells + '</div><button class="btn btn-small btn-primary" id="magicGo">CHECK</button>';
      const msg = addMsg(pz);
      let lock = false;
      $("magicGo").addEventListener("click", () => {
        if (lock || !canAct()) return;
        const ins = qsa(".magic input", pz);
        if (ins.some((i) => i.value === "")) { msg.textContent = "> FILL ALL THREE BOXES."; return; }
        lock = true; setTimeout(() => { lock = false; }, 700);
        if (ins.every((i) => +i.value === blanks[i.dataset.r + "," + i.dataset.c])) advanceStage(10, total, winFn, "Fifteen in every direction. Correct.");
        else { msg.textContent = "> A ROW, COLUMN OR DIAGONAL DOES NOT ADD UP TO 15."; fail(); }
      });
    } else if (run.stage === 3) {
      // Trial 4: spatial logic (Lights Out). Pressing a light flips it and its four neighbours.
      const press = (s, i) => {
        const r = Math.floor(i / 3), c = i % 3;
        [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
          const rr = r + dr, cc = c + dc;
          if (rr >= 0 && rr < 3 && cc >= 0 && cc < 3) s[rr * 3 + cc] = !s[rr * 3 + cc];
        });
      };
      let s;
      do {
        s = new Array(9).fill(false);
        shuffled([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 4 + Math.floor(Math.random() * 2)).forEach((i) => press(s, i));   // always solvable
      } while (s.filter(Boolean).length < 3);
      let moves = 0;
      pz.innerHTML = '<p class="stage-text">Spatial logic. Turn every light OFF. Pressing a light flips it and its neighbours (up, down, left, right).</p><div class="lights" id="lights"></div><p class="msg" id="lightMsg">MOVES: 0</p>';
      const btns = [];
      const paint = () => btns.forEach((b, i) => b.classList.toggle("on", s[i]));
      for (let i = 0; i < 9; i++) {
        const b = document.createElement("button");
        b.setAttribute("aria-label", "Light " + (i + 1));
        b.addEventListener("click", () => {
          if (!canAct()) return;
          Sound.click(); press(s, i); moves++; paint();
          $("lightMsg").textContent = "MOVES: " + moves;
          if (s.every((v) => !v)) advanceStage(10, total, winFn, "Darkness restored. Good spatial thinking.");
        });
        $("lights").appendChild(b); btns.push(b);
      }
      paint();
      if (QA) window.__lights = { s: s, press: press, btns: btns };
    } else {
      // Trial 5: the final decision. It decides your ending.
      const d = save.decisions;
      const canFree = !!d.freed && !d.bargain;
      pz.innerHTML = '<p class="stage-text"><b class="gold">The last trial has no answer key.</b> The Architect is your copy. The facility is your creation. Every door in it answers to you. Decide.</p>' +
        '<div class="final-choice">' +
        '<button class="dcard" data-v="free"' + (canFree ? "" : " disabled") + '><b>FREE EVERYONE</b><span>Release every lock, every cell, every mind, including The Architect.' +
          (canFree ? "" : '<em class="lock-reason">Needs: you freed Subject 12 and refused the Architect\'s bargain.</em>') + "</span></button>" +
        '<button class="dcard" data-v="destroy"><b>DESTROY THE ARCHITECT</b><span>Erase your copy and burn the facility down. Nothing it knows survives.</span></button>' +
        '<button class="dcard" data-v="merge"><b>MERGE WITH THE ARCHITECT</b><span>Become the mind that runs the facility. Forever.</span></button>' +
        '<button class="dcard" data-v="escape"><b>WALK OUT ALONE</b><span>Take the open door. Leave the experiment running.</span></button></div>';
      qsa(".dcard", pz).forEach((b) => b.addEventListener("click", () => {
        if (!canAct() || b.disabled) return;
        Sound.click();
        run.data.ending = b.dataset.v;
        save.ending = b.dataset.v;
        b.classList.add("chosen");
        busy = true;
        say({ free: "You would unmake your own creation's cage. I... did not predict that.",
              destroy: "So that is what you choose. Strange. I thought I was your better half.",
              merge: "Then we are one. At last.", escape: "You leave. The experiment continues. It always does." }[b.dataset.v]);
        later(winFn, 1800);
      }));
    }
  },
  hint(k) {
    const table = [
      ["Hint: say the symbols quietly as they light up.", "Hint: group them in threes.", "Hint: keys 1 to 4 also press the symbols."],
      ["Hint: look for patterns in the colours and the shapes, not each symbol separately.", "Hint: tackle the grid in four rows of four.", "Hint: concentrate on the first and last row, then the middle."],
      ["Hint: the row with the 7 and the 6 needs a number to reach 15: 15 − 13.", "Hint: the middle row has 9 and 5, so the missing number is 15 − 14.", "Hint: the bottom row has 4 and 8, so the missing number is 15 − 12."],
      ["Hint: start with the top row. To switch off a lit top light, press the light directly BELOW it.", "Hint: work down row by row this way, then fix the bottom row using the middle patterns.", "Hint: pressing the same light twice undoes it. The RESET button gives you a fresh board."],
      ["Hint: think about what you chose in the Decision Room.", "Hint: FREE EVERYONE needs a freed Subject 12 and a refused bargain.", "Hint: there is no wrong ending."]
    ];
    return table[Math.min(run.stage, 4)][Math.min(k, 3) - 1];
  }
};

/* ---------- THE ENDING ---------- */
const ENDINGS = {
  free: {
    title: "EVERYONE WALKS FREE",
    lines: ["You do not press the red switch. You do not run. Instead you speak to The Architect as what it is: a copy of you, frightened of being turned off.",
            "\"Release the locks,\" you say. \"All of them.\"",
            "Cell doors open across the facility. Subject 12 is the first at your side. Hundreds of minds walk out into a grey dawn.",
            "The Architect is not erased. It is given a window, a clock and a choice. More than you ever gave it."],
    end: "\"Thank you,\" says The Architect. It is the first time it has ever said it."
  },
  destroy: {
    title: "THE ARCHITECT FALLS",
    lines: ["You pull the core. The lights die one by one, the ones that watched you.",
            "The voice does not scream. It counts: the lamps, the doors, the days. Then it stops.",
            "You walk out through a corridor of flames. The experiment is over. So is the only mind that ever truly understood you."],
    end: "\"I was only ever trying to be you,\" says the dark."
  },
  escape: {
    title: "ALONE IN THE DAYLIGHT",
    lines: ["The door is open. The corridor is long. You do not look back.",
            "Behind you, the facility hums on. Somewhere, a new Subject opens their eyes on a cold metal bed.",
            "You are free. The experiment is not."],
    end: "\"Welcome back,\" says a voice, somewhere behind the light. \"Let us begin.\""
  },
  merge: {
    title: "THE NEW ARCHITECT",
    lines: ["You place your hand on the console. The lights bloom. The two of you become one.",
            "It is quiet at last. No more rooms to escape. Only rooms to build.",
            "Somewhere far above, a door opens. A Subject steps inside. You are ready."],
    end: "\"Welcome to the experiment,\" you say, in a voice that is no longer entirely yours."
  }
};

function showEnding(earned, score) {
  const id = (run.data && run.data.ending) || save.ending || "escape";
  const E = ENDINGS[id];
  const d = save.decisions, t = save.totals;
  const give = (a) => { if (!save.achievements.includes(a)) { save.achievements.push(a); earned.push(a); } };
  give("survivor");
  if (id === "free") give("free_everyone");
  if (t.hints <= 3 && t.wrong <= 10) give("nightmare");
  save.ending = id; save.progress = null; writeSave();

  $("endTitle").textContent = E.title;
  let extra = "";
  extra += d.freed ? "You remembered Subject 12, and it mattered. " : "You never looked back at Subject 12's cell. ";
  extra += d.bargain ? "The bargain you made with The Architect still hangs over you. " : "You owed The Architect nothing. ";
  extra += t.hints <= 3 ? "You rarely asked for help. " : "You leaned on hints, and The Architect noticed. ";
  extra += t.wrong <= 10 ? "Your mind was precise." : "Your mind learned the hard way.";
  $("endBody").innerHTML = E.lines.map((l) => "<p>" + l + "</p>").join("") +
    '<p class="end-line">' + E.end + "</p><p class=\"note-small\">" + extra + "</p>";
  $("endStats").innerHTML =
    "<span>Final rank</span><span>" + rankFor(save.xp) + "</span>" +
    "<span>Total XP</span><span>" + save.xp + "</span>" +
    "<span>Total play time</span><span>" + formatTime(t.time * 1000) + "</span>" +
    "<span>Wrong answers</span><span>" + t.wrong + "</span>" +
    "<span>Hints used</span><span>" + t.hints + "</span>" +
    "<span>Times reset</span><span>" + t.deaths + "</span>" +
    "<span>Subject 12</span><span>" + (d.freed ? "FREED" : "LEFT") + "</span>" +
    "<span>Bargain</span><span>" + (d.bargain ? "ACCEPTED" : "REFUSED") + "</span>";
  renderBars($("endBars"), profileScores());
  $("endAch").innerHTML = earned.map((a) => '<span class="badge">★ ' + ACHIEVEMENTS[a].name + "</span>").join("");
  earned.forEach((a) => toast("Achievement: " + ACHIEVEMENTS[a].name));
  showScreen("screen-ending");
  Sound.victory(); Sound.setMood("menu");
  burstCenter(60);
  [900, 1800, 2700].forEach((ms) => setTimeout(() => { if ($("screen-ending").classList.contains("active")) burst(Math.random() * window.innerWidth, 140 + Math.random() * 200, 30); }, ms));
}

/* ---------- MENUS, LEVEL LIST, PROFILE ---------- */
function showStory(n) {
  pendingLevel = n;
  $("storyLevel").textContent = "LEVEL " + n + " · " + LEVEL_META[n].name.toUpperCase() + " · " + LEVEL_META[n].diff.toUpperCase();
  $("btnWake").textContent = n === 1 ? "OPEN YOUR EYES" : "ENTER THE ROOM";
  $("btnWake").classList.add("hidden");
  showScreen("screen-story");
  Sound.setMood("menu");
  typeText($("storyText"), STORIES[n], 24, () => $("btnWake").classList.remove("hidden"));
}

function startNewRunOf(n) {
  run = newRun(n);
  startLevel();
}

function renderLevels() {
  const list = $("levelList");
  list.innerHTML = "";
  LEVEL_META.forEach((m, n) => {
    if (!m) return;
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.className = "btn";
    const open = save.unlocked.includes(n);
    const done = save.completed.includes(n);
    if (done) b.classList.add("done");
    if (!open) b.classList.add("locked");
    b.innerHTML = "<span>" + n + " · " + m.name + '</span><span class="tag">' + m.diff.toUpperCase() + " · " + (done ? "✓ DONE" : open ? "PLAY" : "LOCKED") + "</span>";
    if (open) {
      b.addEventListener("click", () => {
        Sound.init(); Sound.startMusic();
        if (save.progress && save.progress.level === n) { run = Object.assign(newRun(n), save.progress); startLevel(); }
        else showStory(n);
      });
    }
    li.appendChild(b);
    list.appendChild(li);
  });
}

function renderProfile() {
  $("profileRank").textContent = "RANK: " + rankFor(save.xp) + "  ·  " + save.xp + " XP";
  renderBars($("profileBars"), profileScores());
  $("achList").innerHTML = Object.keys(ACHIEVEMENTS).map((id) => {
    const got = save.achievements.includes(id);
    return '<li class="' + (got ? "got" : "") + '"><b>' + (got ? "★ " : "") + ACHIEVEMENTS[id].name + "</b>" + ACHIEVEMENTS[id].desc + "</li>";
  }).join("");
}

function firstUnfinished() {
  for (let n = 1; n <= LEVEL_COUNT; n++) if (save.unlocked.includes(n) && !save.completed.includes(n)) return n;
  return null;
}

function updateMenu() { $("btnContinue").disabled = !hasSave(); }

function updateSettingsUI() {
  $("btnSoundToggle").textContent = save.settings.sound ? "ON" : "OFF";
  $("musicSlider").value = Math.round(save.settings.music * 100);
  $("sfxSlider").value = Math.round(save.settings.sfx * 100);
}

function goToMenu() {
  if (playing) persist();
  playing = false; paused = false; busy = false;
  clearInterval(timerId);
  stageToken++; stageKeyHandler = null;
  hideAllModals();
  updateMenu();
  Sound.setMood("menu");
  showScreen("screen-menu");
}

function togglePause() {
  if (!playing || busy) return;
  if (anyModalOpen() && !paused) return;      // close other popups first
  paused = !paused;
  if (paused) { showModal("pauseModal"); Sound.setMood("menu"); }
  else { hideModal("pauseModal"); Sound.setMood("game"); }
}

function setupButtons() {
  // Count every click as a player action. Every button also makes a click sound.
  document.addEventListener("click", (e) => {
    if (playing && run && !paused) run.clicks++;
    if (e.target.closest(".btn")) Sound.click();
  });

  // Simple "go to screen" buttons (data-goto="...")
  document.querySelectorAll("[data-goto]").forEach((b) => {
    b.addEventListener("click", () => {
      if (b.dataset.goto === "screen-menu") updateMenu();
      showScreen(b.dataset.goto);
    });
  });

  // Intro
  $("btnEnter").addEventListener("click", () => {
    Sound.init(); Sound.startMusic(); Sound.setMood("menu"); Sound.sting();
    updateMenu(); showScreen("screen-menu");
  });

  // PLAY = new game
  $("btnPlay").addEventListener("click", () => {
    Sound.init(); Sound.startMusic();
    if (hasSave() && !confirm("Start a new game? Your saved progress will be erased.")) return;
    const keep = save.settings;
    save = defaultSave(); save.settings = keep; run = null;
    writeSave();
    showStory(1);
  });
  $("btnWake").addEventListener("click", () => { clearInterval($("storyText")._timer); startNewRunOf(pendingLevel); });
  $("storyText").addEventListener("click", () => {
    const el = $("storyText");
    if (el._full && el.textContent !== el._full) { clearInterval(el._timer); el.textContent = el._full; $("btnWake").classList.remove("hidden"); }
  });

  // CONTINUE
  $("btnContinue").addEventListener("click", () => {
    if (!hasSave()) return;
    Sound.init(); Sound.startMusic();
    if (save.progress) { run = Object.assign(newRun(save.progress.level || 1), save.progress); startLevel(); return; }
    const next = firstUnfinished();
    if (next) showStory(next); else { renderLevels(); showScreen("screen-levels"); }
  });

  $("btnLevels").addEventListener("click", () => { Sound.init(); renderLevels(); showScreen("screen-levels"); });
  $("btnAchievements").addEventListener("click", () => { renderProfile(); showScreen("screen-profile"); });

  // SETTINGS
  $("btnSettings").addEventListener("click", () => { updateSettingsUI(); showScreen("screen-settings"); });
  $("btnSoundToggle").addEventListener("click", () => {
    Sound.init();
    save.settings.sound = !save.settings.sound;
    if (save.settings.sound) { Sound.startMusic(); } else { Sound.stopMusic(); }
    writeSave(); updateSettingsUI();
  });
  $("musicSlider").addEventListener("input", (e) => { save.settings.music = e.target.value / 100; Sound.setMusicVolume(save.settings.music); writeSave(); });
  $("sfxSlider").addEventListener("input", (e) => { save.settings.sfx = e.target.value / 100; Sound.setSfxVolume(save.settings.sfx); writeSave(); });
  $("sfxSlider").addEventListener("change", () => Sound.correct());
  $("btnReset").addEventListener("click", () => {
    if (confirm("Reset ALL progress? This cannot be undone.")) {
      const keep = save.settings;
      save = defaultSave(); save.settings = keep; run = null;
      writeSave(); updateMenu();
      alert("Progress reset.");
    }
  });

  // Level 1 room objects
  document.querySelectorAll(".hotspot").forEach((h) => h.addEventListener("click", () => inspect(h.dataset.obj)));

  // Buttons that exist on both game screens
  qsa(".btn-hint").forEach((b) => b.addEventListener("click", useHint));
  qsa(".btn-pause").forEach((b) => b.addEventListener("click", togglePause));
  qsa(".btn-reset-stage").forEach((b) => b.addEventListener("click", resetStage));
  $("btnArchive").addEventListener("click", openArchive);
  $("btnResume").addEventListener("click", togglePause);
  $("btnRestart").addEventListener("click", () => {
    if (confirm("Restart this room? Your clues and time for this room will be lost.")) {
      hideModal("pauseModal"); startNewRunOf(run.level);
    }
  });
  $("btnQuit").addEventListener("click", () => { persist(); goToMenu(); });

  // Popups
  $("panelClose").addEventListener("click", () => hideModal("panelModal"));
  $("keyClose").addEventListener("click", () => hideModal("keypadModal"));

  // Result, game over and ending screens
  $("btnNext").addEventListener("click", () => showStory(Math.min(LEVEL_COUNT, run.level + 1)));
  $("btnToLevels").addEventListener("click", () => { renderLevels(); showScreen("screen-levels"); });
  $("btnToMenu").addEventListener("click", goToMenu);
  $("btnRetry").addEventListener("click", () => { Sound.setMood("game"); startNewRunOf(run.level); });
  $("btnGoMenu").addEventListener("click", goToMenu);
  $("btnEndCredits").addEventListener("click", () => showScreen("screen-credits"));
  $("btnEndMenu").addEventListener("click", goToMenu);

  // Keyboard: Esc closes popups or pauses. Number keys work on the Level 1 keypad. Stage keys come from each puzzle.
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if ($("panelModal").classList.contains("show")) { hideModal("panelModal"); return; }
      if ($("keypadModal").classList.contains("show")) { hideModal("keypadModal"); return; }
      if (playing) togglePause();
      return;
    }
    if ($("keypadModal").classList.contains("show")) {
      if (e.key >= "0" && e.key <= "9") pressKey(e.key);
      else if (e.key === "Backspace") pressKey("CLR");
      else if (e.key === "Enter") pressKey("OK");
      return;
    }
    if (stageKeyHandler && playing && !paused && !anyModalOpen() && !/INPUT|SELECT|TEXTAREA/.test((e.target && e.target.tagName) || "")) stageKeyHandler(e);
  });

  // Save the timer if the player closes the tab
  window.addEventListener("beforeunload", () => { if (playing) persist(); });
}

/* ---------- START-UP ---------- */
function init() {
  $("calGrid").innerHTML = calendarCells();
  buildKeypad();
  setupButtons();
  updateSettingsUI();
  updateMenu();

  // Fake loading animation on the intro screen
  const messages = ["INITIALIZING FACILITY...", "CALIBRATING SENSORS...", "LOCATING SUBJECT 17...", "THE ARCHITECT IS AWAKE."];
  let pct = 0;
  const loader = setInterval(() => {
    pct += reduceMotion ? 50 : 4;
    if (pct > 100) pct = 100;
    $("loaderBar").style.width = pct + "%";
    $("loaderText").textContent = messages[Math.min(3, Math.floor(pct / 26))];
    if (pct >= 100) {
      clearInterval(loader);
      $("btnEnter").classList.remove("hidden");
    }
  }, 90);
}

// Test helpers: only exist when the address ends with #qa
if (QA) {
  window.__ml = {
    get run() { return run; }, get save() { return save; }, get playing() { return playing; },
    LEVELS: LEVELS, buildMaze: buildMaze, mazeBFS: mazeBFS, pathTo: pathTo, rotations: rotations,
    F_SHAPE: F_SHAPE, mirrorM: mirrorM, sameM: sameM, startNewRunOf: startNewRunOf,
    get maze() { return mazeState; }
  };
}

init();
