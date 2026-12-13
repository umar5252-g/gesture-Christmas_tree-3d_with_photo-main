/**
 * Snow remains attached to the scene rather than the rotating tree.
 */
import * as THREE from "three";
import { CONFIG } from "./config.js";
import { scene, clock } from "./scene.js";
import { createSnowflakeTexture } from "./utils.js";

const AREA = { x: 100, y: 60, z: 60 };
const RESET_BELOW = -30;
const RESET_TO = 30;

let snowSystem = null;
/**
 * Falling speed and sway amplitude for each snowflake.
 * These values were originally packed into a BufferAttribute called `userData` —
 * which the shader never used, but occupied video memory every frame.
 * They are stored in regular arrays instead.
 */
let fallSpeeds = null;
let swayAmounts = null;

export function createSnow() {
  const count = CONFIG.particles.snowCount;
  const positions = new Float32Array(count * 3);
  fallSpeeds = new Float32Array(count);
  swayAmounts = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = THREE.MathUtils.randFloatSpread(AREA.x);
    positions[i * 3 + 1] = THREE.MathUtils.randFloatSpread(AREA.y);
    positions[i * 3 + 2] = THREE.MathUtils.randFloatSpread(AREA.z);

    fallSpeeds[i] = 6 + Math.random() * 12; // Units per second
    swayAmounts[i] = 0.1 + Math.random() * 0.5;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.4,
    map: createSnowflakeTexture(),
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  snowSystem = new THREE.Points(geometry, material);
  snowSystem.frustumCulled = false;
  scene.add(snowSystem);
}

export function updateSnow(dt) {
  if (!snowSystem) return;

  const positions = snowSystem.geometry.attributes.position.array;
  const t = clock.elapsedTime;

  for (let i = 0; i < CONFIG.particles.snowCount; i++) {
    // Multiply by dt so frame rate does not affect snowfall speed.
    positions[i * 3 + 1] -= fallSpeeds[i] * dt;
    positions[i * 3] += Math.sin(t * 2 + i) * swayAmounts[i] * dt;

    if (positions[i * 3 + 1] < RESET_BELOW) {
      positions[i * 3] = THREE.MathUtils.randFloatSpread(AREA.x);
      positions[i * 3 + 1] = RESET_TO;
      positions[i * 3 + 2] = THREE.MathUtils.randFloatSpread(AREA.z);
    }
  }

  snowSystem.geometry.attributes.position.needsUpdate = true;
}
