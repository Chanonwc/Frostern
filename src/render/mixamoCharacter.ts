import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

export type MixamoClipName = 'idle' | 'run' | 'dodge' | 'slash1' | 'slash2';

export interface MixamoRigController {
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Partial<Record<MixamoClipName, THREE.AnimationAction>>;
  currentClip: MixamoClipName | null;
  update(dt: number, pose: string, isSprinting: boolean): void;
}

const BASE_PATH = '/assets/maximo/';
const IDLE_URL = `${BASE_PATH}Sword And Shield Idle.fbx`;
const EXTRA_CLIPS: { name: Exclude<MixamoClipName, 'idle'>; url: string; loop: boolean }[] = [
  { name: 'run', url: `${BASE_PATH}Running.fbx`, loop: true },
  { name: 'dodge', url: `${BASE_PATH}Running Slide.fbx`, loop: false },
  { name: 'slash1', url: `${BASE_PATH}Sword And Shield Slash.fbx`, loop: false },
  { name: 'slash2', url: `${BASE_PATH}Sword And Shield Slash (1).fbx`, loop: false },
];

/**
 * Strips horizontal root motion (X/Z) from Hips position tracks so the sim
 * controls movement cleanly without snap-back, while preserving vertical bob (Y).
 */
function stripHorizontalRootMotion(clip: THREE.AnimationClip): THREE.AnimationClip {
  for (const track of clip.tracks) {
    if (/hips\.position$/i.test(track.name) && track.values.length >= 3) {
      const startX = track.values[0];
      const startZ = track.values[2];
      for (let i = 0; i < track.values.length; i += 3) {
        track.values[i] = startX;
        track.values[i + 2] = startZ;
      }
    }
  }
  return clip;
}

function mapPoseToClip(pose: string): MixamoClipName {
  switch (pose) {
    case 'move':
    case 'sprint':
      return 'run';
    case 'dodge':
    case 'lunge':
      return 'dodge';
    case 'swing_right':
    case 'bash':
    case 'spin':
      return 'slash1';
    case 'swing_left':
    case 'overhead':
    case 'slam':
      return 'slash2';
    default:
      return 'idle';
  }
}

export async function loadMixamoCharacter(): Promise<MixamoRigController> {
  const fbxLoader = new FBXLoader();

  const character = await fbxLoader.loadAsync(IDLE_URL);

  // Normalize height to ~1.82m and put feet cleanly at Y = 0
  character.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  const box = new THREE.Box3().setFromObject(character);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale = 1.82 / Math.max(size.y, 0.001);
  character.scale.setScalar(scale);
  character.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

  const root = new THREE.Group();
  root.add(character);

  const mixer = new THREE.AnimationMixer(character);
  const actions: Partial<Record<MixamoClipName, THREE.AnimationAction>> = {};

  if (character.animations.length > 0) {
    const idleClip = stripHorizontalRootMotion(character.animations[0].clone());
    const idleAction = mixer.clipAction(idleClip);
    idleAction.setLoop(THREE.LoopRepeat, Infinity);
    idleAction.play();
    actions.idle = idleAction;
  }

  // Load extra animation FBX files in parallel
  await Promise.all(
    EXTRA_CLIPS.map(async ({ name, url, loop }) => {
      try {
        const animFbx = await fbxLoader.loadAsync(url);
        if (animFbx.animations.length > 0) {
          const clip = stripHorizontalRootMotion(animFbx.animations[0].clone());
          const action = mixer.clipAction(clip);
          if (loop) {
            action.setLoop(THREE.LoopRepeat, Infinity);
          } else {
            action.setLoop(THREE.LoopOnce, 1);
            action.clampWhenFinished = true;
          }
          actions[name] = action;
        }
      } catch {
        // Ignore missing optional clip
      }
    }),
  );

  // Note: this Mixamo character already has her own sword & shield mesh attached.

  const controller: MixamoRigController = {
    root,
    mixer,
    actions,
    currentClip: actions.idle ? 'idle' : null,
    update(dt: number, pose: string, isSprinting: boolean): void {
      const targetName = mapPoseToClip(pose);
      const targetAction = actions[targetName] ?? actions.idle;

      if (targetAction && targetName !== controller.currentClip) {
        const prevAction = controller.currentClip ? actions[controller.currentClip] : undefined;
        targetAction.reset();
        targetAction.enabled = true;
        targetAction.setEffectiveTimeScale(targetName === 'run' && isSprinting ? 1.35 : targetName.startsWith('slash') ? 1.45 : 1.0);
        targetAction.setEffectiveWeight(1);
        targetAction.play();
        if (prevAction && prevAction !== targetAction) {
          prevAction.crossFadeTo(targetAction, 0.12, false);
        }
        controller.currentClip = targetName;
      } else if (targetAction && targetName === 'run') {
        targetAction.setEffectiveTimeScale(isSprinting ? 1.35 : 1.0);
      }

      mixer.update(dt);
    },
  };

  return controller;
}
