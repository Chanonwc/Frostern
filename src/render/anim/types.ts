export interface AnimContext {
  state: string;
  pose: string;
  skillId: string | null;
  skillTime: number;
  skillDuration: number;
  skillColor: string;
  stance: 'main' | 'secondary';
  speed: number;
  maxSpeed: number;
  grounded: boolean;
  freezeTicks: number;
  dt: number;
}

export type EaseKind = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'snap';

export interface BonePose {
  rx?: number;
  ry?: number;
  rz?: number;
}

export interface AnimFrame {
  /** Normalized time 0..1 within the clip */
  t: number;
  ease?: EaseKind;
  hipsY?: number;
  rootHop?: number;
  scale?: [number, number, number];
  trail?: boolean;
  bones: Record<string, BonePose>;
}

export interface AnimClip {
  name: string;
  loop: boolean;
  duration: number;
  fadeIn: number;
  /** Optional continuous Y spin revolutions during clip (e.g. 2.0 for 720-deg spin) */
  spinRevs?: number;
  frames: AnimFrame[];
}

export interface SampledPose {
  hipsY: number;
  rootHop: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  trail: boolean;
  bones: Map<string, { rx: number; ry: number; rz: number }>;
}
