/**
 * MediaPipe gesture recognition.
 *
 * This feature is progressive enhancement only. If the camera is unavailable,
 * permission is denied, or the CDN/model cannot load, the 3D scene still works.
 */
import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import { CONFIG, STATE } from "./config.js";
import { particleSystem } from "./particle.js";
import { setStatus, setDebug } from "./ui.js";

const WASM_PATH =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm";
const MODEL_PATH =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

const MODE_LABEL = {
  TREE: "Fist · Form tree",
  SCATTER: "Open palm · Nebula",
  FOCUS: "Pinch · View photo",
};

// Number of consecutive failed frames before informing the user.
const ERROR_LIMIT = 30;

let handLandmarker = null;
let video = null;
let lastVideoTime = -1;
let consecutiveErrors = 0;

/** @returns {Promise<boolean>} Whether gesture control was enabled successfully. */
export async function initGestures() {
  video = document.getElementById("webcam");

  try {
    const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
    handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: MODEL_PATH, delegate: "GPU" },
      runningMode: "VIDEO",
      numHands: 1,
    });
  } catch (err) {
    console.warn(
      "[tree] Failed to load the gesture model; mouse control is available",
      err,
    );
    disableWebcamUI("Gesture model unavailable · Mouse control is available");
    return false;
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    disableWebcamUI(
      "Camera unavailable in this browser · Mouse control is available",
    );
    return false;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        frameRate: { ideal: 30 },
      },
    });
    video.srcObject = stream;
    video.addEventListener("loadeddata", predictWebcam, { once: true });
    setStatus("Camera started. Try raising your hand");
    return true;
  } catch (err) {
    console.warn("[tree] Camera unavailable", err);
    disableWebcamUI("Camera unavailable · Mouse control is available");
    return false;
  }
}

function disableWebcamUI(message) {
  const wrapper = document.getElementById("webcam-wrapper");
  if (wrapper) wrapper.style.display = "none";
  setStatus(message);
}

function predictWebcam() {
  // Schedule the next frame before processing, so an unexpected detection error
  // cannot stop the gesture loop for the rest of the session.
  requestAnimationFrame(predictWebcam);

  if (!handLandmarker || video.currentTime === lastVideoTime) return;
  lastVideoTime = video.currentTime;

  try {
    processGestures(handLandmarker.detectForVideo(video, performance.now()));
  } catch (err) {
    // An occasional single-frame failure is harmless; repeated failures are not.
    if (++consecutiveErrors === ERROR_LIMIT) {
      console.warn(
        `[tree] Gesture recognition failed ${ERROR_LIMIT} times consecutively; falling back to mouse control`,
        err,
      );
      setStatus("Gesture recognition failed · Mouse control is available");
    }
    return;
  }

  consecutiveErrors = 0;
}

/**
 * Recognize gestures using relative proportions instead of absolute pixel distances,
 * keeping detection stable as a hand moves closer to or farther from the camera.
 */
function processGestures(result) {
  if (!result.landmarks?.length) {
    STATE.hand.detected = false;
    setStatus("No hand detected");
    setDebug("—");
    return;
  }

  const lm = result.landmarks[0];
  const wrist = lm[0];
  const middleMCP = lm[9]; // Middle-finger base

  // Use the wrist-to-middle-finger distance as the scale reference.
  const handSize = Math.hypot(middleMCP.x - wrist.x, middleMCP.y - wrist.y);
  if (handSize < CONFIG.gestures.minHandSize) {
    STATE.hand.detected = false;
    return;
  }

  STATE.hand.detected = true;

  // Mirror the horizontal coordinate to match the CSS-mirrored camera preview.
  STATE.hand.x = -(middleMCP.x - 0.5) * 2;
  STATE.hand.y = (middleMCP.y - 0.5) * 2;

  const tips = [lm[8], lm[12], lm[16], lm[20]];
  const avgTipDist =
    tips.reduce((sum, t) => sum + Math.hypot(t.x - wrist.x, t.y - wrist.y), 0) /
    tips.length;

  const extensionRatio = avgTipDist / handSize;
  const pinchRatio =
    Math.hypot(lm[4].x - lm[8].x, lm[4].y - lm[8].y) / handSize;

  setDebug(
    `size ${handSize.toFixed(3)} · ext ${extensionRatio.toFixed(2)} · pinch ${pinchRatio.toFixed(2)}`,
  );

  const g = CONFIG.gestures;

  // Check the fist first so a thumb close to the index finger is not misread as a pinch.
  if (extensionRatio < g.fistExtensionRatio) {
    STATE.mode = "TREE";
    STATE.focusTarget = null;
  } else if (pinchRatio < g.pinchRatio) {
    if (STATE.mode !== "FOCUS") {
      STATE.mode = "FOCUS";
      const photos = particleSystem.filter((p) => p.type === "PHOTO");
      STATE.focusTarget = photos.length
        ? photos[Math.floor(Math.random() * photos.length)].mesh
        : null;
    }
  } else if (extensionRatio > g.openExtensionRatio) {
    STATE.mode = "SCATTER";
    STATE.focusTarget = null;
  }

  setStatus(MODE_LABEL[STATE.mode] ?? STATE.mode);
}
