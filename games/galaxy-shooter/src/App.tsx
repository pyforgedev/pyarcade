import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Hand,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  BossKind,
  DropKind,
  EnemyKind,
  engine,
  goal,
  initial,
  isBossStage,
} from "./game";
import { PreviewCanvas } from "./PreviewCanvas";
import heroImg from "./assets/hero.png";
import "@fontsource/orbitron/900.css";
import "@fontsource/orbitron/700.css";
import "@fontsource/rajdhani/600.css";
import "@fontsource/rajdhani/700.css";

const number = (n: number) => String(n).padStart(6, "0");

function Logo() {
  return (
    <h1 aria-label="Galaxy Shooter">
      <svg viewBox="0 0 760 250" aria-hidden="true">
        <defs>
          <linearGradient id="ice" x2="0" y2="1">
            <stop stopColor="white" />
            <stop offset=".5" stopColor="#f7fdff" />
            <stop offset=".56" stopColor="#c4e5ff" />
            <stop offset="1" stopColor="#86bcff" />
          </linearGradient>
          <linearGradient id="pink" x2="0" y2="1">
            <stop stopColor="#ffb5fd" />
            <stop offset=".36" stopColor="#ff60d1" />
            <stop offset=".6" stopColor="#ff2aaf" />
            <stop offset="1" stopColor="#e40793" />
          </linearGradient>
        </defs>
        <g transform="translate(380 120) skewX(-12)">
          {["GALAXY", "SHOOTER"].map((word, i) => (
            <g
              key={word}
              transform={`translate(0 ${i ? 102 : 0})`}
              fontSize={i ? 113 : 145}
              textAnchor="middle"
              strokeLinejoin="round"
            >
              {[
                "#050930",
                i ? "#6f095e" : "#18469b",
                i ? "#ffc0f2" : "#fff",
                `url(#${i ? "pink" : "ice"})`,
              ].map((color, j) => (
                <text
                  key={color}
                  y={[10, 7, 0, 1][j]}
                  stroke={color}
                  fill={color}
                  strokeWidth={[14, 7, 5, 2][j]}
                  textLength={i ? 677 : 680}
                  lengthAdjust="spacingAndGlyphs"
                >
                  {word}
                </text>
              ))}
            </g>
          ))}
        </g>
      </svg>
    </h1>
  );
}

function Instructions() {
  return (
    <footer>
      <div className="keyboard flex items-center">
        <span className="flex gap-1">
          {[ArrowLeft, ArrowUp, ArrowDown, ArrowRight].map((Icon, i) => (
            <kbd key={i}>
              <Icon size={15} strokeWidth={2.5} />
            </kbd>
          ))}
        </span>{" "}
        Move <i />
        <kbd>Space</kbd> Shoot <i />
        <kbd>P</kbd> Pause
      </div>
      <div className="touch items-center gap-2">
        <Hand size={19} /> Drag to move &amp; shoot
      </div>
    </footer>
  );
}

const ENEMY_INTEL: {
  kind: EnemyKind;
  special?: boolean;
  name: string;
  tag: string;
  color: string;
  hp: string;
  pts: string;
  desc: string;
}[] = [
  {
    kind: "scout",
    name: "Raider Scout",
    tag: "Basic",
    color: "#e65cff",
    hp: "HP Rendah",
    pts: "100×",
    desc: "Lincah bergerak zig-zag & menembak plasma tunggal.",
  },
  {
    kind: "viper",
    name: "Crimson Viper",
    tag: "Dasher",
    color: "#ff6b35",
    hp: "HP Tipis",
    pts: "180×",
    desc: "Mengunci posisi pemain lalu menerjang kamikaze super cepat.",
  },
  {
    kind: "bastion",
    name: "Iron Bastion",
    tag: "Tank",
    color: "#3effa0",
    hp: "HP Tebal",
    pts: "300×",
    desc: "Reactive Armor; menembak 3-Way Spread (32% drop Airdrop).",
  },
  {
    kind: "sniper",
    name: "Phantom Sniper",
    tag: "Marksman",
    color: "#4ef0ff",
    hp: "HP Sedang",
    pts: "350×",
    desc: "Bidik laser railgun cepat lalu Phase Blink berpindah posisi.",
  },
  {
    kind: "aegis",
    special: true,
    name: "Aegis Weaver",
    tag: "Special ★",
    color: "#52b8ff",
    hp: "HP + Shield",
    pts: "500×",
    desc: "Shield beregenerasi + tembakan radial. Drop Airdrop 88%!",
  },
  {
    kind: "carrier",
    special: true,
    name: "Hive Carrier",
    tag: "Special ★",
    color: "#ffd04d",
    hp: "HP Sangat Tebal",
    pts: "650×",
    desc: "Memanggil Mini-Drone tempur. Pasti drop Airdrop (100%)!",
  },
];

const BOSS_INTEL: {
  kind: BossKind;
  stage: string;
  name: string;
  pts: string;
  desc: string;
}[] = [
  {
    kind: "dreadnought",
    stage: "Stage 5, 20...",
    name: "Iron Dreadnought",
    pts: "2500×",
    desc: "Spread 5–7 arah, spiral barrage & luncurkan Viper saat Phase 2.",
  },
  {
    kind: "solaris",
    stage: "Stage 10, 25...",
    name: "Solaris Prism",
    pts: "2500×",
    desc: "Radial bullet-hell, dash cepat & regenerasi Boss Shield di Phase 2.",
  },
  {
    kind: "leviathan",
    stage: "Stage 15, 30...",
    name: "Void Leviathan",
    pts: "2500×",
    desc: "Twin sweeping streams, summon minion & railgun snipe mematikan.",
  },
];

const DROP_INTEL: {
  kind: DropKind;
  code: string;
  color: string;
  desc: string;
}[] = [
  { kind: "weapon", code: "WPN", color: "#38f3ff", desc: "Senjata Lv 1–5 (Single → Hyper 5-Way)" },
  { kind: "damage", code: "DMG", color: "#ff7043", desc: "Damage Core (+42% damage/level)" },
  { kind: "firerate", code: "SPD", color: "#ffe44d", desc: "Overclock (fire rate & gerak lebih cepat)" },
  { kind: "shield", code: "SHD", color: "#52a8ff", desc: "Energy Shield (serap hit, maks 3)" },
  { kind: "drone", code: "DRN", color: "#44ff9a", desc: "Wingman Drone auto-tembak (maks 2)" },
  { kind: "missile", code: "MSL", color: "#e26bff", desc: "Homing Missile pelacak musuh (Lv 1–3)" },
  { kind: "heal", code: "HP+", color: "#ff6699", desc: "Hull Repair (+1 nyawa, maks 5)" },
];

function IntelModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="intel-backdrop" onClick={onClose}>
      <div className="intel-panel" onClick={(e) => e.stopPropagation()}>
        <div className="intel-head">
          <h3>FLEET INTEL &amp; ZERO-TO-HERO GUIDE</h3>
          <button className="icon" aria-label="Close intel" onClick={onClose}>
            <X />
          </button>
        </div>

        <div className="intel-scroll">
          <div className="intel-section">
            <h4>Enemy Classes</h4>
            <div className="intel-grid">
              {ENEMY_INTEL.map((e) => (
                <div key={e.name} className="intel-card with-preview">
                  <div className="preview-box">
                    <PreviewCanvas type="enemy" kind={e.kind} special={e.special} size={62} />
                  </div>
                  <div className="intel-body">
                    <div className="intel-row">
                      <strong style={{ color: e.color }}>{e.name}</strong>
                      <span className="intel-pill">{e.tag}</span>
                    </div>
                    <div className="intel-meta">
                      <span>{e.hp}</span>
                      <span>•</span>
                      <span className="pts-val">{e.pts} pts</span>
                    </div>
                    <p>{e.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="intel-section">
            <h4>Boss Encounters (Setiap Kelipatan 5 Stage)</h4>
            <div className="intel-grid cols-3">
              {BOSS_INTEL.map((b) => (
                <div key={b.name} className="intel-card boss-card with-preview boss-preview-layout">
                  <div className="preview-box boss-box">
                    <PreviewCanvas type="boss" kind={b.kind} size={82} />
                  </div>
                  <div className="intel-body">
                    <div className="intel-row">
                      <strong style={{ color: "#ff5c7c" }}>{b.name}</strong>
                      <span className="intel-pill">{b.stage}</span>
                    </div>
                    <div className="intel-meta">
                      <span className="pts-val">{b.pts} pts</span>
                      <span>•</span>
                      <span>Drop 3× Airdrop</span>
                    </div>
                    <p>{b.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="intel-section">
            <h4>Zero-to-Hero Ship &amp; Airdrop Upgrades</h4>
            <div className="hero-banner">
              <img src={heroImg} alt="Player Starfighter" className="hero-preview-img" />
              <div>
                <strong>STARFIGHTER EVOLUTION</strong>
                <p>
                  Mulai dari <b>Single Cannon Lv.1</b> (Zero) — tangkap Airdrop dari Mob Spesial &amp; Boss untuk berevolusi menjadi <b>Hyper 5-Way Nova + 2 Wingman Drone + Homing Missile + Triple Shield</b> (Hero).
                </p>
              </div>
            </div>
            <div className="drop-list">
              {DROP_INTEL.map((d) => (
                <div key={d.code} className="drop-chip">
                  <div className="drop-preview-wrap">
                    <PreviewCanvas type="drop" kind={d.kind} size={46} />
                  </div>
                  <div className="drop-text">
                    <strong style={{ color: d.color }}>{d.code}</strong>
                    <em>{d.desc}</em>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<ReturnType<typeof engine> | null>(null);
  const [stats, setStats] = useState(initial);
  const [muted, mute] = useState(false);
  const [full, setFull] = useState(false);
  const [showIntel, setShowIntel] = useState(false);

  const { mode, score, best, lives, level, kills, upgrades, boss } = stats;
  const menu = mode === "menu";
  const paused = mode === "paused";
  const bossStage = isBossStage(level);

  useEffect(() => {
    const g = engine(canvas.current!, setStats);
    game.current = g;
    const change = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", change);
    return () => {
      g.destroy();
      document.removeEventListener("fullscreenchange", change);
    };
  }, []);

  const play = () => {
    setShowIntel(false);
    game.current?.start();
  };

  const heroPower =
    upgrades.weapon +
    upgrades.damage +
    upgrades.firerate +
    upgrades.drones * 2 +
    upgrades.missile * 2 -
    2;

  return (
    <main className={"relative overflow-hidden select-none " + mode}>
      <canvas
        ref={canvas}
        className="absolute inset-0 w-full h-full"
        aria-label="Galaxy Shooter playfield"
      />

      {menu && (
        <section className="splash">
          <Logo />
          <div className="launch">
            <button className="primary" onClick={play}>
              <Play fill="currentColor" />
              Start Game
            </button>
          </div>
          <button
            className="intel-trigger"
            onClick={() => setShowIntel(true)}
          >
            <BookOpen size={17} /> Fleet Intel &amp; Upgrades
          </button>
        </section>
      )}

      {!menu && mode !== "playing" && (
        <div className="overlay absolute inset-0 flex flex-col justify-center items-center">
          <h2>{paused ? "Paused" : "Game Over"}</h2>
          <p>
            Stage {level} &nbsp; • &nbsp; Score {number(score)}
          </p>
          {!paused && (
            <div className="over-summary">
              <span>WPN Lv.{upgrades.weapon}</span>
              <span>DMG Lv.{upgrades.damage}</span>
              <span>SPD Lv.{upgrades.firerate}</span>
              <span>DRN {upgrades.drones}/2</span>
              <span>MSL Lv.{upgrades.missile}</span>
              <span>POWER {heroPower}</span>
            </div>
          )}
          <button
            className="primary"
            onClick={paused ? () => game.current?.pause() : play}
          >
            {paused ? <Play fill="currentColor" /> : <RotateCcw />}
            {paused ? "Resume" : "Play Again"}
          </button>
          <div className="flex gap-6 items-center">
            <button className="back" onClick={() => setShowIntel(true)}>
              Fleet Intel
            </button>
            <button className="back" onClick={() => game.current?.menu()}>
              Main menu
            </button>
          </div>
        </div>
      )}

      <header className="absolute flex items-start justify-between pointer-events-none">
        <div className="flex items-center gap-3">
          {menu && <Trophy className="trophy" />}
          <div className="counter">
            <span>{menu ? "Best Score" : "Score"}</span>
            {number(menu ? best : score)}
          </div>
        </div>

        {!menu && (
          <div className="level">
            <div className="stage-label">
              {bossStage ? (
                <span className="boss-tag">
                  <Skull size={14} /> BOSS STAGE {String(level).padStart(2, "0")}
                </span>
              ) : (
                <>STAGE {String(level).padStart(2, "0")}</>
              )}
            </div>

            {boss ? (
              <div className="boss-bar-wrap">
                <div className="boss-name-row">
                  <span>{boss.name}</span>
                  {boss.phase === 2 && <em className="enraged-badge">PHASE 2</em>}
                </div>
                <div className="boss-track">
                  <div
                    className="boss-fill"
                    style={{ width: `${(100 * boss.hp) / Math.max(1, boss.maxHp)}%` }}
                  />
                </div>
                {boss.maxShield > 0 && boss.shield > 0 && (
                  <div className="boss-shield-track">
                    <div
                      style={{
                        width: `${(100 * boss.shield) / Math.max(1, boss.maxShield)}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="track">
                <div style={{ width: `${Math.min(100, (100 * kills) / goal(level))}%` }} />
              </div>
            )}

            <div className="flex justify-center items-center gap-1.5 mt-2">
              {Array.from({ length: lives }, (_, i) => (
                <img key={i} width="20" src={heroImg} alt="Life" />
              ))}
              {upgrades.shield > 0 && (
                <span className="shield-pips" title="Active Energy Shields">
                  {Array.from({ length: upgrades.shield }, (_, i) => (
                    <Shield key={i} size={15} fill="#48d8ff" color="#9ef2ff" />
                  ))}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="flex gap-2.5 pointer-events-auto">
          {mode === "playing" && (
            <button
              className="icon"
              aria-label="Pause"
              onClick={() => game.current?.pause()}
            >
              <Pause fill="currentColor" />
            </button>
          )}
          <button
            className="icon"
            aria-label={muted ? "Enable audio" : "Mute audio"}
            onClick={() => {
              game.current?.mute(!muted);
              mute(!muted);
            }}
          >
            {muted ? <VolumeX /> : <Volume2 />}
          </button>
          {document.fullscreenEnabled && (
            <button
              className="icon fullscreen"
              aria-label="Toggle fullscreen"
              onClick={() => {
                void (
                  full
                    ? document.exitFullscreen()
                    : document.documentElement.requestFullscreen()
                ).catch(() => {});
              }}
            >
              {full ? <Minimize /> : <Maximize />}
            </button>
          )}
        </div>
      </header>

      {/* Zero-to-Hero Upgrade HUD during gameplay */}
      {!menu && (
        <aside className="upgrade-hud pointer-events-none" aria-label="Ship upgrades">
          <div className="up-pill" style={{ borderColor: "#38f3ff66" }}>
            <span style={{ color: "#38f3ff" }}>WPN</span>
            <b>{upgrades.weapon}/5</b>
          </div>
          <div className="up-pill" style={{ borderColor: "#ff704366" }}>
            <span style={{ color: "#ff7043" }}>DMG</span>
            <b>{upgrades.damage}/5</b>
          </div>
          <div className="up-pill" style={{ borderColor: "#ffe44d66" }}>
            <span style={{ color: "#ffe44d" }}>SPD</span>
            <b>{upgrades.firerate}/5</b>
          </div>
          <div className="up-pill" style={{ borderColor: "#44ff9a66" }}>
            <span style={{ color: "#44ff9a" }}>DRN</span>
            <b>{upgrades.drones}/2</b>
          </div>
          <div className="up-pill" style={{ borderColor: "#e26bff66" }}>
            <span style={{ color: "#e26bff" }}>MSL</span>
            <b>{upgrades.missile}/3</b>
          </div>
        </aside>
      )}

      {(menu || paused) && <Instructions />}
      {showIntel && <IntelModal onClose={() => setShowIntel(false)} />}
    </main>
  );
}
