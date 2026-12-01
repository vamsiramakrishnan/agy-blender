import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const MODEL_PATHS = {
  restraintClasp: './models/restraint_clasp.glb',
  vaultCabinet: './models/vault_cabinet.glb',
  magneticTag: './models/magnetic_tag.glb',
  ledgerHub: './models/ledger_hub.glb',
};

/**
 * Loads all 4 Blender-authored GLB models via relative URLs and provides clean clones.
 */
export async function loadAllModels() {
  const loader = new GLTFLoader();
  const entries = await Promise.all(
    Object.entries(MODEL_PATHS).map(
      ([key, url]) =>
        new Promise((resolve, reject) => {
          loader.load(
            url,
            (gltf) => {
              gltf.scene.traverse((child) => {
                if (child.isMesh) {
                  child.castShadow = true;
                  child.receiveShadow = true;
                  if (child.material) {
                    child.material.envMapIntensity = 1.15;
                  }
                }
              });
              resolve([key, gltf.scene]);
            },
            undefined,
            (err) => reject(new Error(`Failed to load ${url}: ${err?.message || err}`)),
          );
        }),
    ),
  );

  const templates = Object.fromEntries(entries);

  return {
    clone(key) {
      const src = templates[key];
      if (!src) throw new Error(`Unknown model key: ${key}`);
      const cloned = src.clone(true);
      cloned.traverse((child) => {
        if (child.isMesh && child.material) {
          child.material = child.material.clone();
        }
      });
      return cloned;
    },
  };
}
