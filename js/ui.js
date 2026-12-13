/**
 * Interface: loading overlay, upload buttons, onboarding, image saving,
 * keyboard shortcuts, and status display.
 */
import { STATE } from "./config.js";
import { handleImageUpload } from "./photos.js";
import { saveImage } from "./capture.js";
import { isDemoMode } from "./demo.js";

const SEEN_KEY = "grand-luxury-tree:onboarded";

let statusEl = null;
let debugEl = null;
let onboardingEl = null;

export function initUI() {
  statusEl = document.getElementById("status-info");
  debugEl = document.getElementById("debug-info");
  onboardingEl = document.getElementById("onboarding");

  document
    .getElementById("file-input")
    .addEventListener("change", handleImageUpload);
  document
    .getElementById("folder-input")
    .addEventListener("change", handleImageUpload);
  document.getElementById("save-btn").addEventListener("click", onSave);
  document
    .getElementById("help-btn")
    .addEventListener("click", () => toggleOnboarding(true));
  document
    .getElementById("onboarding-close")
    .addEventListener("click", () => toggleOnboarding(false));

  window.addEventListener("keydown", onKeyDown);

  if (!isDemoMode() && !hasSeenOnboarding()) toggleOnboarding(true);
}

/* ---------- Onboarding ---------- */

function hasSeenOnboarding() {
  // Private mode can throw when accessing localStorage; treat it as unseen.
  try {
    return localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function toggleOnboarding(show) {
  if (!onboardingEl) return;
  onboardingEl.hidden = !show;

  if (show) return;
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // If it cannot be stored, simply show onboarding again next time.
  }
}

/* ---------- Save image ---------- */

async function onSave(e) {
  const btn = e.currentTarget;
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Saving…";

  try {
    const ok = await saveImage();
    btn.textContent = ok ? "Saved" : "Failed";
  } catch (err) {
    console.error("[tree] Failed to save image", err);
    btn.textContent = "Failed";
  }

  setTimeout(() => {
    btn.textContent = label;
    btn.disabled = false;
  }, 1600);
}

/* ---------- Keyboard shortcuts ---------- */

function onKeyDown(e) {
  // Ignore shortcuts while typing in an input.
  if (e.target instanceof HTMLInputElement) return;
  // Preserve browser shortcuts such as save, hide-window, and bookmark.
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  // Demo mode owns mode switching.
  if (isDemoMode()) return;

  if (e.key === "Escape") {
    toggleOnboarding(false);
    return;
  }

  switch (e.key.toLowerCase()) {
    case "h":
      // Hide all UI for clean screenshots and recordings.
      document.body.classList.toggle("ui-hidden-all");
      break;
    case "d":
      // Debug values stay hidden unless D is pressed.
      document.body.classList.toggle("debug-visible");
      break;
    case "t":
      STATE.mode = "TREE";
      STATE.focusTarget = null;
      break;
    case "s":
      STATE.mode = "SCATTER";
      STATE.focusTarget = null;
      break;
  }
}

/* ---------- Status display ---------- */

/** A concise status message for the user. */
export function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

/** Raw gesture values, visible only after pressing D. */
export function setDebug(text) {
  if (debugEl) debugEl.textContent = text;
}

export function hideLoader() {
  const loader = document.getElementById("loader");
  if (!loader) return;
  loader.style.opacity = "0";
  setTimeout(() => loader.remove(), 800);
}
