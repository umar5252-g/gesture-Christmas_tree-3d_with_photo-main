/**
 * Export the current canvas as a shareable image.
 *
 * After users hang their photos on the tree, the most natural next step is to share a screenshot.
 * Instead of letting them use the system screenshot and capture a bunch of buttons,
 * it's better to provide a clean, titled image ready for sharing.
 */
import { composer, renderer } from "./scene.js";

const TITLE = "Merry Christmas";
const WATERMARK =
  "github.com/umar5252-g/gesture-Christmas_tree-3d_with_photo-main";

/**
 * @returns {Promise<boolean>} Whether the save was triggered successfully
 */
export async function saveImage() {
  const gl = renderer.domElement;

  // WebGL clears its drawing buffer after compositing, so redraw before reading pixels
  composer.render();

  const canvas = document.createElement("canvas");
  canvas.width = gl.width;
  canvas.height = gl.height;
  const ctx = canvas.getContext("2d");

  ctx.drawImage(gl, 0, 0);
  drawTitle(ctx, canvas.width, canvas.height);

  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) return false;

  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const filename = `christmas-tree-${stamp}.png`;

  // Detect iOS by platform rather than the download attribute.
  // This attribute exists in all browsers, including iOS Safari, which ignores it.
  // On iOS, we directly open a new tab and let the user save via long press.
  const opened = isIOS()
    ? window.open(url, "_blank")
    : clickDownload(url, filename);

  // Give the browser time to consume the blob before releasing it.
  setTimeout(() => URL.revokeObjectURL(url), 10000);

  // Report false if a popup is blocked.
  return Boolean(opened);
}

function clickDownload(url, filename) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = url;
  link.click();
  return true;
}

function isIOS() {
  // iPadOS 13 may disguise its user agent as macOS, so confirm via touch points.
  const ua = navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  );
}

function drawTitle(ctx, width, height) {
  const scale = width / 1600;

  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(252, 238, 167, 0.5)";
  ctx.shadowBlur = 40 * scale;

  const size = Math.round(52 * scale);
  ctx.font = `400 ${size}px Cinzel, "Times New Roman", serif`;
  ctx.letterSpacing = `${Math.round(6 * scale)}px`;

  const gradient = ctx.createLinearGradient(
    0,
    60 * scale,
    0,
    60 * scale + size,
  );
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(1, "#eebb66");
  ctx.fillStyle = gradient;
  ctx.fillText(TITLE, width / 2, (60 + 52) * scale);

  ctx.shadowBlur = 0;
  ctx.letterSpacing = "0px";
  ctx.font = `400 ${Math.round(14 * scale)}px ui-monospace, Menlo, monospace`;
  ctx.fillStyle = "rgba(212, 175, 55, 0.35)";
  ctx.textAlign = "right";
  ctx.fillText(WATERMARK, width - 28 * scale, height - 24 * scale);
}
