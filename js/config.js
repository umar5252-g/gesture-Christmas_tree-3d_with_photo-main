/**
 * Global configuration and runtime state.
 * Most visual settings can be changed in this file.
 */

export const CONFIG = {
  colors: {
    bg: 0x050d1a, // Deep midnight blue
    fog: 0x050d1a,
    champagneGold: 0xffd966,
    deepGreen: 0x03180a,
    accentRed: 0x990000,
  },

  /** Particle counts are selected according to device capability. */
  quality: {
    high: { count: 1500, dustCount: 2000, snowCount: 1000, pixelRatio: 2 },
    medium: { count: 1000, dustCount: 1200, snowCount: 600, pixelRatio: 1.5 },
    low: { count: 700, dustCount: 700, snowCount: 400, pixelRatio: 1 },
  },

  particles: {
    // Filled by applyQuality() at startup.
    treeHeight: 24,
    treeRadius: 8,
  },

  render: {
    // Filled by applyQuality() at startup.
  },

  camera: {
    z: 50,
    minDistance: 15,
    maxDistance: 120,
  },

  photos: {
    maxCount: 120, // Prevent excessive GPU memory use
    loops: 3, // Number of loops around the tree
    placeholderCount: 5, // Generated placeholders when no photo loads
  },

  preload: {
    /**
     * Add photos to ./images/ and list them in images/manifest.json.
     * The manifest is optional and missing it silently falls back to sample images.
     */
    manifest: "./images/manifest.json",

    // Sample images used when no local photo is available.
    fallbackImages: [
      "https://images.unsplash.com/photo-1543589077-47d81606c1bf?q=80&w=600",
      "https://images.unsplash.com/photo-1576919228236-a097c32a5cd4?q=80&w=600",
      "https://images.unsplash.com/photo-1512389142860-9c449e58a543?q=80&w=600",
    ],
  },

  gestures: {
    fistExtensionRatio: 1.5, // Below this value: closed fist
    openExtensionRatio: 1.7, // Above this value: open palm
    pinchRatio: 0.35, // Below this value: pinch
    minHandSize: 0.02, // Ignore hands that are too small or unstable
  },
};

/** Runtime state shared between modules. */
export const STATE = {
  mode: "TREE", // TREE | SCATTER | FOCUS
  focusTarget: null,
  hand: { detected: false, x: 0, y: 0 },
  rotation: { x: 0, y: 0 },
  userControllingCamera: false, // Pause auto-rotation while the camera is dragged
};

/** Select a quality tier and copy it into CONFIG.particles and CONFIG.render. */
export function applyQuality() {
  const forced = new URLSearchParams(location.search).get("quality");
  // Use hasOwnProperty to prevent prototype names such as "toString" from being accepted.
  const valid =
    forced !== null &&
    Object.prototype.hasOwnProperty.call(CONFIG.quality, forced);
  const tier = valid ? forced : detectTier();

  const { count, dustCount, snowCount, pixelRatio } = CONFIG.quality[tier];
  Object.assign(CONFIG.particles, { count, dustCount, snowCount });
  Object.assign(CONFIG.render, { pixelRatio });
  CONFIG.activeQuality = tier;

  return tier;
}

function detectTier() {
  // Coarse pointers generally represent phones or tablets.
  const isTouch = window.matchMedia?.("(pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency || 4;
  const narrow = Math.min(window.innerWidth, window.innerHeight) < 500;

  if (isTouch && (narrow || cores <= 4)) return "low";
  if (isTouch || cores <= 4) return "medium";
  return "high";
}
