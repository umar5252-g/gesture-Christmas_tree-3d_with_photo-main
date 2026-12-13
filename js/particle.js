/**
 * Each particle interpolates between the tree, scatter, and focus targets.
 */
import * as THREE from "three";
import { CONFIG } from "./config.js";
import { camera, mainGroup, clock } from "./scene.js";
import { damp } from "./utils.js";

/**
 * Reusable temporary objects.
 * The original implementation used `new THREE.Vector3(s,s,s)` for each particle every frame,
 * and in FOCUS mode, it also used `new THREE.Matrix4().invert()`.
 * With 3500 particles at 60fps, this led to over twenty thousand temporary objects
 * per second, putting unnecessary pressure on the GC.
 */
const _tmpScale = new THREE.Vector3();
const _tmpTarget = new THREE.Vector3();
const _invMatrix = new THREE.Matrix4();

/** World position for the photo selected in FOCUS mode. */
const FOCUS_WORLD_POS = new THREE.Vector3(0, 2, 35);

export const particleSystem = [];

/** All InstancedMesh instances are submitted once per frame. */
export const instancedMeshes = [];

export function registerInstancedMesh(mesh) {
  instancedMeshes.push(mesh);
  return mesh;
}

export class Particle {
  /**
   * @param {THREE.Object3D} mesh
   *   Photos are scene Group objects. Ornaments and gold dust use persistent
   *   temporary Object3D containers whose matrices are copied into InstancedMesh.
   *   This reduces the draw calls from 3500 to 6 for 3500 particles.
   * @param {{mesh: THREE.InstancedMesh, index: number} | null} instanced
   */
  constructor(mesh, type, isDust = false, instanced = null) {
    this.mesh = mesh;
    this.type = type;
    this.isDust = isDust;
    this.instanced = instanced;

    this.posTree = new THREE.Vector3();
    this.posScatter = new THREE.Vector3();
    this.baseScale = mesh.scale.x;

    const speedMult = type === "PHOTO" ? 0.3 : 2.0;
    this.spinSpeed = new THREE.Vector3(
      (Math.random() - 0.5) * speedMult,
      (Math.random() - 0.5) * speedMult,
      (Math.random() - 0.5) * speedMult,
    );

    this.calculatePositions();
  }

  calculatePositions() {
    this.randomizeScatterPosition(this.isDust ? 12 : 8, this.isDust ? 20 : 12);

    if (this.type === "PHOTO") {
      // Photo tree positions are assigned centrally by updatePhotoLayout()
      this.posTree.set(0, 0, 0);
      return;
    }

    const h = CONFIG.particles.treeHeight;
    let t = Math.pow(Math.random(), 0.8);
    const y = t * h - h / 2;

    const rMax = Math.max(CONFIG.particles.treeRadius * (1.0 - t), 0.5);
    const angle = t * 50 * Math.PI + Math.random() * Math.PI;
    const r = rMax * (0.8 + Math.random() * 0.4);

    this.posTree.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
  }

  /** Choose a point uniformly inside a spherical shell for SCATTER mode. */
  randomizeScatterPosition(minR, spread) {
    const r = minR + Math.random() * spread;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    this.posScatter.set(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.sin(phi) * Math.sin(theta),
      r * Math.cos(phi),
    );
  }

  update(dt, mode, focusTargetMesh) {
    const isFocused = mode === "FOCUS" && this.mesh === focusTargetMesh;

    let target;
    if (isFocused) {
      // Convert the world position into mainGroup local coordinates
      _invMatrix.copy(mainGroup.matrixWorld).invert();
      target = _tmpTarget.copy(FOCUS_WORLD_POS).applyMatrix4(_invMatrix);
    } else if (mode === "SCATTER" || mode === "FOCUS") {
      target = this.posScatter;
    } else {
      target = this.posTree;
    }

    this.mesh.position.lerp(target, damp(isFocused ? 5.0 : 2.0, dt));

    if (mode === "SCATTER") {
      this.mesh.rotation.x += this.spinSpeed.x * dt;
      this.mesh.rotation.y += this.spinSpeed.y * dt;
      this.mesh.rotation.z += this.spinSpeed.z * dt;
    } else if (mode === "TREE") {
      if (this.type === "PHOTO") {
        this.mesh.lookAt(0, this.mesh.position.y, 0);
        this.mesh.rotateY(Math.PI);
      } else {
        const k = damp(1.0, dt);
        this.mesh.rotation.x = THREE.MathUtils.lerp(this.mesh.rotation.x, 0, k);
        this.mesh.rotation.z = THREE.MathUtils.lerp(this.mesh.rotation.z, 0, k);
        this.mesh.rotation.y += 0.5 * dt;
      }
    }

    if (isFocused) this.mesh.lookAt(camera.position);

    this.mesh.scale.lerp(
      _tmpScale.setScalar(this.targetScale(mode, isFocused)),
      damp(4, dt),
    );

    if (this.instanced) {
      this.mesh.updateMatrix();
      this.instanced.mesh.setMatrixAt(this.instanced.index, this.mesh.matrix);
    }
  }

  targetScale(mode, isFocused) {
    if (this.isDust) {
      // Gold dust appears only in SCATTER mode
      if (mode === "TREE") return 0;
      return (
        this.baseScale *
        (0.8 + 0.4 * Math.sin(clock.elapsedTime * 4 + this.mesh.id))
      );
    }
    if (mode === "SCATTER" && this.type === "PHOTO")
      return this.baseScale * 2.5;
    if (mode === "FOCUS") return isFocused ? 4.5 : this.baseScale * 0.8;
    return this.baseScale;
  }
}

/** Update every particle and submit instance matrices. */
export function updateParticles(dt, mode, focusTarget) {
  for (const p of particleSystem) p.update(dt, mode, focusTarget);
  for (const m of instancedMeshes) m.instanceMatrix.needsUpdate = true;
}
