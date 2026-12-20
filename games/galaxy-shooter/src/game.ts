import heroUrl from "./assets/hero.png";
import alienUrl from "./assets/alien.png";
import {
  drawBoss,
  drawDrop,
  drawEnemy,
  drawPlayerExtras,
  drawShot,
} from "./renderers";
import {
  Boss,
  BossKind,
  DROP_META,
  Drop,
  DropKind,
  Enemy,
  EnemyKind,
  FloatText,
  Mode,
  Point,
  RingFx,
  Shot,
  Spark,
  Stats,
  Upgrades,
} from "./types";

export type { Mode, Stats, Upgrades, BossHud, EnemyKind, BossKind, DropKind } from "./types";
export { DROP_META } from "./types";

export const isBossStage = (level: number) => level > 0 && level % 5 === 0;
export const goal = (level: number) => (isBossStage(level) ? 1 : 7 + level * 2);

const defaultUpgrades = (): Upgrades => ({
  weapon: 1,
  damage: 1,
  firerate: 1,
  shield: 0,
  drones: 0,
  missile: 0,
});

export function initial(): Stats {
  let best = 0;
  try {
    best = Number(localStorage.galaxyHigh) || 0;
  } catch {}
  return {
    mode: "menu",
    score: 0,
    best,
    level: 1,
    lives: 3,
    maxLives: 5,
    kills: 0,
    upgrades: defaultUpgrades(),
    boss: null,
    lastPickup: null,
  };
}

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(n, b));
const rand = Math.random;

export function engine(canvas: HTMLCanvasElement, update: (s: Stats) => void) {
  const c = canvas.getContext("2d")!;
  const hero = new Image();
  const alien = new Image();
  hero.src = heroUrl;
  alien.src = alienUrl;

  let state = initial();
  let w = 0;
  let h = 0;
  let u = 0;
  let x = 0;
  let y = 0;
  let clock = 0;
  let spawn = 0;
  let cool = 0;
  let droneCool = 0;
  let missileCool = 0;
  let immune = 0;
  let banner = 0;
  let bannerTitle = "";
  let bannerSub = "";
  let bannerColor = "#ffffff";
  let tilt = 0;
  let shake = 0;
  let stageClearDelay = 0;
  let nextEnemyId = 1;
  let pickupSeq = 0;

  let shots: Shot[] = [];
  let enemies: Enemy[] = [];
  let boss: Boss | null = null;
  let drops: Drop[] = [];
  let sparks: Spark[] = [];
  let floats: FloatText[] = [];
  let rings: RingFx[] = [];
  let target: Point | null = null;

  const keys = new Set<string>();
  const stars = Array.from({ length: 175 }, () => ({
    x: rand(),
    y: rand(),
    z: rand(),
  }));

  let sound = true;
  let audio: AudioContext | undefined;

  function beep(
    freq: number,
    end: number,
    duration: number,
    gain = 0.045,
    type: OscillatorType = "triangle",
  ) {
    if (!sound || !window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
    const t = audio.currentTime;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + duration);
    g.gain.value = gain;
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(t + duration);
  }

  function sync() {
    state.boss = boss
      ? {
          name: boss.name,
          subtitle: boss.subtitle,
          kind: boss.kind,
          hp: Math.max(0, Math.ceil(boss.hp)),
          maxHp: Math.ceil(boss.maxHp),
          shield: Math.max(0, Math.ceil(boss.shield)),
          maxShield: Math.ceil(boss.maxShield),
          phase: boss.phase,
        }
      : null;
    update({
      ...state,
      upgrades: { ...state.upgrades },
      boss: state.boss ? { ...state.boss } : null,
      lastPickup: state.lastPickup ? { ...state.lastPickup } : null,
    });
  }

  function addScore(pts: number) {
    state.score += pts;
    if (state.score > state.best) {
      state.best = state.score;
      try {
        localStorage.galaxyHigh = String(state.best);
      } catch {}
    }
  }

  function showBanner(title: string, sub = "", duration = 1.65, color = "#ffffff") {
    bannerTitle = title;
    bannerSub = sub;
    banner = duration;
    bannerColor = color;
  }

  function addFloat(fx: number, fy: number, text: string, color: string, scale = 1) {
    floats.push({ x: fx, y: fy, text, color, life: 0.9, maxLife: 0.9, scale });
  }

  function addRing(rx: number, ry: number, maxRadius: number, color: string, life = 0.42) {
    rings.push({ x: rx, y: ry, radius: maxRadius * 0.15, maxRadius, color, life, maxLife: life });
  }

  function explode(a: number, b: number, color: string, count = 28, spread = 0.24) {
    for (let i = 0; i < count; i++) {
      const t = rand() * Math.PI * 2;
      const v = (0.25 + rand() * 0.75) * spread * u;
      const life = 0.18 + rand() * 0.42;
      sparks.push({
        x: a,
        y: b,
        vx: Math.cos(t) * v,
        vy: Math.sin(t) * v,
        life,
        maxLife: life,
        color: i % 4 ? color : "#ffffff",
        size: 2 + rand() * 2.5,
      });
    }
  }

  function resize() {
    const d = Math.min(devicePixelRatio, 2);
    const a = canvas.clientWidth;
    const b = canvas.clientHeight;
    if (w) {
      for (const p of [...enemies, ...shots, ...sparks, ...drops, ...floats, ...rings]) {
        p.x *= a / w;
        p.y *= b / h;
      }
      if (boss) {
        boss.x *= a / w;
        boss.y *= b / h;
        boss.targetY *= b / h;
      }
      x *= a / w;
      y *= b / h;
    }
    w = a;
    h = b;
    u = Math.min(h, w * 1.55);
    canvas.width = w * d;
    canvas.height = h * d;
    c.setTransform(d, 0, 0, d, 0, 0);
  }
  resize();

  function set(mode: Mode) {
    keys.clear();
    target = null;
    state.mode = mode;
    sync();
  }

  function spawnBossForStage(level: number) {
    const tier = Math.max(1, Math.floor(level / 5));
    const kinds: BossKind[] = ["dreadnought", "solaris", "leviathan"];
    const kind = kinds[(tier - 1) % kinds.length];

    const names: Record<BossKind, { name: string; sub: string }> = {
      dreadnought: { name: "IRON DREADNOUGHT", sub: "SIEGE BATTLESHIP" },
      solaris: { name: "SOLARIS PRISM", sub: "CELESTIAL CORE" },
      leviathan: { name: "VOID LEVIATHAN", sub: "ABYSSAL FLAGSHIP" },
    };

    const maxHp = Math.round(95 * tier * (1 + (tier - 1) * 0.45));
    const maxShield = kind === "solaris" ? Math.round(maxHp * 0.35) : 0;

    boss = {
      kind,
      name: names[kind].name,
      subtitle: names[kind].sub,
      x: w / 2,
      y: -u * 0.18,
      targetY: h * 0.22,
      hp: maxHp,
      maxHp,
      shield: maxShield,
      maxShield,
      phase: 1,
      entering: true,
      vx: w * (0.14 + Math.min(0.12, tier * 0.02)),
      attackTimer: 1.2,
      specialTimer: 4.5,
      patternIdx: 0,
      spiralAngle: 0,
      hitFlash: 0,
      aimTimer: 0,
      aimAngle: 0,
      dashTimer: 0,
      points: 2500 * level,
    };

    showBanner(
      `WARNING // STAGE ${level}`,
      `${boss.name} APPROACHING`,
      2.4,
      "#ff4769",
    );
    beep(150, 95, 0.35, 0.16, "sawtooth");
    setTimeout(() => beep(150, 95, 0.35, 0.16, "sawtooth"), 280);
    sync();
  }

  function start() {
    state = { ...initial(), best: state.best };
    x = w / 2;
    y = h * 0.84;
    spawn = 0.4;
    cool = droneCool = missileCool = tilt = immune = shake = stageClearDelay = 0;
    shots = [];
    enemies = [];
    boss = null;
    drops = [];
    sparks = [];
    floats = [];
    rings = [];
    showBanner("STAGE 01", "ZERO TO HERO", 1.7, "#7cf4ff");
    set("playing");
    beep(200, 960, 0.5, 0.12);
  }

  function pause() {
    if (state.mode === "playing") set("paused");
    else if (state.mode === "paused") set("playing");
  }

  const down = (e: KeyboardEvent) => {
    const k = e.code;
    if (["Space", "ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown"].includes(k)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    if (k === "KeyP" || k === "Escape") pause();
    else if ((k === "Space" || k === "Enter") && state.mode !== "playing") {
      if (state.mode === "paused") pause();
      else start();
    }
    keys.add(k);
  };
  const up = (e: KeyboardEvent) => keys.delete(e.code);
  const blur = () => {
    if (state.mode === "playing") pause();
  };
  const point = (e: PointerEvent) => {
    target = {
      x: e.clientX,
      y: e.clientY - (e.pointerType === "touch" ? 0.09 * u : 0),
    };
  };
  canvas.onpointerdown = (e) => {
    if (state.mode === "playing") {
      canvas.setPointerCapture(e.pointerId);
      point(e);
    }
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) point(e);
  };
  canvas.onlostpointercapture = () => (target = null);
  window.addEventListener("resize", resize);
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", blur);

  function pickDropKind(highTier = false): DropKind {
    const up = state.upgrades;
    const pool: { kind: DropKind; weight: number }[] = [];

    if (up.weapon < 5) pool.push({ kind: "weapon", weight: highTier ? 28 : 22 });
    if (up.damage < 5) pool.push({ kind: "damage", weight: highTier ? 22 : 20 });
    if (up.firerate < 5) pool.push({ kind: "firerate", weight: highTier ? 18 : 20 });
    if (up.shield < 3) pool.push({ kind: "shield", weight: highTier ? 16 : 16 });
    if (up.drones < 2) pool.push({ kind: "drone", weight: highTier ? 20 : 12 });
    if (up.missile < 3) pool.push({ kind: "missile", weight: highTier ? 20 : 12 });
    if (state.lives < state.maxLives) pool.push({ kind: "heal", weight: state.lives <= 2 ? 22 : 10 });

    if (pool.length === 0) {
      return state.lives < state.maxLives ? "heal" : "shield";
    }
    const total = pool.reduce((acc, p) => acc + p.weight, 0);
    let r = rand() * total;
    for (const p of pool) {
      r -= p.weight;
      if (r <= 0) return p.kind;
    }
    return pool[0].kind;
  }

  function spawnDrop(dx: number, dy: number, kind?: DropKind, highTier = false) {
    const chosen = kind ?? pickDropKind(highTier);
    drops.push({
      x: clamp(dx, u * 0.08, w - u * 0.08),
      y: dy,
      kind: chosen,
      vy: h * 0.135,
      phase: rand() * Math.PI * 2,
      life: 14,
    });
  }

  function applyDrop(d: Drop) {
    const up = state.upgrades;
    const meta = DROP_META[d.kind];
    let text = meta.label;

    if (d.kind === "weapon") {
      if (up.weapon < 5) {
        up.weapon++;
        text = `WEAPON LV.${up.weapon}`;
      } else {
        const bonus = 500 * state.level;
        addScore(bonus);
        text = `MAX WPN +${bonus}`;
      }
    } else if (d.kind === "damage") {
      if (up.damage < 5) {
        up.damage++;
        text = `DAMAGE LV.${up.damage}`;
      } else {
        const bonus = 500 * state.level;
        addScore(bonus);
        text = `MAX DMG +${bonus}`;
      }
    } else if (d.kind === "firerate") {
      if (up.firerate < 5) {
        up.firerate++;
        text = `OVERCLOCK LV.${up.firerate}`;
      } else {
        const bonus = 500 * state.level;
        addScore(bonus);
        text = `MAX SPD +${bonus}`;
      }
    } else if (d.kind === "shield") {
      if (up.shield < 3) {
        up.shield++;
        text = `SHIELD ${up.shield}/3`;
      } else {
        const bonus = 400 * state.level;
        addScore(bonus);
        text = `FULL SHIELD +${bonus}`;
      }
    } else if (d.kind === "drone") {
      if (up.drones < 2) {
        up.drones++;
        text = `WINGMAN DRONE ${up.drones}/2`;
      } else {
        const bonus = 600 * state.level;
        addScore(bonus);
        text = `MAX DRONES +${bonus}`;
      }
    } else if (d.kind === "missile") {
      if (up.missile < 3) {
        up.missile++;
        text = `MISSILE LV.${up.missile}`;
      } else {
        const bonus = 600 * state.level;
        addScore(bonus);
        text = `MAX MSL +${bonus}`;
      }
    } else if (d.kind === "heal") {
      if (state.lives < state.maxLives) {
        state.lives++;
        text = `HULL REPAIR +1`;
      } else {
        const bonus = 500 * state.level;
        addScore(bonus);
        text = `FULL HULL +${bonus}`;
      }
    }

    pickupSeq++;
    state.lastPickup = { label: text, color: meta.color, seq: pickupSeq };
    addFloat(x, y - u * 0.06, text, meta.color, 1.15);
    addRing(x, y, u * 0.12, meta.color, 0.36);
    beep(520, 1280, 0.22, 0.1, "sine");
    sync();
  }

  function hitPlayer() {
    if (immune > 0) return;

    // Energy shield absorbs hit first!
    if (state.upgrades.shield > 0) {
      state.upgrades.shield--;
      immune = 1.15;
      shake = 0.22;
      addRing(x, y, u * 0.16, "#48d8ff", 0.38);
      explode(x, y, "#48d8ff", 24, 0.22);
      addFloat(x, y - u * 0.05, "SHIELD BLOCK!", "#6ce8ff", 1.1);
      beep(380, 110, 0.3, 0.16, "sawtooth");
      sync();
      return;
    }

    immune = 1.7;
    shake = 0.35;
    state.lives--;
    explode(x, y, "#2efaff", 36, 0.28);
    addRing(x, y, u * 0.18, "#ff3b6b", 0.45);
    beep(170, 22, 0.6, 0.28);
    if (state.lives <= 0) set("over");
    sync();
  }

  function enemySize(a: Enemy) {
    const base =
      a.kind === "carrier"
        ? 0.108
        : a.kind === "bastion"
          ? 0.088
          : a.kind === "aegis"
            ? 0.084
            : a.kind === "sniper"
              ? 0.078
              : a.kind === "viper"
                ? 0.066
                : a.kind === "minion"
                  ? 0.044
                  : 0.068;
    return u * (base + (0.042 * Math.max(0, a.y)) / Math.max(1, h));
  }

  function pickEnemyKind(l: number): EnemyKind {
    const weights: { kind: EnemyKind; w: number }[] = [
      { kind: "scout", w: Math.max(18, 56 - l * 3.5) },
      { kind: "viper", w: l >= 1 ? 14 + Math.min(18, l * 1.8) : 0 },
      { kind: "bastion", w: l >= 1 ? 10 + Math.min(20, l * 2) : 0 },
      { kind: "sniper", w: l >= 2 ? 12 + Math.min(18, l * 1.7) : 0 },
      { kind: "aegis", w: l >= 3 ? 11 + Math.min(16, l * 1.4) : 0 },
      { kind: "carrier", w: l >= 4 ? 8 + Math.min(13, l * 1.2) : 0 },
    ];
    const total = weights.reduce((s, item) => s + item.w, 0);
    let r = rand() * total;
    for (const item of weights) {
      r -= item.w;
      if (r <= 0) return item.kind;
    }
    return "scout";
  }

  function createEnemy(kind: EnemyKind, l: number, sx?: number, sy?: number): Enemy {
    const hpScale = 1 + (l - 1) * 0.34 + Math.pow(Math.max(0, l - 4), 1.22) * 0.12;
    const speedScale = 1 + Math.min(0.65, (l - 1) * 0.045);

    const cfg: Record<
      EnemyKind,
      {
        hp: number;
        shield: number;
        speed: number;
        pts: number;
        special: boolean;
        fire: number;
      }
    > = {
      scout: { hp: 2, shield: 0, speed: 0.125, pts: 100, special: false, fire: 1.2 },
      viper: { hp: 2, shield: 0, speed: 0.165, pts: 180, special: false, fire: 99 },
      bastion: { hp: 8, shield: 0, speed: 0.072, pts: 300, special: false, fire: 1.7 },
      sniper: { hp: 4, shield: 0, speed: 0.11, pts: 350, special: false, fire: 1.5 },
      aegis: { hp: 5, shield: 6, speed: 0.088, pts: 500, special: true, fire: 1.8 },
      carrier: { hp: 14, shield: 0, speed: 0.06, pts: 650, special: true, fire: 1.9 },
      minion: { hp: 1.5, shield: 0, speed: 0.19, pts: 60, special: false, fire: 1.5 },
    };

    const spec = cfg[kind];
    const maxHp = Math.max(1, Math.round(spec.hp * hpScale));
    const maxShield = spec.shield > 0 ? Math.round(spec.shield * hpScale) : 0;

    return {
      id: nextEnemyId++,
      kind,
      special: spec.special,
      x: sx ?? w * (0.1 + rand() * 0.8),
      y: sy ?? -u * 0.05,
      hp: maxHp,
      maxHp,
      shield: maxShield,
      maxShield,
      shieldRegenDelay: 0,
      speed: h * spec.speed * speedScale * (0.9 + rand() * 0.2),
      phase: rand() * Math.PI * 2,
      fire: spec.fire * (0.7 + rand() * 0.6),
      skillTimer: kind === "carrier" ? 2.6 : kind === "viper" ? 0.9 + rand() * 0.5 : 2.0,
      hitFlash: 0,
      points: spec.pts * l,
      dashState: kind === "viper" ? "approach" : undefined,
      targetY: kind === "sniper" ? h * (0.17 + rand() * 0.16) : undefined,
    };
  }

  function advanceStage() {
    state.kills = 0;
    state.level++;
    if (isBossStage(state.level)) {
      enemies = [];
      spawnBossForStage(state.level);
    } else {
      showBanner(
        `STAGE ${String(state.level).padStart(2, "0")}`,
        state.level === 2
          ? "VIPERS & SNIPERS INBOUND"
          : state.level === 3
            ? "SPECIAL AEGIS MOBS DETECTED"
            : state.level === 4
              ? "HIVE CARRIERS DETECTED"
              : "ENEMY FLEET INTENSIFYING",
        1.75,
        "#7cf4ff",
      );
      beep(340, 1330, 0.52, 0.15);
    }
    sync();
  }

  function onEnemyKilled(a: Enemy) {
    const colorMap: Record<EnemyKind, string> = {
      scout: "#ff3ca8",
      viper: "#ff6a2b",
      bastion: "#3effa0",
      sniper: "#4ef0ff",
      aegis: "#4db8ff",
      carrier: "#ffd04d",
      minion: "#ffbe3b",
    };
    const col = colorMap[a.kind];
    explode(a.x, a.y, col, a.special ? 42 : 26, a.special ? 0.3 : 0.22);
    if (a.special) {
      addRing(a.x, a.y, u * 0.14, "#ffd44a", 0.42);
      beep(140, 32, 0.42, 0.2, "sawtooth");
    } else {
      beep(125, 27, 0.28, 0.14);
    }

    addScore(a.points);
    addFloat(a.x, a.y - 8, `+${a.points}`, a.special ? "#ffe26a" : "#ffffff", a.special ? 1.15 : 0.92);

    // Airdrop logic (Special mobs almost guaranteed, heavies moderate, basics small)
    const dropChance =
      a.kind === "carrier"
        ? 1.0
        : a.kind === "aegis"
          ? 0.88
          : a.kind === "sniper"
            ? 0.36
            : a.kind === "bastion"
              ? 0.32
              : a.kind === "viper"
                ? 0.14
                : a.kind === "scout"
                  ? 0.11
                  : 0.04;

    if (rand() < dropChance) {
      spawnDrop(a.x, a.y, undefined, a.special);
    }

    if (!isBossStage(state.level)) {
      state.kills++;
      if (state.kills >= goal(state.level)) {
        advanceStage();
      }
    }
    sync();
  }

  function onBossKilled(b: Boss) {
    shake = 0.65;
    explode(b.x, b.y, "#ff477e", 75, 0.42);
    explode(b.x - u * 0.08, b.y + u * 0.03, "#ffd44a", 45, 0.35);
    explode(b.x + u * 0.08, b.y - u * 0.03, "#4cf5ff", 45, 0.35);
    addRing(b.x, b.y, u * 0.38, "#ffca3a", 0.65);
    addRing(b.x, b.y, u * 0.26, "#ff3870", 0.5);
    beep(120, 22, 0.85, 0.28, "sawtooth");

    addScore(b.points);
    addFloat(b.x, b.y, `BOSS DEFEATED +${b.points}`, "#ffe45e", 1.35);
    showBanner("BOSS DEFEATED!", "COLLECT AIRDROP LOOT", 2.1, "#ffe45e");

    // Boss drops 3 high-value Airdrop Pods!
    const offsets = [-u * 0.11, 0, u * 0.11];
    const guaranteed: DropKind[] = [
      pickDropKind(true),
      state.upgrades.weapon < 5 ? "weapon" : pickDropKind(true),
      state.upgrades.shield < 3 ? "shield" : state.lives < state.maxLives ? "heal" : pickDropKind(true),
    ];
    for (let i = 0; i < 3; i++) {
      spawnDrop(b.x + offsets[i], b.y + (i === 1 ? -14 : 8), guaranteed[i], true);
    }

    // Clear enemy bullets & minions on boss defeat for fair loot collection
    shots = shots.filter((s) => !s.evil);
    enemies = [];
    boss = null;
    state.kills = 1;
    stageClearDelay = 2.45;
    sync();
  }

  function firePlayerWeapons() {
    const up = state.upgrades;
    const dmg = 1 + (up.damage - 1) * 0.42;
    const vy = -h * 1.28;
    const col =
      up.damage >= 4 ? "#ff9e3d" : up.weapon >= 4 ? "#5ef8ff" : "#00ddff";
    const kind = up.weapon >= 5 ? "hyper" : "normal";
    const rad = u * (up.weapon >= 5 ? 0.0055 : 0.0042);

    beep(920 + up.weapon * 45, 190, 0.1, 0.04);

    if (up.weapon === 1) {
      // Zero state: single forward cannon
      shots.push({ x, y: y - u * 0.032, vx: 0, vy, evil: false, damage: dmg, color: col, radius: rad, kind });
    } else if (up.weapon === 2) {
      // Twin blaster
      for (const side of [-1, 1]) {
        shots.push({ x: x + side * u * 0.02, y: y - u * 0.022, vx: 0, vy, evil: false, damage: dmg, color: col, radius: rad, kind });
      }
    } else if (up.weapon === 3) {
      // Triple spread
      shots.push({ x, y: y - u * 0.032, vx: 0, vy, evil: false, damage: dmg, color: col, radius: rad, kind });
      for (const side of [-1, 1]) {
        shots.push({
          x: x + side * u * 0.02,
          y: y - u * 0.02,
          vx: side * w * 0.14,
          vy: vy * 0.97,
          evil: false,
          damage: dmg * 0.92,
          color: col,
          radius: rad,
          kind,
        });
      }
    } else if (up.weapon === 4) {
      // Quad heavy plasma
      for (const side of [-1, 1]) {
        shots.push({ x: x + side * u * 0.015, y: y - u * 0.028, vx: 0, vy, evil: false, damage: dmg, color: col, radius: rad, kind });
        shots.push({
          x: x + side * u * 0.032,
          y: y - u * 0.015,
          vx: side * w * 0.19,
          vy: vy * 0.95,
          evil: false,
          damage: dmg * 0.9,
          color: col,
          radius: rad,
          kind,
        });
      }
    } else {
      // Lv 5: Hyper 5-Way Nova
      const angles = [-0.24, -0.12, 0, 0.12, 0.24];
      for (const ang of angles) {
        shots.push({
          x: x + Math.sin(ang) * u * 0.04,
          y: y - u * 0.026,
          vx: Math.sin(ang) * h * 1.18,
          vy: -Math.cos(ang) * h * 1.28,
          evil: false,
          damage: dmg * (ang === 0 ? 1.15 : 0.92),
          color: ang === 0 ? "#ffffff" : col,
          radius: rad,
          kind: "hyper",
        });
      }
    }
  }

  function stepBoss(dt: number) {
    if (!boss) return;
    const b = boss;
    b.hitFlash = Math.max(0, b.hitFlash - dt);

    if (b.entering) {
      b.y += dt * h * 0.22;
      if (b.y >= b.targetY) {
        b.y = b.targetY;
        b.entering = false;
      }
      return;
    }

    // Trigger Phase 2 at <= 50% HP
    if (b.phase === 1 && b.hp <= b.maxHp * 0.5) {
      b.phase = 2;
      shake = 0.4;
      addRing(b.x, b.y, u * 0.3, "#ff3058", 0.55);
      showBanner(`${b.name}`, "PHASE 2 // ENRAGED!", 1.8, "#ff4769");
      beep(240, 720, 0.45, 0.18, "sawtooth");
      if (b.kind === "solaris") {
        b.shield = Math.round(b.maxHp * 0.25);
        b.maxShield = Math.max(b.maxShield, b.shield);
      }
      sync();
    }

    const enraged = b.phase === 2;
    const tier = Math.max(1, Math.floor(state.level / 5));

    // Lateral movement (with Solaris dash burst)
    const speedMult = (enraged ? 1.38 : 1) * (b.dashTimer > 0 ? 2.5 : 1);
    b.dashTimer = Math.max(0, b.dashTimer - dt);
    b.x += b.vx * speedMult * dt;
    const margin = u * 0.18;
    if (b.x < margin) {
      b.x = margin;
      b.vx = Math.abs(b.vx);
    } else if (b.x > w - margin) {
      b.x = w - margin;
      b.vx = -Math.abs(b.vx);
    }
    b.y = b.targetY + Math.sin(clock * (enraged ? 2.6 : 1.5)) * h * 0.025;

    // Leviathan railgun telegraph countdown
    if (b.aimTimer > 0) {
      b.aimTimer -= dt;
      if (b.aimTimer <= 0) {
        const speed = h * 0.95;
        shots.push({
          x: b.x,
          y: b.y + u * 0.08,
          vx: Math.sin(b.aimAngle) * speed,
          vy: Math.cos(b.aimAngle) * speed,
          evil: true,
          damage: 1,
          color: "#ff2a9d",
          radius: u * 0.008,
          kind: "rail",
        });
        beep(640, 180, 0.18, 0.12, "sawtooth");
      }
    }

    b.attackTimer -= dt;
    b.specialTimer -= dt;
    const bulletSpeed = h * Math.min(0.62, 0.34 + tier * 0.045);

    if (b.attackTimer <= 0) {
      b.patternIdx = (b.patternIdx + 1) % 3;
      if (b.kind === "dreadnought") {
        b.attackTimer = enraged ? 0.72 : 1.05;
        if (b.patternIdx === 0 || !enraged) {
          // 5-way heavy spread
          const count = enraged ? 7 : 5;
          for (let i = 0; i < count; i++) {
            const ang = ((i - (count - 1) / 2) / (count - 1)) * 1.15;
            shots.push({
              x: b.x,
              y: b.y + u * 0.08,
              vx: Math.sin(ang) * bulletSpeed,
              vy: Math.cos(ang) * bulletSpeed,
              evil: true,
              damage: 1,
              color: "#ff3b5c",
              radius: u * 0.009,
            });
          }
        } else {
          // Spiral barrage
          b.spiralAngle += 0.55;
          for (let i = 0; i < 6; i++) {
            const ang = b.spiralAngle + (i * Math.PI * 2) / 6;
            shots.push({
              x: b.x,
              y: b.y + u * 0.04,
              vx: Math.sin(ang) * bulletSpeed * 0.82,
              vy: Math.cos(ang) * bulletSpeed * 0.82,
              evil: true,
              damage: 1,
              color: "#ff8533",
              radius: u * 0.009,
              kind: "orb",
            });
          }
        }
      } else if (b.kind === "solaris") {
        b.attackTimer = enraged ? 0.65 : 0.95;
        b.spiralAngle += enraged ? 0.42 : 0.3;
        const rays = enraged ? 10 : 6;
        for (let i = 0; i < rays; i++) {
          const ang = b.spiralAngle + (i * Math.PI * 2) / rays;
          shots.push({
            x: b.x,
            y: b.y,
            vx: Math.sin(ang) * bulletSpeed * 0.86,
            vy: Math.cos(ang) * bulletSpeed * 0.86,
            evil: true,
            damage: 1,
            color: i % 2 ? "#ffd84d" : "#3ef2ff",
            radius: u * 0.009,
            kind: "orb",
          });
        }
      } else {
        // Void Leviathan
        b.attackTimer = enraged ? 0.55 : 0.85;
        b.spiralAngle += 0.38;
        for (const side of [-1, 1]) {
          const ang = Math.atan2(x - (b.x + side * u * 0.1), y - b.y) + Math.sin(b.spiralAngle) * 0.22;
          shots.push({
            x: b.x + side * u * 0.1,
            y: b.y + u * 0.06,
            vx: Math.sin(ang) * bulletSpeed * 1.05,
            vy: Math.cos(ang) * bulletSpeed * 1.05,
            evil: true,
            damage: 1,
            color: "#ff2ab8",
            radius: u * 0.009,
          });
        }
      }
    }

    // Boss special skill timer
    if (b.specialTimer <= 0) {
      b.specialTimer = enraged ? 4.2 : 6.0;
      if (b.kind === "dreadnought") {
        // Summons 2 Vipers
        if (enemies.length < 6) {
          enemies.push(createEnemy("viper", state.level, b.x - u * 0.12, b.y + u * 0.06));
          enemies.push(createEnemy("viper", state.level, b.x + u * 0.12, b.y + u * 0.06));
          addFloat(b.x, b.y - u * 0.1, "VIPERS LAUNCHED!", "#ff7744", 0.95);
        }
      } else if (b.kind === "solaris") {
        // Quick lateral dash + aimed burst
        b.dashTimer = 0.7;
        const ang = Math.atan2(x - b.x, y - b.y);
        for (const spread of [-0.2, 0, 0.2]) {
          shots.push({
            x: b.x,
            y: b.y + u * 0.06,
            vx: Math.sin(ang + spread) * bulletSpeed * 1.15,
            vy: Math.cos(ang + spread) * bulletSpeed * 1.15,
            evil: true,
            damage: 1,
            color: "#ffe45e",
            radius: u * 0.01,
            kind: "orb",
          });
        }
      } else {
        // Leviathan railgun snipe + minion pair
        b.aimTimer = 0.75;
        b.aimAngle = Math.atan2(x - b.x, y - b.y);
        if (enemies.length < 5) {
          enemies.push(createEnemy("minion", state.level, b.x - u * 0.12, b.y + u * 0.05));
          enemies.push(createEnemy("minion", state.level, b.x + u * 0.12, b.y + u * 0.05));
        }
      }
    }

    // Collision with player
    if (Math.hypot(x - b.x, y - b.y) < u * 0.15) {
      hitPlayer();
    }
  }

  function step(dt: number) {
    const up = state.upgrades;
    const pressed = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
    const dx = pressed("ArrowRight", "KeyD") - pressed("ArrowLeft", "KeyA");
    const dy = pressed("ArrowDown", "KeyS") - pressed("ArrowUp", "KeyW");
    const prev = x;
    const speedBoost = 1 + (up.firerate - 1) * 0.07;
    const speed = Math.max(w * 0.62, u * 0.83) * speedBoost * dt;

    if (target) {
      x += clamp(target.x - x, -speed * 1.85, speed * 1.85);
      y += clamp(target.y - y, -dt * u * 1.5 * speedBoost, dt * u * 1.5 * speedBoost);
    } else {
      x += dx * speed;
      y += dy * dt * u * 0.78 * speedBoost;
    }
    x = clamp(x, u * 0.056, w - u * 0.056);
    y = clamp(y, h * 0.15, h - u * 0.058);
    tilt += (clamp((x - prev) / Math.max(speed, 1), -1, 1) - tilt) * dt * 10;

    cool -= dt;
    droneCool -= dt;
    missileCool -= dt;
    immune -= dt;
    spawn -= dt;
    banner -= dt;
    shake = Math.max(0, shake - dt);

    // Stage clear loot grace timer after boss defeat
    if (stageClearDelay > 0) {
      stageClearDelay -= dt;
      if (stageClearDelay <= 0) {
        advanceStage();
      }
    }

    const firing = keys.has("Space") || !!target;
    if (firing && cool <= 0) {
      // Zero (0.19s) -> Hero Lv.5 (0.095s)
      cool = Math.max(0.092, 0.19 - (up.firerate - 1) * 0.024);
      firePlayerWeapons();
    }

    // Wingman drones auto-fire
    if (firing && up.drones > 0 && droneCool <= 0) {
      droneCool = Math.max(0.24, 0.42 - (up.firerate - 1) * 0.04);
      const dmg = 0.65 * (1 + (up.damage - 1) * 0.35);
      for (let i = 0; i < up.drones; i++) {
        const side = i === 0 ? -1 : 1;
        shots.push({
          x: x + side * u * 0.082,
          y: y - u * 0.008,
          vx: 0,
          vy: -h * 1.3,
          evil: false,
          damage: dmg,
          color: "#44ff9a",
          radius: u * 0.0036,
          kind: "drone",
        });
      }
    }

    // Homing missiles auto-launch
    if (firing && up.missile > 0 && missileCool <= 0 && (enemies.length > 0 || boss)) {
      missileCool = Math.max(1.05, 1.75 - (up.missile - 1) * 0.25);
      const dmg = 2.2 * (1 + (up.damage - 1) * 0.42);
      const count = up.missile;
      for (let i = 0; i < count; i++) {
        const spread = count === 1 ? 0 : (i / (count - 1) - 0.5) * 0.5;
        shots.push({
          x: x + spread * u * 0.08,
          y: y - u * 0.02,
          vx: Math.sin(spread) * h * 0.55,
          vy: -Math.cos(spread) * h * 0.68,
          evil: false,
          damage: dmg,
          color: "#e26bff",
          radius: u * 0.007,
          kind: "missile",
          homing: true,
          life: 3.5,
        });
      }
      beep(320, 740, 0.14, 0.05, "sawtooth");
    }

    // Spawn enemies on non-boss stages
    const l = state.level;
    if (!isBossStage(l) && stageClearDelay <= 0 && spawn <= 0) {
      const cap = 10 + Math.min(8, l);
      spawn = Math.max(0.32, 1.05 - 0.068 * l) * (0.82 + rand() * 0.34);
      if (enemies.length < cap) {
        enemies.push(createEnemy(pickEnemyKind(l), l));
      }
    }

    // Step Boss
    stepBoss(dt);

    // Step Enemies
    for (const a of enemies) {
      a.hitFlash = Math.max(0, a.hitFlash - dt);
      if (a.blinkGhost) {
        a.blinkGhost.alpha = Math.max(0, a.blinkGhost.alpha - dt * 2.5);
      }

      // Shield regeneration for Aegis
      if (a.maxShield > 0) {
        if (a.shieldRegenDelay > 0) {
          a.shieldRegenDelay -= dt;
        } else if (a.shield < a.maxShield) {
          a.shield = Math.min(a.maxShield, a.shield + a.maxShield * 0.22 * dt);
        }
      }

      if (a.kind === "viper") {
        // Kamikaze lock-on dasher
        if (a.dashState === "approach") {
          a.y += dt * a.speed;
          a.skillTimer -= dt;
          if (a.y > h * 0.16 && a.skillTimer <= 0) {
            a.dashState = "lock";
            a.skillTimer = 0.52;
            a.lockTargetX = x;
            a.lockTargetY = y;
          }
        } else if (a.dashState === "lock") {
          a.y += dt * a.speed * 0.22;
          a.skillTimer -= dt;
          if (a.skillTimer <= 0) {
            a.dashState = "dash";
            const ang = Math.atan2((a.lockTargetX ?? x) - a.x, (a.lockTargetY ?? y) - a.y);
            const dashSpd = h * (0.66 + Math.min(0.28, l * 0.02));
            a.dashVx = Math.sin(ang) * dashSpd;
            a.dashVy = Math.cos(ang) * dashSpd;
            beep(420, 140, 0.16, 0.06, "sawtooth");
          }
        } else {
          a.x += (a.dashVx ?? 0) * dt;
          a.y += (a.dashVy ?? a.speed * 2.5) * dt;
        }
      } else if (a.kind === "sniper") {
        // Holds upper position, telegraphs railgun, then phase-blinks!
        const stopY = a.targetY ?? h * 0.22;
        if (a.y < stopY) {
          a.y += dt * a.speed * 1.4;
        } else {
          a.y += dt * a.speed * 0.18; // very slow drift so it eventually leaves if ignored
        }
        if (a.aimTimer && a.aimTimer > 0) {
          a.aimTimer -= dt;
          if (a.aimTimer <= 0) {
            const ang = a.aimAngle ?? 0;
            const v = h * Math.min(1.05, 0.78 + l * 0.025);
            shots.push({
              x: a.x,
              y: a.y + enemySize(a) * 0.35,
              vx: Math.sin(ang) * v,
              vy: Math.cos(ang) * v,
              evil: true,
              damage: 1,
              color: "#4ef0ff",
              radius: u * 0.006,
              kind: "rail",
            });
            beep(780, 220, 0.15, 0.08, "sawtooth");
            // Phase blink horizontally!
            a.blinkGhost = { x: a.x, y: a.y, alpha: 1 };
            const shift = (rand() < 0.5 ? -1 : 1) * w * (0.14 + rand() * 0.12);
            a.x = clamp(a.x + shift, u * 0.08, w - u * 0.08);
          }
        } else {
          a.fire -= dt;
          if (a.fire <= 0 && a.y >= stopY * 0.8 && a.y < y - u * 0.15) {
            a.fire = Math.max(1.6, 3.1 - l * 0.12);
            a.aimTimer = 0.8;
            a.aimAngle = Math.atan2(x - a.x, y - a.y);
          }
        }
      } else {
        // Standard vertical + sinusoidal weave
        a.y += dt * a.speed;
        const sway = a.kind === "scout" ? 0.115 : a.kind === "minion" ? 0.16 : 0.055;
        a.x = clamp(
          a.x + Math.sin(clock * 2.1 + a.phase) * u * sway * dt,
          u * 0.065,
          w - u * 0.065,
        );

        // Carrier summons minions
        if (a.kind === "carrier") {
          a.skillTimer -= dt;
          if (a.skillTimer <= 0 && a.y > h * 0.06 && a.y < h * 0.65 && enemies.length < 16) {
            a.skillTimer = Math.max(2.6, 4.2 - l * 0.12);
            enemies.push(createEnemy("minion", l, a.x - u * 0.04, a.y + u * 0.03));
            enemies.push(createEnemy("minion", l, a.x + u * 0.04, a.y + u * 0.03));
          }
        }

        // Firing logic per enemy archetype
        a.fire -= dt;
        if (a.fire <= 0 && a.y > h * 0.04 && a.y < y - u * 0.12) {
          const baseV = h * Math.min(0.62, 0.29 + 0.022 * l);
          if (a.kind === "bastion") {
            a.fire = Math.max(1.3, 2.9 - l * 0.12);
            const baseAng = Math.atan2(x - a.x, y - a.y);
            for (const spread of [-0.26, 0, 0.26]) {
              shots.push({
                x: a.x,
                y: a.y + enemySize(a) * 0.3,
                vx: Math.sin(baseAng + spread) * baseV * 0.92,
                vy: Math.cos(baseAng + spread) * baseV * 0.92,
                evil: true,
                damage: 1,
                color: "#3eff9e",
                radius: u * 0.0085,
              });
            }
          } else if (a.kind === "aegis") {
            a.fire = Math.max(1.5, 3.2 - l * 0.12);
            for (let i = 0; i < 6; i++) {
              const ang = (i * Math.PI * 2) / 6 + clock;
              shots.push({
                x: a.x,
                y: a.y,
                vx: Math.sin(ang) * baseV * 0.68,
                vy: Math.cos(ang) * baseV * 0.68,
                evil: true,
                damage: 1,
                color: "#52c8ff",
                radius: u * 0.009,
                kind: "orb",
              });
            }
          } else if (a.kind === "carrier") {
            a.fire = Math.max(1.4, 2.8 - l * 0.12);
            const ang = Math.atan2(x - a.x, y - a.y);
            for (const side of [-1, 1]) {
              shots.push({
                x: a.x + side * u * 0.032,
                y: a.y + u * 0.025,
                vx: Math.sin(ang) * baseV * 0.95,
                vy: Math.cos(ang) * baseV * 0.95,
                evil: true,
                damage: 1,
                color: "#ffd04d",
                radius: u * 0.0085,
              });
            }
          } else {
            // Scout & Minion aimed shot
            a.fire = Math.max(0.95, 3.2 - l * 0.2);
            const ang = Math.atan2(x - a.x, y - a.y);
            shots.push({
              x: a.x,
              y: a.y,
              vx: Math.sin(ang) * baseV,
              vy: Math.cos(ang) * baseV,
              evil: true,
              damage: 1,
              color: "#ff1258",
              radius: u * 0.0085,
            });
          }
        }
      }

      // Collision with player
      if (Math.hypot(x - a.x, y - a.y) < enemySize(a) * 0.38 + u * 0.032) {
        hitPlayer();
        explode(a.x, a.y, "#ff5566", 18, 0.2);
        a.y = h * 2;
      }
    }
    enemies = enemies.filter((a) => a.y < h + u * 0.12 && a.x > -u * 0.2 && a.x < w + u * 0.2);

    // Step Airdrop Pods (with gentle magnetic pull near player!)
    drops = drops.filter((d) => {
      d.life -= dt;
      d.y += d.vy * dt;
      d.x += Math.sin(clock * 3 + d.phase) * u * 0.025 * dt;
      const dist = Math.hypot(x - d.x, y - d.y);
      if (dist < u * 0.18) {
        const pull = (1 - dist / (u * 0.18)) * u * 0.55 * dt;
        d.x += ((x - d.x) / Math.max(1, dist)) * pull;
        d.y += ((y - d.y) / Math.max(1, dist)) * pull;
      }
      if (dist < u * 0.055) {
        applyDrop(d);
        return false;
      }
      return d.y < h + u * 0.06 && d.life > 0;
    });

    // Step Shots (including homing missiles)
    shots = shots.filter((b) => {
      if (b.homing) {
        b.life = (b.life ?? 3) - dt;
        if (b.life <= 0) return false;
        // Find nearest target (boss or enemy)
        let tx: number | null = null;
        let ty: number | null = null;
        let bestD = Infinity;
        if (boss && !boss.entering) {
          bestD = Math.hypot(boss.x - b.x, boss.y - b.y);
          tx = boss.x;
          ty = boss.y;
        }
        for (const a of enemies) {
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < bestD) {
            bestD = d;
            tx = a.x;
            ty = a.y;
          }
        }
        if (tx !== null && ty !== null) {
          const desired = Math.atan2(tx - b.x, ty - b.y);
          const cur = Math.atan2(b.vx, b.vy);
          let diff = desired - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const nextAng = cur + clamp(diff, -dt * 6.5, dt * 6.5);
          const spd = Math.hypot(b.vx, b.vy) * (1 + dt * 0.45);
          const capped = Math.min(h * 1.15, spd);
          b.vx = Math.sin(nextAng) * capped;
          b.vy = Math.cos(nextAng) * capped;
        }
        // Subtle purple trail spark
        if (rand() < 0.45) {
          sparks.push({
            x: b.x,
            y: b.y,
            vx: (rand() - 0.5) * 30,
            vy: (rand() - 0.5) * 30,
            life: 0.18,
            maxLife: 0.18,
            color: "#e26bff",
            size: 2.2,
          });
        }
      }

      b.x += dt * b.vx;
      b.y += dt * b.vy;

      if (b.evil) {
        if (Math.hypot(b.x - x, b.y - y) < u * 0.038) {
          hitPlayer();
          return false;
        }
      } else {
        // Check hit on Boss first
        if (boss && !boss.entering) {
          const bs = u * 0.26;
          if (
            Math.abs(b.x - boss.x) < bs * 0.55 &&
            Math.abs(b.y - boss.y) < bs * 0.4
          ) {
            boss.hitFlash = 0.08;
            if (boss.shield > 0) {
              boss.shield = Math.max(0, boss.shield - b.damage);
              explode(b.x, b.y, "#4cf5ff", 5, 0.1);
            } else {
              boss.hp -= b.damage;
              explode(b.x, b.y, "#ff7898", 5, 0.1);
            }
            if (boss.hp <= 0) {
              onBossKilled(boss);
            } else {
              sync();
            }
            return false;
          }
        }

        // Check hit on Enemies
        const idx = enemies.findIndex((a) => {
          const s = enemySize(a);
          return Math.abs(b.x - a.x) < s * 0.5 && Math.abs(b.y - a.y) < s * 0.38;
        });
        if (idx >= 0) {
          const a = enemies[idx];
          a.hitFlash = 0.09;
          let dmg = b.damage;
          // Bastion reactive armor reduces chip damage slightly
          if (a.kind === "bastion") dmg *= 0.85;

          if (a.shield > 0) {
            a.shield = Math.max(0, a.shield - dmg);
            a.shieldRegenDelay = 3.5;
            explode(b.x, b.y, "#48d8ff", 6, 0.11);
            if (a.shield <= 0) {
              addRing(a.x, a.y, enemySize(a) * 0.85, "#48d8ff", 0.3);
              addFloat(a.x, a.y - 14, "SHIELD BREAK!", "#6ce8ff", 0.9);
            }
          } else {
            a.hp -= dmg;
            a.shieldRegenDelay = 3.5;
            explode(b.x, b.y, a.kind === "bastion" ? "#a8ffd4" : "#ff6ea8", 5, 0.1);
          }

          if (a.hp <= 0) {
            enemies.splice(idx, 1);
            onEnemyKilled(a);
          }
          return false;
        }
      }

      return b.y > -40 && b.y < h + 40 && b.x > -40 && b.x < w + 40;
    });

    // Step Sparks, Floats, Rings
    sparks = sparks.filter((p) => {
      p.life -= dt;
      p.x += dt * p.vx;
      p.y += dt * p.vy;
      return p.life > 0;
    });
    floats = floats.filter((f) => {
      f.life -= dt;
      f.y -= dt * u * 0.065;
      return f.life > 0;
    });
    rings = rings.filter((r) => {
      r.life -= dt;
      const t = 1 - r.life / r.maxLife;
      r.radius = r.maxRadius * (0.15 + 0.85 * t);
      return r.life > 0;
    });
  }

  function ship(cx: number, cy: number, s: number, menu: boolean) {
    c.save();
    c.translate(cx, cy);
    c.rotate(menu ? 0 : tilt * 0.13);
    c.scale(s, s * (menu ? 0.66 : 0.9));
    c.translate(-0.5, -0.44);
    c.globalCompositeOperation = "lighter";
    const boostLen = menu ? 1 : 1 + (state.upgrades.firerate - 1) * 0.12;
    for (const i of [-1, 0, 1]) {
      const a = 0.5 + i * 0.109;
      const b = i ? 0.767 : 0.799;
      const d =
        (menu ? (i ? 0.55 : 0.73) : 0.32 * boostLen) *
        (0.97 + Math.sin(clock * 28) * 0.03);
      c.save();
      c.translate(a, b);
      c.rotate(-i * 0.11);
      for (const [width, color] of [
        [0.083, "#1256ff"],
        [0.035, "#09ceff"],
        [0.014, "#eaffff"],
      ] as const) {
        const g = c.createLinearGradient(0, 0, 0, d);
        g.addColorStop(0, color);
        g.addColorStop(1, "transparent");
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(-width, 0);
        c.lineTo(width, 0);
        c.lineTo(width * 0.22, d);
        c.lineTo(-width * 0.22, d);
        c.fill();
      }
      c.restore();
    }
    c.globalCompositeOperation = "source-over";
    if (hero.complete && hero.naturalWidth > 0) {
      c.drawImage(hero, 0, 0, 1, 1);
    }
    c.restore();
  }

  function paint(dt: number) {
    c.clearRect(0, 0, w, h);
    const menu = state.mode === "menu";

    c.save();
    if (shake > 0 && !menu) {
      const mag = shake * 12;
      c.translate((rand() - 0.5) * mag, (rand() - 0.5) * mag);
    }

    // Starfield
    c.fillStyle = "#ceefff";
    for (const a of stars) {
      a.y += dt * (0.012 + a.z * a.z * (menu ? 0.07 : 0.34));
      if (a.y > 1) {
        a.y = 0;
        a.x = rand();
      }
      c.globalAlpha = 0.22 + a.z * 0.62;
      c.fillRect(a.x * w, a.y * h, 0.6 + a.z, 1 + a.z ** 5 * (menu ? 3 : 10));
    }
    c.globalAlpha = 1;

    if (menu) {
      ship(
        w / 2,
        h * 0.752 + Math.sin(clock * 1.9) * h * 0.005,
        Math.min(h * 0.38, w * 0.68),
        true,
      );
      c.restore();
      return;
    }

    // Shockwave rings
    for (const r of rings) {
      c.save();
      c.globalAlpha = Math.max(0, r.life / r.maxLife);
      c.strokeStyle = r.color;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    // Airdrop pods
    for (const d of drops) {
      drawDrop(c, d, u, clock);
    }

    // Boss
    if (boss) {
      drawBoss(c, boss, u, clock);
    }

    // Enemies
    for (const a of enemies) {
      drawEnemy(c, a, enemySize(a), clock, alien);
    }

    // Shots
    for (const b of shots) {
      drawShot(c, b, u);
    }

    // Sparks
    for (const p of sparks) {
      c.globalAlpha = Math.min(1, (p.life / p.maxLife) * 1.4);
      c.fillStyle = p.color;
      c.fillRect(p.x, p.y, p.size, p.size);
    }
    c.globalAlpha = 1;

    // Player + Shield + Wingman Drones
    if (immune > 0 && Math.floor(immune * 10) % 2) c.globalAlpha = 0.36;
    ship(x, y, u * 0.116, false);
    c.globalAlpha = 1;
    drawPlayerExtras(c, x, y, u, clock, state.upgrades.shield, state.upgrades.drones);

    // Floating score / pickup text
    for (const f of floats) {
      c.save();
      c.globalAlpha = Math.min(1, (f.life / f.maxLife) * 1.6);
      c.fillStyle = f.color;
      c.textAlign = "center";
      c.font = `900 ${Math.round(u * 0.019 * f.scale)}px Orbitron, sans-serif`;
      c.shadowBlur = 8;
      c.shadowColor = "rgba(0,0,0,0.85)";
      c.fillText(f.text, f.x, f.y);
      c.restore();
    }

    // Stage / Boss Banner
    if (banner > 0) {
      c.save();
      c.globalAlpha = Math.min(1, banner * 1.8);
      c.fillStyle = bannerColor;
      c.textAlign = "center";
      c.shadowBlur = 18;
      c.shadowColor = bannerColor;
      c.font = `900 ${Math.round(u * 0.044)}px Orbitron, sans-serif`;
      c.fillText(bannerTitle, w / 2, h * 0.38);
      if (bannerSub) {
        c.fillStyle = "#e6f7ff";
        c.shadowBlur = 10;
        c.font = `700 ${Math.round(u * 0.022)}px Rajdhani, sans-serif`;
        c.fillText(bannerSub, w / 2, h * 0.43);
      }
      c.restore();
    }

    c.restore();
  }

  let last = performance.now();
  let frame = 0;
  function loop(now: number) {
    const dt = Math.min((now - last) / 1000, 0.035);
    last = now;
    const active = state.mode === "playing" || state.mode === "menu";
    if (active) clock += dt;
    if (state.mode === "playing") step(dt);
    paint(active ? dt : 0);
    frame = requestAnimationFrame(loop);
  }
  frame = requestAnimationFrame(loop);

  return {
    start,
    pause,
    menu: () => set("menu"),
    mute: (m: boolean) => {
      sound = !m;
      beep(440, 660, 0.2);
    },
    destroy() {
      cancelAnimationFrame(frame);
      void audio?.close();
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    },
  };
}
