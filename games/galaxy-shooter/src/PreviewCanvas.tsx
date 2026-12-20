import { useEffect, useRef } from "react";
import alienUrl from "./assets/alien.png";
import { drawBoss, drawDrop, drawEnemy } from "./renderers";
import { Boss, BossKind, Drop, DropKind, Enemy, EnemyKind } from "./types";

let sharedAlienImg: HTMLImageElement | null = null;
function getAlienImg() {
  if (!sharedAlienImg) {
    sharedAlienImg = new Image();
    sharedAlienImg.src = alienUrl;
  }
  return sharedAlienImg;
}

type PreviewProps =
  | { type: "enemy"; kind: EnemyKind; special?: boolean; size?: number }
  | { type: "boss"; kind: BossKind; size?: number }
  | { type: "drop"; kind: DropKind; size?: number };

export function PreviewCanvas(props: PreviewProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const size = props.size ?? (props.type === "boss" ? 78 : props.type === "drop" ? 50 : 62);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    let raf = 0;
    const start = performance.now();
    const alienImg = getAlienImg();

    const render = (now: number) => {
      const clock = (now - start) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;

      if (props.type === "enemy") {
        const mock: Enemy = {
          id: 0,
          kind: props.kind,
          special: !!props.special,
          x: cx,
          y: cy + 2,
          hp: 10,
          maxHp: 2, // hide mini HP bar in preview for cleaner silhouette
          shield: props.kind === "aegis" ? 10 : 0,
          maxShield: 0, // hide shield bar in preview; shield bubble still renders via shield > 0
          shieldRegenDelay: 0,
          speed: 0,
          phase: 0,
          fire: 99,
          skillTimer: 99,
          hitFlash: 0,
          points: 0,
        };
        const drawSize =
          props.kind === "carrier"
            ? size * 0.72
            : props.kind === "aegis"
              ? size * 0.66
              : size * 0.74;
        drawEnemy(ctx, mock, drawSize, clock, alienImg);
      } else if (props.type === "boss") {
        const mockBoss: Boss = {
          kind: props.kind,
          name: "",
          subtitle: "",
          x: cx,
          y: cy,
          targetY: cy,
          hp: 100,
          maxHp: 100,
          shield: props.kind === "solaris" ? 30 : 0,
          maxShield: props.kind === "solaris" ? 30 : 0,
          phase: 1,
          entering: false,
          vx: 0,
          attackTimer: 99,
          specialTimer: 99,
          patternIdx: 0,
          spiralAngle: 0,
          hitFlash: 0,
          aimTimer: 0,
          aimAngle: 0,
          dashTimer: 0,
          points: 0,
        };
        // drawBoss uses s = u * 0.26, so pass u = (size * 0.68) / 0.26
        drawBoss(ctx, mockBoss, (size * 0.66) / 0.26, clock);
      } else {
        const mockDrop: Drop = {
          kind: props.kind,
          x: cx,
          y: cy + 6,
          vy: 0,
          phase: 0,
          life: 10,
        };
        // drawDrop uses r = u * 0.024, so pass u = (size * 0.25) / 0.024
        drawDrop(ctx, mockDrop, (size * 0.24) / 0.024, clock);
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [props.type, props.kind, props.type === "enemy" ? props.special : false, size]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="preview-canvas"
      aria-hidden="true"
    />
  );
}
