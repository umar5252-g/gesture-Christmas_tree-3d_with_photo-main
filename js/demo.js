/**
 * Demo mode (?demo=1).
 *
 * Used for recording GIF or video demos and for displaying the tree on a large screen.
 * It hides the UI and cycles through the modes automatically.
 */
import { STATE } from "./config.js";

// Time to remain in each mode, in seconds.
const SEQUENCE = [
  { mode: "TREE", hold: 6 },
  { mode: "SCATTER", hold: 5 },
  { mode: "FOCUS", hold: 4 },
];

let active = false;
let step = 0;
let elapsed = 0;

export function isDemoMode() {
  return active;
}

export function initDemo(pickFocusTarget) {
  active = new URLSearchParams(location.search).get("demo") === "1";
  if (!active) return false;

  document.body.classList.add("ui-hidden-all");
  STATE.mode = SEQUENCE[0].mode;
  onEnter(SEQUENCE[0].mode, pickFocusTarget);

  console.info(
    "[tree] Demo mode: cycling modes automatically with the UI hidden. Remove ?demo=1 to return to normal.",
  );
  return true;
}

export function updateDemo(dt, pickFocusTarget) {
  if (!active) return;

  elapsed += dt;
  if (elapsed < SEQUENCE[step].hold) return;

  elapsed = 0;
  step = (step + 1) % SEQUENCE.length;
  STATE.mode = SEQUENCE[step].mode;
  onEnter(STATE.mode, pickFocusTarget);
}

function onEnter(mode, pickFocusTarget) {
  STATE.focusTarget = mode === "FOCUS" ? pickFocusTarget() : null;
}
