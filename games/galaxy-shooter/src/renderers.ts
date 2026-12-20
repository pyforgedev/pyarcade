import { Boss, DROP_META, Drop, Enemy, Shot } from "./types";

export function drawEnemy(
  c: CanvasRenderingContext2D,
  a: Enemy,
  s: number,
  clock: number,
  alienImg: HTMLImageElement,
) {
  // Draw blink afterimage for Sniper
  if (a.blinkGhost && a.blinkGhost.alpha > 0.02) {
    c.save();
    c.globalAlpha = a.blinkGhost.alpha * 0.45;
    c.translate(a.blinkGhost.x, a.blinkGhost.y);
    drawSniperBody(c, s, clock, false);
    c.restore();
  }

  // Sniper / Viper telegraph laser line
  if (a.kind === "sniper" && a.aimTimer && a.aimTimer > 0 && a.aimAngle !== undefined) {
    c.save();
    const pulse = 0.4 + 0.6 * Math.abs(Math.sin(clock * 28));
    c.strokeStyle = `rgba(60, 240, 255, ${pulse * 0.75})`;
    c.lineWidth = 2;
    c.setLineDash([8, 6]);
    c.beginPath();
    c.moveTo(a.x, a.y + s * 0.35);
    c.lineTo(
      a.x + Math.sin(a.aimAngle) * 1400,
      a.y + Math.cos(a.aimAngle) * 1400,
    );
    c.stroke();
    c.restore();
  }
  if (
    a.kind === "viper" &&
    a.dashState === "lock" &&
    a.lockTargetX !== undefined &&
    a.lockTargetY !== undefined
  ) {
    c.save();
    const pulse = 0.45 + 0.55 * Math.abs(Math.sin(clock * 32));
    c.strokeStyle = `rgba(255, 75, 45, ${pulse * 0.8})`;
    c.lineWidth = 2;
    c.setLineDash([6, 6]);
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(a.lockTargetX, a.lockTargetY);
    c.stroke();
    c.restore();
  }

  c.save();
  c.translate(a.x, a.y);

  // Special elite golden halo behind special mobs
  if (a.special) {
    c.save();
    c.rotate(clock * 1.4);
    c.strokeStyle = "rgba(255, 212, 74, 0.58)";
    c.lineWidth = 2;
    c.setLineDash([6, 5]);
    c.beginPath();
    c.arc(0, 0, s * 0.62, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  const flash = a.hitFlash > 0;

  switch (a.kind) {
    case "scout": {
      if (alienImg.complete && alienImg.naturalWidth > 0) {
        c.drawImage(
          alienImg,
          33,
          8,
          318,
          201,
          -s / 2,
          -s * 0.316,
          s,
          s * 0.632,
        );
      } else {
        drawFallbackScout(c, s);
      }
      if (flash) {
        c.globalCompositeOperation = "lighter";
        c.fillStyle = "rgba(255, 255, 255, 0.5)";
        c.beginPath();
        c.ellipse(0, 0, s * 0.42, s * 0.25, 0, 0, Math.PI * 2);
        c.fill();
      }
      break;
    }
    case "viper":
      drawViperBody(c, s, clock, flash, a.dashState === "dash");
      break;
    case "bastion":
      drawBastionBody(c, s, clock, flash);
      break;
    case "sniper":
      drawSniperBody(c, s, clock, flash);
      break;
    case "aegis":
      drawAegisBody(c, s, clock, flash, a.shield > 0);
      break;
    case "carrier":
      drawCarrierBody(c, s, clock, flash);
      break;
    case "minion":
      drawMinionBody(c, s, clock, flash);
      break;
  }

  // Mini HP / Shield bar for damaged or multi-HP enemies
  if (a.maxHp > 2 || a.maxShield > 0) {
    const bw = s * 0.82;
    const bh = 4;
    const by = -s * 0.52;
    c.fillStyle = "rgba(4, 10, 28, 0.78)";
    c.fillRect(-bw / 2 - 1, by - 1, bw + 2, bh + 2);
    const hpRatio = Math.max(0, a.hp / a.maxHp);
    c.fillStyle = a.special ? "#ffca3a" : "#ff406c";
    c.fillRect(-bw / 2, by, bw * hpRatio, bh);
    if (a.maxShield > 0 && a.shield > 0) {
      const shRatio = Math.max(0, a.shield / a.maxShield);
      c.fillStyle = "#38d8ff";
      c.fillRect(-bw / 2, by - 4, bw * shRatio, 3);
    }
  }

  c.restore();
}

function drawFallbackScout(c: CanvasRenderingContext2D, s: number) {
  c.fillStyle = "#9132d6";
  c.beginPath();
  c.moveTo(0, s * 0.36);
  c.lineTo(s * 0.48, -s * 0.28);
  c.lineTo(0, -s * 0.14);
  c.lineTo(-s * 0.48, -s * 0.28);
  c.closePath();
  c.fill();
}

function drawViperBody(
  c: CanvasRenderingContext2D,
  s: number,
  clock: number,
  flash: boolean,
  dashing: boolean,
) {
  // Fiery twin thruster trails
  const flameLen = s * (dashing ? 0.65 : 0.34) * (0.9 + Math.sin(clock * 35) * 0.12);
  for (const side of [-0.16, 0.16]) {
    const g = c.createLinearGradient(0, -s * 0.25, 0, -s * 0.25 - flameLen);
    g.addColorStop(0, "#fff29e");
    g.addColorStop(0.45, "#ff6820");
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(s * side - s * 0.06, -s * 0.22);
    c.lineTo(s * side + s * 0.06, -s * 0.22);
    c.lineTo(s * side, -s * 0.22 - flameLen);
    c.closePath();
    c.fill();
  }

  // Swept razor-sharp delta wings
  const grad = c.createLinearGradient(0, -s * 0.36, 0, s * 0.44);
  grad.addColorStop(0, flash ? "#ffffff" : "#ff9b3d");
  grad.addColorStop(0.5, flash ? "#ffe3c2" : "#e3242b");
  grad.addColorStop(1, flash ? "#ffffff" : "#6b0816");
  c.fillStyle = grad;
  c.strokeStyle = "#ffb870";
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(0, s * 0.46); // needle nose pointing down
  c.lineTo(s * 0.44, -s * 0.32);
  c.lineTo(s * 0.16, -s * 0.18);
  c.lineTo(0, -s * 0.36);
  c.lineTo(-s * 0.16, -s * 0.18);
  c.lineTo(-s * 0.44, -s * 0.32);
  c.closePath();
  c.fill();
  c.stroke();

  // Inner cockpit visor
  c.fillStyle = dashing ? "#fff6b0" : "#ffea55";
  c.beginPath();
  c.moveTo(0, s * 0.2);
  c.lineTo(s * 0.1, -s * 0.04);
  c.lineTo(0, -s * 0.14);
  c.lineTo(-s * 0.1, -s * 0.04);
  c.closePath();
  c.fill();
}

function drawBastionBody(
  c: CanvasRenderingContext2D,
  s: number,
  clock: number,
  flash: boolean,
) {
  // Heavy gunmetal + emerald armored hull
  const hull = c.createLinearGradient(-s * 0.5, -s * 0.4, s * 0.5, s * 0.4);
  hull.addColorStop(0, flash ? "#ffffff" : "#3a5450");
  hull.addColorStop(0.5, flash ? "#d6ffef" : "#1c3330");
  hull.addColorStop(1, flash ? "#ffffff" : "#0e1d1c");
  c.fillStyle = hull;
  c.strokeStyle = "#48f5a8";
  c.lineWidth = 1.8;

  // Hexagonal heavy chassis
  c.beginPath();
  c.moveTo(-s * 0.34, -s * 0.36);
  c.lineTo(s * 0.34, -s * 0.36);
  c.lineTo(s * 0.5, -s * 0.05);
  c.lineTo(s * 0.38, s * 0.32);
  c.lineTo(0, s * 0.42);
  c.lineTo(-s * 0.38, s * 0.32);
  c.lineTo(-s * 0.5, -s * 0.05);
  c.closePath();
  c.fill();
  c.stroke();

  // Twin shoulder cannon barrels
  c.fillStyle = flash ? "#fff" : "#5e7f7a";
  for (const side of [-1, 1]) {
    c.fillRect(side * s * 0.3 - s * 0.055, s * 0.15, s * 0.11, s * 0.28);
    c.fillStyle = "#5cffb0";
    c.fillRect(side * s * 0.3 - s * 0.03, s * 0.38, s * 0.06, s * 0.07);
    c.fillStyle = flash ? "#fff" : "#5e7f7a";
  }

  // Armor plates
  c.strokeStyle = "rgba(92, 255, 176, 0.45)";
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(-s * 0.32, -s * 0.12);
  c.lineTo(s * 0.32, -s * 0.12);
  c.moveTo(-s * 0.24, s * 0.14);
  c.lineTo(s * 0.24, s * 0.14);
  c.stroke();

  // Pulsing emerald reactor core
  const pulse = 0.85 + Math.sin(clock * 8) * 0.15;
  c.fillStyle = "#32ff96";
  c.shadowBlur = 12;
  c.shadowColor = "#00ff80";
  c.beginPath();
  c.arc(0, 0, s * 0.13 * pulse, 0, Math.PI * 2);
  c.fill();
  c.shadowBlur = 0;
  c.fillStyle = "#e6fff4";
  c.beginPath();
  c.arc(0, 0, s * 0.055, 0, Math.PI * 2);
  c.fill();
}

function drawSniperBody(
  c: CanvasRenderingContext2D,
  s: number,
  clock: number,
  flash: boolean,
) {
  // Twin swept cyan-indigo wings
  const grad = c.createLinearGradient(0, -s * 0.4, 0, s * 0.5);
  grad.addColorStop(0, flash ? "#fff" : "#1c2b6b");
  grad.addColorStop(0.6, flash ? "#d6f7ff" : "#2f57a8");
  grad.addColorStop(1, flash ? "#fff" : "#62e8ff");
  c.fillStyle = grad;
  c.strokeStyle = "#7cf2ff";
  c.lineWidth = 1.4;

  // Outer wing blades
  c.beginPath();
  c.moveTo(0, -s * 0.42);
  c.lineTo(s * 0.46, -s * 0.12);
  c.lineTo(s * 0.34, s * 0.18);
  c.lineTo(s * 0.12, 0);
  c.lineTo(0, s * 0.24);
  c.lineTo(-s * 0.12, 0);
  c.lineTo(-s * 0.34, s * 0.18);
  c.lineTo(-s * 0.46, -s * 0.12);
  c.closePath();
  c.fill();
  c.stroke();

  // Long central railgun barrel
  c.fillStyle = flash ? "#fff" : "#141f4a";
  c.fillRect(-s * 0.06, -s * 0.2, s * 0.12, s * 0.72);
  c.strokeStyle = "#4ff4ff";
  c.strokeRect(-s * 0.06, -s * 0.2, s * 0.12, s * 0.72);

  // Glowing railgun energy strip
  const glow = 0.7 + 0.3 * Math.sin(clock * 14);
  c.fillStyle = `rgba(90, 245, 255, ${glow})`;
  c.fillRect(-s * 0.022, -s * 0.12, s * 0.044, s * 0.62);
}

function drawAegisBody(
  c: CanvasRenderingContext2D,
  s: number,
  clock: number,
  flash: boolean,
  hasShield: boolean,
) {
  // Rotating crystal diamond core + outer ring
  const grad = c.createRadialGradient(0, 0, s * 0.05, 0, 0, s * 0.4);
  grad.addColorStop(0, flash ? "#ffffff" : "#80e8ff");
  grad.addColorStop(0.5, flash ? "#e8f8ff" : "#1e5ec7");
  grad.addColorStop(1, flash ? "#ffffff" : "#0d2252");

  c.fillStyle = grad;
  c.strokeStyle = "#ffd559";
  c.lineWidth = 2;

  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3 + clock * 0.7;
    const rx = Math.cos(ang) * s * 0.36;
    const ry = Math.sin(ang) * s * 0.36;
    if (i === 0) c.moveTo(rx, ry);
    else c.lineTo(rx, ry);
  }
  c.closePath();
  c.fill();
  c.stroke();

  // Inner golden star core
  c.fillStyle = "#ffe57f";
  c.beginPath();
  c.arc(0, 0, s * 0.13, 0, Math.PI * 2);
  c.fill();

  // Active energy shield bubble
  if (hasShield) {
    c.save();
    c.rotate(-clock * 1.5);
    c.strokeStyle = "rgba(72, 224, 255, 0.9)";
    c.fillStyle = "rgba(46, 175, 255, 0.18)";
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(0, 0, s * 0.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  }
}

function drawCarrierBody(
  c: CanvasRenderingContext2D,
  s: number,
  clock: number,
  flash: boolean,
) {
  // Wide twin-hull obsidian & gold mothership
  const hull = c.createLinearGradient(0, -s * 0.38, 0, s * 0.38);
  hull.addColorStop(0, flash ? "#fff" : "#382c1e");
  hull.addColorStop(0.5, flash ? "#fff6d6" : "#1e1a26");
  hull.addColorStop(1, flash ? "#fff" : "#4f3a19");

  c.fillStyle = hull;
  c.strokeStyle = "#ffc845";
  c.lineWidth = 2;

  c.beginPath();
  c.moveTo(-s * 0.54, -s * 0.24);
  c.lineTo(-s * 0.22, -s * 0.38);
  c.lineTo(s * 0.22, -s * 0.38);
  c.lineTo(s * 0.54, -s * 0.24);
  c.lineTo(s * 0.48, s * 0.28);
  c.lineTo(s * 0.2, s * 0.18);
  c.lineTo(s * 0.14, s * 0.36);
  c.lineTo(-s * 0.14, s * 0.36);
  c.lineTo(-s * 0.2, s * 0.18);
  c.lineTo(-s * 0.48, s * 0.28);
  c.closePath();
  c.fill();
  c.stroke();

  // Launch bay glowing strip
  const pulse = 0.65 + 0.35 * Math.sin(clock * 10);
  c.fillStyle = `rgba(255, 200, 50, ${pulse})`;
  c.fillRect(-s * 0.12, s * 0.22, s * 0.24, s * 0.12);

  // Twin gold wing beacons
  c.fillStyle = "#ffdf6b";
  for (const side of [-1, 1]) {
    c.beginPath();
    c.arc(side * s * 0.34, 0, s * 0.08, 0, Math.PI * 2);
    c.fill();
  }
}

function drawMinionBody(
  c: CanvasRenderingContext2D,
  s: number,
  clock: number,
  flash: boolean,
) {
  c.save();
  c.rotate(clock * 4);
  c.fillStyle = flash ? "#fff" : "#ffb830";
  c.strokeStyle = "#fff1a8";
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(0, -s * 0.38);
  c.lineTo(s * 0.34, 0);
  c.lineTo(0, s * 0.38);
  c.lineTo(-s * 0.34, 0);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}

export function drawBoss(
  c: CanvasRenderingContext2D,
  b: Boss,
  u: number,
  clock: number,
) {
  const s = u * 0.26;
  const flash = b.hitFlash > 0;
  const enraged = b.phase === 2;

  // Leviathan railgun telegraph line
  if (b.aimTimer > 0) {
    c.save();
    const pulse = 0.5 + 0.5 * Math.abs(Math.sin(clock * 32));
    c.strokeStyle = `rgba(255, 50, 140, ${pulse * 0.85})`;
    c.lineWidth = 3;
    c.setLineDash([10, 6]);
    c.beginPath();
    c.moveTo(b.x, b.y + s * 0.32);
    c.lineTo(
      b.x + Math.sin(b.aimAngle) * 1600,
      b.y + Math.cos(b.aimAngle) * 1600,
    );
    c.stroke();
    c.restore();
  }

  c.save();
  c.translate(b.x, b.y);

  // Enraged aura ring
  if (enraged) {
    c.save();
    c.rotate(clock * 1.8);
    c.strokeStyle = "rgba(255, 56, 92, 0.55)";
    c.lineWidth = 3;
    c.setLineDash([14, 8]);
    c.beginPath();
    c.arc(0, 0, s * 0.68, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  if (b.kind === "dreadnought") {
    // IRON DREADNOUGHT — Colossal red & gunmetal battleship
    const hull = c.createLinearGradient(0, -s * 0.45, 0, s * 0.45);
    hull.addColorStop(0, flash ? "#fff" : "#441724");
    hull.addColorStop(0.5, flash ? "#ffd6de" : "#221b2c");
    hull.addColorStop(1, flash ? "#fff" : "#691426");
    c.fillStyle = hull;
    c.strokeStyle = enraged ? "#ff526c" : "#ff8866";
    c.lineWidth = 2.6;

    c.beginPath();
    c.moveTo(0, -s * 0.44);
    c.lineTo(s * 0.36, -s * 0.36);
    c.lineTo(s * 0.66, -s * 0.1);
    c.lineTo(s * 0.58, s * 0.24);
    c.lineTo(s * 0.3, s * 0.2);
    c.lineTo(s * 0.2, s * 0.44);
    c.lineTo(0, s * 0.34);
    c.lineTo(-s * 0.2, s * 0.44);
    c.lineTo(-s * 0.3, s * 0.2);
    c.lineTo(-s * 0.58, s * 0.24);
    c.lineTo(-s * 0.66, -s * 0.1);
    c.lineTo(-s * 0.36, -s * 0.36);
    c.closePath();
    c.fill();
    c.stroke();

    // Twin heavy cannon turrets
    c.fillStyle = flash ? "#fff" : "#5e3342";
    for (const side of [-1, 1]) {
      c.fillRect(side * s * 0.4 - s * 0.06, s * 0.06, s * 0.12, s * 0.32);
      c.fillStyle = "#ff4455";
      c.fillRect(side * s * 0.4 - s * 0.03, s * 0.32, s * 0.06, s * 0.08);
      c.fillStyle = flash ? "#fff" : "#5e3342";
    }

    // Glowing furnace core
    const p = 0.88 + Math.sin(clock * 10) * 0.12;
    c.shadowBlur = 22;
    c.shadowColor = "#ff2244";
    c.fillStyle = enraged ? "#ff1744" : "#ff5a36";
    c.beginPath();
    c.arc(0, 0, s * 0.17 * p, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = "#fff1e6";
    c.beginPath();
    c.arc(0, 0, s * 0.075, 0, Math.PI * 2);
    c.fill();
  } else if (b.kind === "solaris") {
    // SOLARIS PRISM — Golden-cyan geometric celestial core with rotating rings
    c.save();
    c.rotate(clock * (enraged ? 1.8 : 0.9));
    c.strokeStyle = "#ffd954";
    c.lineWidth = 3;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? s * 0.58 : s * 0.42;
      const rx = Math.cos(ang) * rad;
      const ry = Math.sin(ang) * rad;
      if (i === 0) c.moveTo(rx, ry);
      else c.lineTo(rx, ry);
    }
    c.closePath();
    c.fillStyle = flash ? "#ffffff" : "rgba(26, 46, 84, 0.92)";
    c.fill();
    c.stroke();
    c.restore();

    c.save();
    c.rotate(-clock * 1.4);
    c.strokeStyle = "#3ef2ff";
    c.lineWidth = 2.2;
    c.strokeRect(-s * 0.28, -s * 0.28, s * 0.56, s * 0.56);
    c.restore();

    // Radiant prism core
    const p = 0.88 + Math.sin(clock * 12) * 0.12;
    c.shadowBlur = 24;
    c.shadowColor = enraged ? "#ffaa00" : "#00eeff";
    c.fillStyle = enraged ? "#ffcc33" : "#4cf5ff";
    c.beginPath();
    c.arc(0, 0, s * 0.19 * p, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.arc(0, 0, s * 0.09, 0, Math.PI * 2);
    c.fill();
  } else {
    // VOID LEVIATHAN — Colossal biomechanical violet-crimson flagship with scythe mandibles
    const hull = c.createLinearGradient(0, -s * 0.45, 0, s * 0.48);
    hull.addColorStop(0, flash ? "#fff" : "#3b1059");
    hull.addColorStop(0.5, flash ? "#f3d6ff" : "#1c082e");
    hull.addColorStop(1, flash ? "#fff" : "#780b49");
    c.fillStyle = hull;
    c.strokeStyle = "#ff44cc";
    c.lineWidth = 2.6;

    // Curved scythe wings
    c.beginPath();
    c.moveTo(0, -s * 0.45);
    c.quadraticCurveTo(s * 0.62, -s * 0.35, s * 0.68, s * 0.28);
    c.quadraticCurveTo(s * 0.42, s * 0.05, s * 0.24, s * 0.36);
    c.lineTo(0, s * 0.48);
    c.lineTo(-s * 0.24, s * 0.36);
    c.quadraticCurveTo(-s * 0.42, s * 0.05, -s * 0.68, s * 0.28);
    c.quadraticCurveTo(-s * 0.62, -s * 0.35, 0, -s * 0.45);
    c.closePath();
    c.fill();
    c.stroke();

    // Glowing abyssal eye
    const p = 0.9 + Math.sin(clock * 14) * 0.1;
    c.shadowBlur = 24;
    c.shadowColor = "#ff007f";
    c.fillStyle = "#ff1476";
    c.beginPath();
    c.ellipse(0, 0, s * 0.16 * p, s * 0.21 * p, 0, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = "#ffe6f5";
    c.beginPath();
    c.ellipse(0, 0, s * 0.05, s * 0.13, 0, 0, Math.PI * 2);
    c.fill();
  }

  // Boss temporary energy shield bubble (e.g. Solaris Phase 2)
  if (b.shield > 0) {
    c.save();
    c.strokeStyle = "rgba(80, 232, 255, 0.92)";
    c.fillStyle = "rgba(40, 180, 255, 0.16)";
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(0, 0, s * 0.64, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  }

  c.restore();
}

export function drawDrop(
  c: CanvasRenderingContext2D,
  d: Drop,
  u: number,
  clock: number,
) {
  const meta = DROP_META[d.kind];
  const r = u * 0.024;
  const bob = Math.sin(clock * 5 + d.phase) * 3;

  c.save();
  c.translate(d.x, d.y + bob);

  // Energy parachute canopy above pod
  c.strokeStyle = meta.color;
  c.lineWidth = 1.4;
  c.globalAlpha = 0.72;
  c.beginPath();
  c.arc(0, -r * 1.1, r * 1.05, Math.PI, 0);
  c.stroke();
  c.beginPath();
  c.moveTo(-r * 0.95, -r * 1.05);
  c.lineTo(-r * 0.45, -r * 0.35);
  c.moveTo(r * 0.95, -r * 1.05);
  c.lineTo(r * 0.45, -r * 0.35);
  c.stroke();
  c.globalAlpha = 1;

  // Outer pulsing aura
  const pulse = 0.85 + 0.15 * Math.sin(clock * 9 + d.phase);
  c.shadowBlur = 16;
  c.shadowColor = meta.glow;

  // Octagonal supply crate
  c.fillStyle = "rgba(7, 16, 40, 0.92)";
  c.strokeStyle = meta.color;
  c.lineWidth = 2.2;
  c.beginPath();
  c.arc(0, 0, r * pulse, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.shadowBlur = 0;

  // Crisp 3-letter badge inside pod
  c.fillStyle = meta.color;
  c.font = `900 ${Math.max(9, Math.round(r * 0.64))}px Orbitron, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(meta.code, 0, 1);

  c.restore();
}

export function drawShot(c: CanvasRenderingContext2D, b: Shot, u: number) {
  c.save();
  c.translate(b.x, b.y);
  c.rotate(Math.atan2(-b.vx, b.vy));
  c.shadowBlur = b.kind === "rail" || b.kind === "hyper" ? 16 : 11;
  c.shadowColor = c.fillStyle = b.color;

  if (b.kind === "rail") {
    c.beginPath();
    c.ellipse(0, 0, u * 0.0055, u * 0.036, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#ffffff";
    c.fillRect(-1.5, -u * 0.028, 3, u * 0.056);
  } else if (b.kind === "orb") {
    c.beginPath();
    c.arc(0, 0, u * 0.011, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.arc(0, 0, u * 0.0045, 0, Math.PI * 2);
    c.fill();
  } else if (b.kind === "missile") {
    // Sleek homing rocket
    c.beginPath();
    c.moveTo(0, -u * 0.018);
    c.lineTo(u * 0.007, u * 0.01);
    c.lineTo(0, u * 0.004);
    c.lineTo(-u * 0.007, u * 0.01);
    c.closePath();
    c.fill();
    c.fillStyle = "#fff";
    c.fillRect(-1.2, -u * 0.01, 2.4, u * 0.014);
  } else {
    c.beginPath();
    c.ellipse(0, 0, b.radius, u * (b.kind === "hyper" ? 0.02 : 0.015), 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "white";
    c.fillRect(-1, -u * 0.01, 2, u * 0.02);
  }
  c.restore();
}

export function drawPlayerExtras(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  u: number,
  clock: number,
  shield: number,
  drones: number,
) {
  // Energy Shield bubble around player
  if (shield > 0) {
    c.save();
    c.translate(x, y);
    const pulse = 1 + Math.sin(clock * 6) * 0.035;
    c.strokeStyle =
      shield >= 3 ? "#80f8ff" : shield === 2 ? "#42c8ff" : "rgba(70, 185, 255, 0.85)";
    c.fillStyle = "rgba(32, 160, 255, 0.11)";
    c.lineWidth = 1.6 + shield * 0.7;
    c.shadowBlur = 12;
    c.shadowColor = "#00c8ff";
    c.beginPath();
    c.arc(0, 0, u * 0.068 * pulse, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  }

  // Orbiting Wingman Drones
  for (let i = 0; i < drones; i++) {
    const side = i === 0 ? -1 : 1;
    const dx = x + side * u * 0.082;
    const dy = y + u * 0.014 + Math.sin(clock * 5 + i * Math.PI) * u * 0.008;
    const dr = u * 0.015;
    c.save();
    c.translate(dx, dy);
    c.shadowBlur = 10;
    c.shadowColor = "#00ff88";
    c.fillStyle = "#163d34";
    c.strokeStyle = "#44ff9a";
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(0, -dr * 1.2);
    c.lineTo(dr, dr * 0.8);
    c.lineTo(0, dr * 0.35);
    c.lineTo(-dr, dr * 0.8);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = "#baffdd";
    c.beginPath();
    c.arc(0, 0, dr * 0.32, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
}
