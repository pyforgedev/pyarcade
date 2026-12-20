export type Mode = "menu" | "playing" | "paused" | "over";

export type EnemyKind =
  | "scout"
  | "viper"
  | "bastion"
  | "sniper"
  | "aegis"
  | "carrier"
  | "minion";

export type BossKind = "dreadnought" | "solaris" | "leviathan";

export type DropKind =
  | "weapon"
  | "damage"
  | "firerate"
  | "shield"
  | "drone"
  | "missile"
  | "heal";

export type Upgrades = {
  weapon: number; // 1..5 (Single -> Twin -> Triple -> Quad -> Hyper 5-Way)
  damage: number; // 1..5 (+35% damage per level)
  firerate: number; // 1..5 (faster fire + faster ship movement)
  shield: number; // 0..3 (active shield layers)
  drones: number; // 0..2 (orbiting wingman drones)
  missile: number; // 0..3 (homing missile launcher)
};

export type BossHud = {
  name: string;
  subtitle: string;
  kind: BossKind;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  phase: 1 | 2;
};

export type Stats = {
  mode: Mode;
  score: number;
  best: number;
  level: number;
  lives: number;
  maxLives: number;
  kills: number;
  upgrades: Upgrades;
  boss: BossHud | null;
  lastPickup: { label: string; color: string; seq: number } | null;
};

export type Point = { x: number; y: number };

export type Shot = Point & {
  vx: number;
  vy: number;
  evil: boolean;
  damage: number;
  color: string;
  radius: number;
  kind?: "normal" | "rail" | "orb" | "missile" | "drone" | "hyper";
  homing?: boolean;
  life?: number;
};

export type Enemy = Point & {
  id: number;
  kind: EnemyKind;
  special: boolean;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  shieldRegenDelay: number;
  speed: number;
  phase: number;
  fire: number;
  skillTimer: number;
  hitFlash: number;
  points: number;
  // Viper dash state
  dashState?: "approach" | "lock" | "dash";
  dashVx?: number;
  dashVy?: number;
  lockTargetX?: number;
  lockTargetY?: number;
  // Sniper aim state
  aimTimer?: number;
  aimAngle?: number;
  targetY?: number;
  // Blink afterimage
  blinkGhost?: { x: number; y: number; alpha: number };
};

export type Boss = Point & {
  kind: BossKind;
  name: string;
  subtitle: string;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  phase: 1 | 2;
  entering: boolean;
  targetY: number;
  vx: number;
  attackTimer: number;
  specialTimer: number;
  patternIdx: number;
  spiralAngle: number;
  hitFlash: number;
  aimTimer: number;
  aimAngle: number;
  dashTimer: number;
  points: number;
};

export type Drop = Point & {
  kind: DropKind;
  vy: number;
  phase: number;
  life: number;
};

export type Spark = Point & {
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
};

export type FloatText = Point & {
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
};

export type RingFx = Point & {
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
};

export const DROP_META: Record<
  DropKind,
  { code: string; label: string; color: string; glow: string }
> = {
  weapon: {
    code: "WPN",
    label: "WEAPON UP",
    color: "#38f3ff",
    glow: "#00c8ff",
  },
  damage: {
    code: "DMG",
    label: "DAMAGE CORE",
    color: "#ff7043",
    glow: "#ff3d00",
  },
  firerate: {
    code: "SPD",
    label: "OVERCLOCK",
    color: "#ffe44d",
    glow: "#ffaa00",
  },
  shield: {
    code: "SHD",
    label: "ENERGY SHIELD",
    color: "#52a8ff",
    glow: "#1b6bff",
  },
  drone: {
    code: "DRN",
    label: "WINGMAN DRONE",
    color: "#44ff9a",
    glow: "#00d964",
  },
  missile: {
    code: "MSL",
    label: "HOMING MISSILE",
    color: "#e26bff",
    glow: "#b520ff",
  },
  heal: {
    code: "HP+",
    label: "HULL REPAIR",
    color: "#ff6699",
    glow: "#ff1f6b",
  },
};
