import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export interface MobRigController {
  root: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
  baseColors: THREE.Color[];
  update(dt: number, pose: string): void;
}

const UAL2_ANIM_URL = '/assets/animation/UAL2_Standard.glb';

export const MOB_MODEL_URLS: Record<string, { url: string; targetHeight: number; attackClip: string }> = {
  test_mob_lv5: {
    url: '/assets/mobs/Puglin.glb',
    targetHeight: 1.75,
    attackClip: 'Zombie_Scratch',
  },
  test_elite_lv8: {
    url: '/assets/mobs/Imp.glb',
    targetHeight: 2.55,
    attackClip: 'Melee_Hook',
  },
  frost_imp_lv14: {
    url: '/assets/mobs/Imp.glb',
    targetHeight: 2.15,
    attackClip: 'Melee_Hook',
  },
};

const loader = new GLTFLoader();
const templateCache = new Map<string, Promise<{ scene: THREE.Object3D; scale: number; offset: THREE.Vector3 }>>();
let sharedClipsPromise: Promise<Map<string, THREE.AnimationClip>> | null = null;

function loadSharedClips(): Promise<Map<string, THREE.AnimationClip>> {
  if (!sharedClipsPromise) {
    sharedClipsPromise = loader.loadAsync(UAL2_ANIM_URL).then((gltf) => {
      const map = new Map<string, THREE.AnimationClip>();
      for (const clip of gltf.animations) {
        map.set(clip.name, clip);
      }
      return map;
    });
  }
  return sharedClipsPromise;
}

function loadMobTemplate(url: string, targetHeight: number) {
  let cached = templateCache.get(url);
  if (!cached) {
    cached = loader.loadAsync(url).then((gltf) => {
      const scene = gltf.scene;
      scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(scene);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const scale = targetHeight / Math.max(size.y, 0.001);
      const offset = new THREE.Vector3(-center.x * scale, -box.min.y * scale, -center.z * scale);
      return { scene, scale, offset };
    });
    templateCache.set(url, cached);
  }
  return cached;
}

type MobClipKey = 'idle' | 'move' | 'telegraph' | 'attack' | 'hit' | 'getup';

function mapPoseToMobClip(pose: string): MobClipKey {
  switch (pose) {
    case 'move':
      return 'move';
    case 'telegraph':
      return 'telegraph';
    case 'swing_right':
      return 'attack';
    case 'hitstun':
    case 'knockback':
    case 'stun':
    case 'float':
    case 'knockdown':
      return 'hit';
    case 'getup':
      return 'getup';
    default:
      return 'idle';
  }
}

export async function createMobRig(defId: string): Promise<MobRigController | null> {
  const spec = MOB_MODEL_URLS[defId];
  if (!spec) return null;

  const [tpl, clips] = await Promise.all([loadMobTemplate(spec.url, spec.targetHeight), loadSharedClips()]);
  const cloned = SkeletonUtils.clone(tpl.scene);

  const materials: THREE.MeshStandardMaterial[] = [];
  const baseColors: THREE.Color[] = [];

  cloned.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m) => {
          const c = m.clone() as THREE.MeshStandardMaterial;
          if (c.color) {
            materials.push(c);
            baseColors.push(c.color.clone());
          }
          return c;
        });
      } else if (mesh.material) {
        const c = mesh.material.clone() as THREE.MeshStandardMaterial;
        mesh.material = c;
        if (c.color) {
          materials.push(c);
          baseColors.push(c.color.clone());
        }
      }
    }
  });

  cloned.scale.setScalar(tpl.scale);
  cloned.position.copy(tpl.offset);

  const root = new THREE.Group();
  root.add(cloned);

  const mixer = new THREE.AnimationMixer(cloned);
  const actions: Partial<Record<MobClipKey, THREE.AnimationAction>> = {};

  function bindClip(key: MobClipKey, clipName: string, loop: boolean, speed = 1.0): void {
    const raw = clips.get(clipName);
    if (!raw) return;
    const action = mixer.clipAction(raw);
    if (loop) {
      action.setLoop(THREE.LoopRepeat, Infinity);
    } else {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    }
    action.setEffectiveTimeScale(speed);
    actions[key] = action;
  }

  bindClip('idle', 'Zombie_Idle_Loop', true, 1.0);
  bindClip('move', 'Zombie_Walk_Fwd_Loop', true, 1.35);
  bindClip('telegraph', 'OverhandThrow', false, 0.55);
  bindClip('attack', spec.attackClip, false, 1.25);
  bindClip('hit', 'Hit_Knockback', false, 1.1);
  bindClip('getup', 'LayToIdle', false, 1.3);

  let currentKey: MobClipKey | null = null;
  if (actions.idle) {
    actions.idle.play();
    // Stagger idle start phase so packs don't move in robotic unison
    mixer.update(Math.random() * 2.0);
    currentKey = 'idle';
  }

  return {
    root,
    materials,
    baseColors,
    update(dt: number, pose: string): void {
      const targetKey = mapPoseToMobClip(pose);
      const target = actions[targetKey] ?? actions.idle;
      if (target && targetKey !== currentKey) {
        const prev = currentKey ? actions[currentKey] : undefined;
        target.reset();
        target.enabled = true;
        target.setEffectiveWeight(1);
        target.play();
        if (prev && prev !== target) {
          prev.crossFadeTo(target, 0.14, false);
        }
        currentKey = targetKey;
      }
      mixer.update(dt);
    },
  };
}
