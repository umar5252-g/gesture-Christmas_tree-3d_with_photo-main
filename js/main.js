/**
 * Application entry point: initialize the scene, start rendering, then load gestures.
 */
import { CONFIG, STATE, applyQuality } from "./config.js";
import { initScene, composer, controls, mainGroup, clock } from "./scene.js";
import { createTree, createDust, updateStar } from "./tree.js";
import { createSnow, updateSnow } from "./snow.js";
import { initPhotos, loadInitialPhotos } from "./photos.js";
import { updateParticles } from "./particle.js";
import { initGestures } from "./gestures.js";
import { initUI, hideLoader, setStatus } from "./ui.js";
import { initDemo, isDemoMode, updateDemo } from "./demo.js";
import { particleSystem } from "./particle.js";

function boot() {
  const tier = applyQuality();
  console.info(
    `[tree] Quality tier: ${tier} (ornaments ${CONFIG.particles.count} / gold dust ${CONFIG.particles.dustCount} / snow ${CONFIG.particles.snowCount})` +
      " · Force one with ?quality=high|medium|low",
  );

  // Resolve demo mode before initializing UI so onboarding does not cover the demo.
  initDemo(pickRandomPhoto);

  initScene();
  createTree();
  createDust();
  createSnow();
  initPhotos();
  initUI();

  // Start rendering immediately; waiting for MediaPipe could leave the page blank.
  animate();
  hideLoader();

  loadInitialPhotos();

  if (isDemoMode()) return;

  setStatus("Loading gesture model…");
  initGestures().then((ok) => {
    if (ok) return;
    console.info(
      "[tree] Gestures unavailable; drag to rotate, scroll to zoom, or use T / S",
    );
  });
}

/** Select a random photo as the FOCUS target. */
function pickRandomPhoto() {
  const photos = particleSystem.filter((p) => p.type === "PHOTO");
  return photos.length
    ? photos[Math.floor(Math.random() * photos.length)].mesh
    : null;
}

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.1); // Prevent large jumps after returning to a background tab.

  updateDemo(dt, pickRandomPhoto);
  updateRotation(dt);

  // Refresh matrices before particles use world-to-local transformations.
  mainGroup.updateMatrixWorld(true);

  updateParticles(dt, STATE.mode, STATE.focusTarget);
  updateSnow(dt);
  updateStar();

  controls.update();
  composer.render();
}

/** Rotate the view with gestures in SCATTER mode, otherwise rotate slowly. */
function updateRotation(dt) {
  if (STATE.mode === "SCATTER" && STATE.hand.detected) {
    const targetY = STATE.hand.x * Math.PI * 0.9;
    const targetX = STATE.hand.y * Math.PI * 0.25;
    STATE.rotation.y += (targetY - STATE.rotation.y) * 3.0 * dt;
    STATE.rotation.x += (targetX - STATE.rotation.x) * 3.0 * dt;
  } else if (!STATE.userControllingCamera) {
    const spin = STATE.mode === "TREE" ? 0.3 : 0.1;
    STATE.rotation.y += spin * dt;
    if (STATE.mode === "TREE") {
      STATE.rotation.x += (0 - STATE.rotation.x) * 2.0 * dt;
    }
  }

  mainGroup.rotation.y = STATE.rotation.y;
  mainGroup.rotation.x = STATE.rotation.x;
}

boot();
