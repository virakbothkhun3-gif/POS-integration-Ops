import { useEffect, useRef } from 'react';

export type SeasonTheme = 'standard' | 'christmas' | 'water_festival' | 'gta_vi';

interface SeasonOverlayProps {
  season: SeasonTheme;
  theme: 'light' | 'dark';
}

interface SnowflakeParticle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  opacity: number;
  depth: 0 | 1 | 2;
  crystal: boolean;
  rotation: number;
  rotationSpeed: number;
}

interface LanternParticle {
  x: number;
  y: number;
  size: number;
  speedY: number;
  driftX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  opacity: number;
  kind: 'lantern' | 'lotus_spark' | 'water_drop';
  hueVariant: 'gold' | 'amber' | 'lotus' | 'teal';
}

interface WaterRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  speed: number;
  opacity: number;
}

interface ViceParticle {
  x: number;
  y: number;
  radius: number;
  speedX: number;
  speedY: number;
  phase: number;
  opacity: number;
  kind: 'bokeh' | 'streak';
  colorVariant: 'coral' | 'magenta' | 'cyan' | 'amber';
  length: number;
}

function createFlake(width: number, height: number, randomY: boolean): SnowflakeParticle {
  const roll = Math.random();
  const depth: 0 | 1 | 2 = roll < 0.45 ? 0 : roll < 0.82 ? 1 : 2;

  const radius =
    depth === 0
      ? 1.4 + Math.random() * 1.4
      : depth === 1
        ? 2.6 + Math.random() * 2.0
        : 4.2 + Math.random() * 2.6;

  const speedY =
    depth === 0
      ? 0.35 + Math.random() * 0.4
      : depth === 1
        ? 0.7 + Math.random() * 0.65
        : 1.15 + Math.random() * 0.85;

  const opacity =
    depth === 0
      ? 0.48 + Math.random() * 0.28
      : depth === 1
        ? 0.68 + Math.random() * 0.24
        : 0.78 + Math.random() * 0.2;

  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -radius * 3 - Math.random() * 40,
    radius,
    speedY,
    driftAmp: depth === 0 ? 0.25 : depth === 1 ? 0.55 : 0.85,
    driftFreq: 0.004 + Math.random() * 0.008,
    phase: Math.random() * Math.PI * 2,
    opacity,
    depth,
    crystal: depth === 2 && Math.random() < 0.45,
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - 0.5) * 0.014,
  };
}

function drawCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rotation: number,
  strokeStyle: string,
  shadowColor: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(1, r * 0.22);
  ctx.lineCap = 'round';
  ctx.shadowColor = shadowColor;
  ctx.shadowBlur = 4;

  for (let i = 0; i < 3; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(r, 0);
    ctx.stroke();

    const branch = r * 0.38;
    const pos = r * 0.56;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos + branch * 0.6, -branch * 0.6);
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos + branch * 0.6, branch * 0.6);
    ctx.moveTo(-pos, 0);
    ctx.lineTo(-pos - branch * 0.6, -branch * 0.6);
    ctx.moveTo(-pos, 0);
    ctx.lineTo(-pos - branch * 0.6, branch * 0.6);
    ctx.stroke();
  }

  ctx.restore();
}

function createWaterFestivalParticle(
  width: number,
  height: number,
  randomY: boolean
): LanternParticle {
  const roll = Math.random();
  const kind: LanternParticle['kind'] =
    roll < 0.32 ? 'lantern' : roll < 0.68 ? 'lotus_spark' : 'water_drop';

  if (kind === 'water_drop') {
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -16 - Math.random() * 40,
      size: 2.2 + Math.random() * 2.6,
      speedY: 0.55 + Math.random() * 0.75,
      driftX: (Math.random() - 0.5) * 0.14,
      swayAmp: 0.25 + Math.random() * 0.25,
      swayFreq: 0.005 + Math.random() * 0.006,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.42 + Math.random() * 0.32,
      kind,
      hueVariant: 'teal',
    };
  }

  if (kind === 'lantern') {
    const hueVariant = Math.random() < 0.72 ? 'gold' : 'amber';
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : height + 20 + Math.random() * 50,
      size: 5.2 + Math.random() * 4.4,
      speedY: -(0.28 + Math.random() * 0.42),
      driftX: 0.08 + Math.random() * 0.18,
      swayAmp: 0.32 + Math.random() * 0.35,
      swayFreq: 0.004 + Math.random() * 0.005,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.58 + Math.random() * 0.32,
      kind,
      hueVariant,
    };
  }

  const hueVariant = Math.random() < 0.6 ? 'gold' : 'lotus';
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : height + 10 + Math.random() * 30,
    size: 1.8 + Math.random() * 2.2,
    speedY: -(0.22 + Math.random() * 0.38),
    driftX: (Math.random() - 0.4) * 0.16,
    swayAmp: 0.3 + Math.random() * 0.4,
    swayFreq: 0.006 + Math.random() * 0.007,
    phase: Math.random() * Math.PI * 2,
    opacity: 0.45 + Math.random() * 0.35,
    kind,
    hueVariant,
  };
}

function createWaterRipple(width: number, height: number): WaterRipple {
  return {
    x: Math.random() * width,
    y: height * (0.76 + Math.random() * 0.22),
    radius: 3 + Math.random() * 8,
    maxRadius: 34 + Math.random() * 44,
    speed: 0.22 + Math.random() * 0.26,
    opacity: 0.24 + Math.random() * 0.2,
  };
}

function createViceParticle(width: number, height: number, randomPos: boolean): ViceParticle {
  const isStreak = Math.random() < 0.24;
  const palette: ViceParticle['colorVariant'][] = ['coral', 'magenta', 'cyan', 'amber'];
  const colorVariant = palette[Math.floor(Math.random() * palette.length)];

  if (isStreak) {
    return {
      x: randomPos ? Math.random() * width : -120 - Math.random() * 140,
      y: height * (0.62 + Math.random() * 0.36),
      radius: 1.4 + Math.random() * 1.1,
      speedX: 2.2 + Math.random() * 2.6,
      speedY: -(0.06 + Math.random() * 0.12),
      phase: Math.random() * Math.PI * 2,
      opacity: 0.22 + Math.random() * 0.24,
      kind: 'streak',
      colorVariant,
      length: 44 + Math.random() * 72,
    };
  }

  return {
    x: Math.random() * width,
    y: randomPos ? Math.random() * height : height + 20 + Math.random() * 40,
    radius: 2.2 + Math.random() * 5.2,
    speedX: 0.12 + Math.random() * 0.28,
    speedY: -(0.18 + Math.random() * 0.34),
    phase: Math.random() * Math.PI * 2,
    opacity: 0.24 + Math.random() * 0.3,
    kind: 'bokeh',
    colorVariant,
    length: 0,
  };
}

function drawFloatingLantern(
  ctx: CanvasRenderingContext2D,
  p: LanternParticle,
  flicker: number,
  isDark: boolean
) {
  const w = p.size * 1.15;
  const h = p.size * 1.5;
  const alpha = p.opacity * flicker;

  ctx.save();
  ctx.translate(p.x, p.y);

  const halo = ctx.createRadialGradient(0, 0, p.size * 0.2, 0, 0, p.size * 2.9);
  if (p.hueVariant === 'amber') {
    halo.addColorStop(0, `rgba(245, 158, 11, ${alpha * (isDark ? 0.55 : 0.42)})`);
    halo.addColorStop(0.55, `rgba(217, 119, 6, ${alpha * (isDark ? 0.22 : 0.16)})`);
    halo.addColorStop(1, 'rgba(217, 119, 6, 0)');
  } else {
    halo.addColorStop(0, `rgba(251, 191, 36, ${alpha * (isDark ? 0.55 : 0.44)})`);
    halo.addColorStop(0.55, `rgba(214, 158, 46, ${alpha * (isDark ? 0.2 : 0.16)})`);
    halo.addColorStop(1, 'rgba(214, 158, 46, 0)');
  }
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, p.size * 2.9, 0, Math.PI * 2);
  ctx.fill();

  const bodyGrad = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
  bodyGrad.addColorStop(0, `rgba(217, 119, 6, ${alpha * 0.92})`);
  bodyGrad.addColorStop(0.55, `rgba(251, 191, 36, ${alpha})`);
  bodyGrad.addColorStop(1, `rgba(255, 248, 220, ${alpha})`);

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.46, -h * 0.45);
  ctx.quadraticCurveTo(0, -h * 0.62, w * 0.46, -h * 0.45);
  ctx.quadraticCurveTo(w * 0.55, 0, w * 0.34, h * 0.48);
  ctx.lineTo(-w * 0.34, h * 0.48);
  ctx.quadraticCurveTo(-w * 0.55, 0, -w * 0.46, -h * 0.45);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = `rgba(255, 252, 235, ${Math.min(1, alpha * 1.1)})`;
  ctx.beginPath();
  ctx.arc(0, h * 0.24, Math.max(1.2, p.size * 0.2), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawWaterDrop(ctx: CanvasRenderingContext2D, p: LanternParticle, isDark: boolean) {
  const r = p.size;
  ctx.save();
  ctx.translate(p.x, p.y);

  const grad = ctx.createRadialGradient(-r * 0.25, r * 0.1, r * 0.1, 0, 0, r * 1.5);
  if (isDark) {
    grad.addColorStop(0, `rgba(153, 246, 228, ${p.opacity})`);
    grad.addColorStop(0.7, `rgba(45, 212, 191, ${p.opacity * 0.65})`);
    grad.addColorStop(1, `rgba(15, 118, 110, ${p.opacity * 0.15})`);
  } else {
    grad.addColorStop(0, `rgba(240, 253, 250, ${Math.min(1, p.opacity + 0.25)})`);
    grad.addColorStop(0.65, `rgba(20, 184, 166, ${p.opacity * 0.72})`);
    grad.addColorStop(1, `rgba(15, 118, 110, ${p.opacity * 0.25})`);
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.55);
  ctx.bezierCurveTo(r * 1.15, -r * 0.1, r * 1.15, r * 1.15, 0, r * 1.15);
  ctx.bezierCurveTo(-r * 1.15, r * 1.15, -r * 1.15, -r * 0.1, 0, -r * 1.55);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawPalmSilhouette(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  scale: number,
  sway: number,
  color: string
) {
  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.scale(scale, scale);

  const topX = -26 + sway * 7;
  const topY = -175;

  // Curved coastal palm trunk
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.quadraticCurveTo(-4, -85, topX, topY);
  ctx.stroke();

  // Subtle arching palm fronds
  const fronds = [
    { dx: -78, dy: -22, cx: -44, cy: -38 },
    { dx: -86, dy: 14, cx: -48, cy: -14 },
    { dx: -56, dy: 44, cx: -36, cy: 12 },
    { dx: 68, dy: -28, cx: 36, cy: -44 },
    { dx: 82, dy: 8, cx: 44, cy: -16 },
    { dx: 52, dy: 42, cx: 32, cy: 10 },
    { dx: 4, dy: -66, cx: 2, cy: -42 },
  ];

  ctx.lineWidth = 3.2;
  fronds.forEach((f, idx) => {
    const leafSway = sway * (idx % 2 === 0 ? 5 : 3.5);
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(
      topX + f.cx + leafSway * 0.5,
      topY + f.cy,
      topX + f.dx + leafSway,
      topY + f.dy + Math.abs(leafSway) * 0.3
    );
    ctx.stroke();
  });

  ctx.restore();
}

function getViceRgb(variant: ViceParticle['colorVariant'], isDark: boolean): string {
  switch (variant) {
    case 'coral':
      return isDark ? '251, 146, 60' : '225, 102, 52';
    case 'magenta':
      return isDark ? '244, 63, 133' : '200, 35, 104';
    case 'cyan':
      return isDark ? '34, 211, 238' : '13, 148, 136';
    case 'amber':
      return isDark ? '253, 186, 116' : '217, 119, 6';
  }
}

export function SeasonOverlay({ season, theme }: SeasonOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (season === 'standard') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const isDark = theme === 'dark';

    const snowCount = Math.min(95, Math.max(42, Math.floor((width * height) / 17500)));
    const flakes: SnowflakeParticle[] =
      season === 'christmas'
        ? Array.from({ length: snowCount }, () => createFlake(width, height, true))
        : [];

    const festivalCount = Math.min(58, Math.max(28, Math.floor((width * height) / 26000)));
    const festivalParticles: LanternParticle[] =
      season === 'water_festival'
        ? Array.from({ length: festivalCount }, () =>
            createWaterFestivalParticle(width, height, true)
          )
        : [];

    const ripples: WaterRipple[] =
      season === 'water_festival'
        ? Array.from({ length: 7 }, () => createWaterRipple(width, height))
        : [];

    const viceCount = Math.min(48, Math.max(24, Math.floor((width * height) / 28000)));
    const viceParticles: ViceParticle[] =
      season === 'gta_vi'
        ? Array.from({ length: viceCount }, () => createViceParticle(width, height, true))
        : [];

    const drawChristmasFrame = (time: number, animate: boolean) => {
      const coreColor = isDark ? '240, 248, 255' : '255, 255, 255';
      const rimColor = isDark ? '147, 197, 253' : '107, 145, 194';

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];

        if (animate) {
          f.y += f.speedY;
          f.x +=
            Math.sin(time * f.driftFreq + f.phase) * f.driftAmp + (f.depth === 2 ? 0.16 : 0.08);
          f.rotation += f.rotationSpeed;

          if (f.y - f.radius * 2 > height) {
            flakes[i] = createFlake(width, height, false);
            continue;
          }
          if (f.x > width + 20) f.x = -20;
          else if (f.x < -20) f.x = width + 20;
        }

        if (f.crystal) {
          drawCrystal(
            ctx,
            f.x,
            f.y,
            f.radius * 1.15,
            f.rotation,
            `rgba(${coreColor}, ${f.opacity})`,
            `rgba(${rimColor}, ${isDark ? 0.45 : 0.55})`
          );
        } else {
          ctx.save();
          ctx.shadowColor = `rgba(${rimColor}, ${isDark ? 0.35 : 0.52})`;
          ctx.shadowBlur = f.depth === 2 ? 6 : 3;
          ctx.shadowOffsetY = isDark ? 0 : 1;

          const grad = ctx.createRadialGradient(
            f.x - f.radius * 0.25,
            f.y - f.radius * 0.25,
            f.radius * 0.1,
            f.x,
            f.y,
            f.radius
          );
          grad.addColorStop(0, `rgba(${coreColor}, ${Math.min(1, f.opacity + 0.15)})`);
          grad.addColorStop(0.65, `rgba(${coreColor}, ${f.opacity * 0.85})`);
          grad.addColorStop(1, `rgba(${rimColor}, ${isDark ? 0.05 : 0.16})`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    };

    const drawWaterFestivalFrame = (time: number, animate: boolean) => {
      const moonX = width - 96;
      const moonY = 92;
      const moonHalo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 170);
      moonHalo.addColorStop(0, isDark ? 'rgba(253, 230, 138, 0.22)' : 'rgba(217, 151, 38, 0.14)');
      moonHalo.addColorStop(0.5, isDark ? 'rgba(245, 180, 65, 0.07)' : 'rgba(217, 151, 38, 0.05)');
      moonHalo.addColorStop(1, 'rgba(245, 180, 65, 0)');
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 170, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < ripples.length; i++) {
        const rp = ripples[i];
        if (animate) {
          rp.radius += rp.speed;
          if (rp.radius >= rp.maxRadius) {
            ripples[i] = createWaterRipple(width, height);
            continue;
          }
        }
        const progress = rp.radius / rp.maxRadius;
        const alpha = rp.opacity * (1 - progress);
        ctx.save();
        ctx.strokeStyle = isDark
          ? `rgba(45, 212, 191, ${alpha})`
          : `rgba(15, 118, 110, ${alpha * 0.85})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.radius, rp.radius * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < festivalParticles.length; i++) {
        const p = festivalParticles[i];

        if (animate) {
          p.y += p.speedY;
          p.x += Math.sin(time * p.swayFreq + p.phase) * p.swayAmp + p.driftX;

          if (p.speedY < 0 && p.y < -30) {
            festivalParticles[i] = createWaterFestivalParticle(width, height, false);
            continue;
          }
          if (p.speedY > 0 && p.y > height + 30) {
            festivalParticles[i] = createWaterFestivalParticle(width, height, false);
            continue;
          }
          if (p.x > width + 30) p.x = -30;
          else if (p.x < -30) p.x = width + 30;
        }

        const flicker = 0.86 + Math.sin(time * 0.04 + p.phase) * 0.14;

        if (p.kind === 'lantern') {
          drawFloatingLantern(ctx, p, flicker, isDark);
        } else if (p.kind === 'water_drop') {
          drawWaterDrop(ctx, p, isDark);
        } else {
          const alpha = p.opacity * flicker;
          const color =
            p.hueVariant === 'lotus'
              ? isDark
                ? `rgba(244, 114, 182, ${alpha})`
                : `rgba(192, 57, 91, ${alpha * 0.85})`
              : isDark
                ? `rgba(252, 211, 77, ${alpha})`
                : `rgba(183, 121, 31, ${alpha * 0.9})`;

          ctx.save();
          ctx.shadowColor = color;
          ctx.shadowBlur = 6;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    };

    const drawGtaViFrame = (time: number, animate: boolean) => {
      // Leonida / Vice City warm coastal sunset sun glow at top-right
      const sunX = width - 110;
      const sunY = 104;
      const sunHalo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 240);
      sunHalo.addColorStop(0, isDark ? 'rgba(251, 146, 60, 0.22)' : 'rgba(255, 126, 95, 0.16)');
      sunHalo.addColorStop(0.45, isDark ? 'rgba(244, 63, 133, 0.12)' : 'rgba(200, 35, 104, 0.08)');
      sunHalo.addColorStop(1, 'rgba(244, 63, 133, 0)');
      ctx.fillStyle = sunHalo;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 240, 0, Math.PI * 2);
      ctx.fill();

      // Subtle ocean-cyan twilight glow along lower-left horizon
      const seaHalo = ctx.createRadialGradient(80, height - 40, 12, 80, height - 40, 260);
      seaHalo.addColorStop(0, isDark ? 'rgba(34, 211, 238, 0.14)' : 'rgba(13, 148, 136, 0.1)');
      seaHalo.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = seaHalo;
      ctx.beginPath();
      ctx.arc(80, height - 40, 260, 0, Math.PI * 2);
      ctx.fill();

      // Gentle swaying Vice City coastal palm silhouettes tucked neatly at bottom-right
      const sway = Math.sin(time * 0.015);
      const palmColor = isDark ? 'rgba(244, 63, 133, 0.13)' : 'rgba(131, 35, 78, 0.09)';
      drawPalmSilhouette(ctx, width - 38, height + 6, 1.0, sway, palmColor);
      if (width >= 768) {
        drawPalmSilhouette(ctx, width - 102, height + 18, 0.68, sway * 0.8 + 0.3, palmColor);
      }

      // Sunset boulevard bokeh & subtle cruising light streaks
      for (let i = 0; i < viceParticles.length; i++) {
        const p = viceParticles[i];

        if (animate) {
          p.x += p.speedX;
          p.y += p.speedY + (p.kind === 'bokeh' ? Math.sin(time * 0.01 + p.phase) * 0.08 : 0);

          if (p.kind === 'streak' && p.x - p.length > width + 40) {
            viceParticles[i] = createViceParticle(width, height, false);
            continue;
          }
          if (p.kind === 'bokeh' && (p.y < -30 || p.x > width + 30)) {
            viceParticles[i] = createViceParticle(width, height, false);
            continue;
          }
        }

        const rgb = getViceRgb(p.colorVariant, isDark);
        const pulse = 0.82 + Math.sin(time * 0.03 + p.phase) * 0.18;
        const alpha = p.opacity * pulse;

        if (p.kind === 'streak') {
          const grad = ctx.createLinearGradient(p.x - p.length, p.y, p.x, p.y);
          grad.addColorStop(0, `rgba(${rgb}, 0)`);
          grad.addColorStop(0.75, `rgba(${rgb}, ${alpha * 0.65})`);
          grad.addColorStop(1, `rgba(${rgb}, ${alpha})`);
          ctx.save();
          ctx.strokeStyle = grad;
          ctx.lineWidth = p.radius;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x - p.length, p.y + 3);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          ctx.restore();
        } else {
          const grad = ctx.createRadialGradient(p.x, p.y, p.radius * 0.1, p.x, p.y, p.radius * 2.2);
          grad.addColorStop(0, `rgba(${rgb}, ${alpha})`);
          grad.addColorStop(0.55, `rgba(${rgb}, ${alpha * 0.38})`);
          grad.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const drawFrame = (time: number, animate: boolean) => {
      ctx.clearRect(0, 0, width, height);
      if (season === 'christmas') {
        drawChristmasFrame(time, animate);
      } else if (season === 'water_festival') {
        drawWaterFestivalFrame(time, animate);
      } else if (season === 'gta_vi') {
        drawGtaViFrame(time, animate);
      }
    };

    if (reducedMotion) {
      drawFrame(0, false);
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }

    let rafId = 0;
    let running = !document.hidden;

    const tick = (now: number) => {
      if (!running) return;
      drawFrame(now * 0.06, true);
      rafId = window.requestAnimationFrame(tick);
    };

    const handleVisibility = () => {
      running = !document.hidden;
      if (running) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        window.cancelAnimationFrame(rafId);
      }
    };

    if (running) {
      rafId = window.requestAnimationFrame(tick);
    }

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      running = false;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [season, theme]);

  if (season === 'standard') return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-40"
    />
  );
}
