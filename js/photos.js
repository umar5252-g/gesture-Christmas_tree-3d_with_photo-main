/**
 * Photos: loading, gold frames, and spiral layout.
 */
import * as THREE from "three";
import { CONFIG } from "./config.js";
import { mainGroup } from "./scene.js";
import { Particle, particleSystem } from "./particle.js";
import { createPlaceholderTexture } from "./utils.js";

/**
 * The golden angle prevents photos from overlapping when their count matches
 * the number of loops. Otherwise evenly spaced heights can align vertically.
 */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const photoMeshGroup = new THREE.Group();
const textureLoader = new THREE.TextureLoader();

// Shared frame geometry and materials; only photo planes are created per image.
const FRAME_GEO = new THREE.BoxGeometry(1.4, 1.4, 0.05);
const FRAME_MAT = new THREE.MeshStandardMaterial({
  color: CONFIG.colors.champagneGold,
  metalness: 1.0,
  roughness: 0.1,
});

let layoutQueued = false;

export function initPhotos() {
  mainGroup.add(photoMeshGroup);
}

export function photoCount() {
  return photoMeshGroup.children.length;
}

/**
 * Load photos at startup.
 *
 * This version reads an optional manifest instead of probing many possible
 * filenames. If the manifest is missing, sample images are used.
 */
export async function loadInitialPhotos() {
  const local = await readManifest();

  if (local.length) {
    await Promise.all(local.map((name) => loadPhoto(`./images/${name}`)));
  } else {
    await Promise.all(
      CONFIG.preload.fallbackImages.map((url) => loadPhoto(url)),
    );
  }

  // Fall back to generated placeholder textures if no photo loaded successfully
  if (photoCount() === 0) {
    console.info(
      "[tree] No photos loaded; placeholders were added. Put photos in ./images/ and list them in manifest.json to replace them.",
    );
    for (let i = 0; i < CONFIG.photos.placeholderCount; i++) {
      addPhotoToScene(createPlaceholderTexture(i));
    }
  }
}

async function readManifest() {
  try {
    const res = await fetch(CONFIG.preload.manifest, { cache: "no-cache" });
    if (!res.ok) return [];
    const list = await res.json();
    return Array.isArray(list) ? list.filter((n) => typeof n === "string") : [];
  } catch {
    // A missing manifest is normal and should be silent
    return [];
  }
}

/** Load one image and always resolve, even on failure. */
function loadPhoto(url) {
  return new Promise((resolve) => {
    textureLoader.load(
      url,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        addPhotoToScene(texture);
        resolve(true);
      },
      undefined,
      () => {
        console.warn(`[tree] Failed to load photo: ${url}`);
        resolve(false);
      },
    );
  });
}

export function addPhotoToScene(texture) {
  if (photoCount() >= CONFIG.photos.maxCount) {
    texture.dispose();
    return false;
  }

  // Preserve the original aspect ratio and keep the longest side at 1.2.
  let width = 1.2;
  let height = 1.2;
  if (texture.image) {
    const aspect = texture.image.width / texture.image.height;
    if (aspect > 1) height = width / aspect;
    else width = height * aspect;
  }

  const frame = new THREE.Mesh(FRAME_GEO, FRAME_MAT);
  frame.scale.set(width / 1.2, height / 1.2, 1);

  const photo = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }),
  );
  photo.position.z = 0.04;

  const group = new THREE.Group();
  group.add(frame, photo);
  group.scale.setScalar(0.8);

  photoMeshGroup.add(group);
  particleSystem.push(new Particle(group, "PHOTO"));

  queueLayout();
  return true;
}

/**
 * Arrange photos in a spiral over the conical tree surface.
 * Layout is deferred to a microtask so repeated additions run only once.
 */
function queueLayout() {
  if (layoutQueued) return;
  layoutQueued = true;
  queueMicrotask(() => {
    layoutQueued = false;
    updatePhotoLayout();
  });
}

export function updatePhotoLayout() {
  const photos = particleSystem.filter((p) => p.type === "PHOTO");
  if (!photos.length) return;

  const fullH = CONFIG.particles.treeHeight;
  const h = fullH * 0.9;
  const stepY = h / photos.length;

  photos.forEach((p, i) => {
    const y = -h / 2 + stepY * i + stepY / 2;
    const normalizedH = (y + fullH / 2) / fullH;

    // Float photos slightly outside the ornament radius.
    const r =
      Math.max(CONFIG.particles.treeRadius * (1.0 - normalizedH), 1.0) + 3.0;
    const angle =
      normalizedH * Math.PI * 2 * CONFIG.photos.loops + i * GOLDEN_ANGLE;

    p.posTree.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
  });
}

export function handleImageUpload(event) {
  const files = Array.from(event.target.files || []).filter((f) =>
    f.type.startsWith("image/"),
  );

  // Clear the input so the same folder can be selected again.
  event.target.value = "";

  if (!files.length) return;

  const room = CONFIG.photos.maxCount - photoCount();
  if (room <= 0) {
    console.warn(
      `[tree] Maximum of ${CONFIG.photos.maxCount} photos reached; ignoring this selection`,
    );
    return;
  }
  if (files.length > room) {
    console.warn(
      `[tree] Selected ${files.length} photos; loading only the first ${room} (maximum ${CONFIG.photos.maxCount})`,
    );
  }

  files.slice(0, room).forEach((file) => {
    // Object URLs use less memory than base64-encoded FileReader strings
    const url = URL.createObjectURL(file);
    textureLoader.load(
      url,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        addPhotoToScene(texture);
        URL.revokeObjectURL(url);
      },
      undefined,
      () => {
        console.warn(`[tree] Unable to read ${file.name}`);
        URL.revokeObjectURL(url);
      },
    );
  });
}
