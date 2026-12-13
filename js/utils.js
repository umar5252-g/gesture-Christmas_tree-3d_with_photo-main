import * as THREE from "three";

/**
 * Frame-rate-independent damping coefficient.
 *
 * Originally, `lerp(a, b, k * dt)` written everywhere would be obviously faster/slower on high-refresh screens,
 * only with 1 - e^(-k·dt) can the feel be consistent between 60Hz and 144Hz.
 */
export function damp(k, dt) {
  return 1 - Math.exp(-k * dt);
}

/** Generate a red-and-white candy-cane striped texture. */
export function createCaneTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "#880000";
  ctx.beginPath();
  for (let i = -128; i < 256; i += 32) {
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 32, 128);
    ctx.lineTo(i + 16, 128);
    ctx.lineTo(i - 16, 0);
  }
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  return texture;
}

/** Generate a soft circle for snowflakes. */
export function createSnowflakeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");

  const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.5, "rgba(255,255,255,0.6)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 32);

  return new THREE.CanvasTexture(canvas);
}

/**
 * Generate a placeholder photo texture.
 *
 * Used when local photos and remote sample images are unavailable,
 * ensuring that there is always something hanging on this tree - so the project can be fully seen even offline after cloning.
 */
export function createPlaceholderTexture(index) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  const hue = (index * 47) % 360;
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, `hsl(${hue}, 45%, 24%)`);
  gradient.addColorStop(1, `hsl(${(hue + 40) % 360}, 50%, 12%)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  // A simple six-point snowflake
  ctx.strokeStyle = "rgba(255, 228, 160, 0.75)";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.translate(size / 2, size / 2);
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -70);
    ctx.moveTo(0, -45);
    ctx.lineTo(-20, -62);
    ctx.moveTo(0, -45);
    ctx.lineTo(20, -62);
    ctx.stroke();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  ctx.fillStyle = "rgba(255, 228, 160, 0.85)";
  ctx.font = "500 20px ui-monospace, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.fillText("YOUR PHOTO HERE", size / 2, size - 28);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
