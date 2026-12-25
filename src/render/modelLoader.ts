import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type PlayerModelKey = 'mixamo' | 'capsule' | 'paladin' | 'archer' | 'priestess';

export const PLAYER_MODEL_CATALOG: Record<
  Exclude<PlayerModelKey, 'capsule' | 'mixamo'>,
  { label: string; url: string; targetHeight: number }
> = {
  paladin: {
    label: 'Paladin (ดาบ+โล่)',
    url: '/assets/angel_paladin_-_image_to_3d_-_snapshapy.glb',
    targetHeight: 1.9,
  },
  archer: {
    label: 'Archer (ธนู)',
    url: '/assets/shrine_maiden_archer_-_image_to_3d_-_snapshapy.glb',
    targetHeight: 1.85,
  },
  priestess: {
    label: 'Priestess (คทา)',
    url: '/assets/moonlit_temple_priestess_-_image_to_stl.glb',
    targetHeight: 1.85,
  },
};

export const SWORD_MODEL_URL = '/assets/twitter_100_follower_giveaway_sword_model.glb';

const loader = new GLTFLoader();
const cache = new Map<string, Promise<THREE.Group>>();

/**
 * Loads a GLB, scales it to `targetHeight`, centers XZ, and puts feet on Y = 0.
 */
export function loadNormalizedGlb(url: string, targetHeight: number): Promise<THREE.Group> {
  const cached = cache.get(url);
  if (cached) {
    return cached.then((g) => g.clone(true));
  }

  const p = new Promise<THREE.Group>((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        const root = gltf.scene;
        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });

        // Compute bounding box to normalize height and center on ground
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.y, 0.001);
        const scale = targetHeight / maxDim;

        const wrapper = new THREE.Group();
        root.scale.setScalar(scale);
        root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
        wrapper.add(root);
        resolve(wrapper);
      },
      undefined,
      (err) => reject(err),
    );
  });

  cache.set(url, p);
  return p.then((g) => g.clone(true));
}
