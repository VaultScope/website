import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';

interface NotFoundBlackHoleSceneProps {
  requestedPath: string;
  isDe: boolean;
}

interface AccretionParticle {
  angle: number;
  radius: number;
  speed: number;
  radialDrift: number;
  size: number;
  alpha: number;
  bandOffset: number;
  paletteIndex: number;
  lensed: boolean;
}

interface StarPoint {
  xFrac: number;
  yFrac: number;
  size: number;
  phase: number;
  twinkleSpeed: number;
  purpleTint: boolean;
}

interface DebrisToken {
  angle: number;
  radius: number;
  speed: number;
  radialDrift: number;
  label: string;
  opacity: number;
}

const ACCRETION_COLORS = [
  [245, 243, 255], // #F5F3FF hot photon core
  [221, 214, 254], // #DDD6FE inner lavender
  [157, 123, 255], // #9D7BFF VaultScope bright violet
  [129, 82, 245], // #8152F5 VaultScope primary purple
  [105, 59, 208], // #693BD0 deep ultraviolet
] as const;

function createParticles(count: number): AccretionParticle[] {
  const items: AccretionParticle[] = [];
  for (let i = 0; i < count; i++) {
    const lensed = i % 5 === 0;
    const radius = lensed ? 1.07 + Math.random() * 0.72 : 1.12 + Math.random() * 2.85;
    items.push({
      angle: Math.random() * Math.PI * 2,
      radius,
      speed: (0.42 + Math.random() * 0.45) / Math.pow(radius, 1.18),
      radialDrift: 0.035 + Math.random() * 0.065,
      size: lensed ? 0.9 + Math.random() * 1.3 : 0.8 + Math.random() * 1.8,
      alpha: 0.32 + Math.random() * 0.68,
      bandOffset: (Math.random() - 0.5) * 0.14,
      paletteIndex: radius < 1.55 ? (Math.random() > 0.45 ? 1 : 2) : Math.floor(Math.random() * 3) + 2,
      lensed,
    });
  }
  return items;
}

function createStars(count: number): StarPoint[] {
  const stars: StarPoint[] = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      xFrac: Math.random(),
      yFrac: Math.random(),
      size: 0.6 + Math.random() * 1.35,
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.6 + Math.random() * 1.6,
      purpleTint: Math.random() > 0.38,
    });
  }
  return stars;
}

function extractRouteFragments(requestedPath: string): string[] {
  const segments = requestedPath
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3)
    .map((s) => (s.length > 14 ? `/${s.slice(0, 12)}…` : `/${s}`));
  return ['404', ...segments, 'null', '0x404'];
}

function createDebris(labels: string[]): DebrisToken[] {
  return labels.map((label, idx) => ({
    angle: (idx / labels.length) * Math.PI * 2 + 0.4,
    radius: 1.9 + (idx % 3) * 0.65,
    speed: 0.16 + (idx % 2) * 0.05,
    radialDrift: 0.04 + (idx % 3) * 0.014,
    label,
    opacity: 0.55,
  }));
}

/**
 * Interactive 404 Black Hole canvas with purple gravitational lensing halo,
 * Keplerian accretion disk, photon sphere rim, and route-debris spiral.
 */
export function NotFoundBlackHoleScene({ requestedPath, isDe }: NotFoundBlackHoleSceneProps) {
  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerTargetRef = useRef<{ nx: number; ny: number }>({ nx: 0, ny: 0 });
  const burstQueueRef = useRef<number>(0);

  const [canvasReady, setCanvasReady] = useState(false);
  const [glowOffset, setGlowOffset] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    setCanvasReady(true);

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = stage.clientWidth || 720;
    let height = stage.clientHeight || 340;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncCanvasSize = () => {
      if (!stageRef.current || !canvasRef.current) return;
      width = stageRef.current.clientWidth || 720;
      height = stageRef.current.clientHeight || 340;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvasRef.current.width = Math.round(width * dpr);
      canvasRef.current.height = Math.round(height * dpr);
      canvasRef.current.style.width = `${width}px`;
      canvasRef.current.style.height = `${height}px`;
    };

    syncCanvasSize();

    const particles = createParticles(240);
    const stars = createStars(72);
    const debris = createDebris(extractRouteFragments(requestedPath));

    let smoothNx = 0;
    let smoothNy = 0;
    let rafId = 0;
    let lastTs = performance.now();

    const drawRibbonEllipses = (
      renderCtx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      ehR: number,
      tiltY: number,
      roll: number,
      half: 'back' | 'front',
    ) => {
      const innerHoleR = ehR * 1.02;
      const maxR = ehR * 3.85;

      renderCtx.save();
      renderCtx.translate(cx, cy);
      renderCtx.rotate(roll);
      renderCtx.globalCompositeOperation = 'screen';

      if (half === 'back') {
        // Full 360° seamless accretion plasma disk behind the event horizon (zero equatorial seam)
        renderCtx.save();
        renderCtx.scale(1, tiltY);
        const diskGrad = renderCtx.createRadialGradient(-ehR * 0.24, 0, innerHoleR, 0, 0, maxR);
        diskGrad.addColorStop(0, 'rgba(237, 233, 254, 0.72)');
        diskGrad.addColorStop(0.12, 'rgba(196, 181, 253, 0.54)');
        diskGrad.addColorStop(0.32, 'rgba(157, 123, 255, 0.36)');
        diskGrad.addColorStop(0.58, 'rgba(129, 82, 245, 0.18)');
        diskGrad.addColorStop(0.82, 'rgba(91, 33, 182, 0.07)');
        diskGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        renderCtx.fillStyle = diskGrad;

        renderCtx.beginPath();
        renderCtx.arc(0, 0, maxR, 0, Math.PI * 2, false);
        renderCtx.arc(0, 0, innerHoleR, Math.PI * 2, 0, true);
        renderCtx.closePath();
        renderCtx.fill();
        renderCtx.restore();

        // Subtle back plasma filament loop
        renderCtx.save();
        renderCtx.shadowColor = 'rgba(129, 82, 245, 0.75)';
        renderCtx.shadowBlur = 12;
        renderCtx.strokeStyle = 'rgba(196, 181, 253, 0.34)';
        renderCtx.lineWidth = 1.6;
        renderCtx.beginPath();
        renderCtx.ellipse(0, 0, ehR * 1.68, ehR * 1.68 * tiltY, 0, Math.PI, Math.PI * 2);
        renderCtx.stroke();
        renderCtx.restore();
      } else {
        // Front sweeping foreground plasma ribbons (pure curved strokes, zero flat chord line)
        const xGrad = renderCtx.createLinearGradient(-ehR * 2.6, 0, ehR * 2.6, 0);
        xGrad.addColorStop(0, 'rgba(129, 82, 245, 0)');
        xGrad.addColorStop(0.18, 'rgba(196, 181, 253, 0.65)');
        xGrad.addColorStop(0.38, 'rgba(245, 243, 255, 0.92)');
        xGrad.addColorStop(0.62, 'rgba(196, 181, 253, 0.78)');
        xGrad.addColorStop(0.84, 'rgba(157, 123, 255, 0.45)');
        xGrad.addColorStop(1, 'rgba(105, 59, 208, 0)');

        const frontRibbons = [
          { mult: 1.09, lw: 2.6, alpha: 0.92, blur: 10 },
          { mult: 1.24, lw: 5.5, alpha: 0.62, blur: 14 },
          { mult: 1.48, lw: 10.0, alpha: 0.36, blur: 18 },
          { mult: 1.88, lw: 15.0, alpha: 0.20, blur: 20 },
        ];
        for (const rib of frontRibbons) {
          renderCtx.save();
          renderCtx.globalAlpha = rib.alpha;
          renderCtx.shadowColor = 'rgba(129, 82, 245, 0.9)';
          renderCtx.shadowBlur = rib.blur;
          renderCtx.strokeStyle = xGrad;
          renderCtx.lineWidth = rib.lw;
          renderCtx.lineCap = 'round';
          renderCtx.beginPath();
          renderCtx.ellipse(0, 0, ehR * rib.mult, ehR * rib.mult * tiltY, 0, 0.03, Math.PI - 0.03);
          renderCtx.stroke();
          renderCtx.restore();
        }
      }

      renderCtx.restore();
    };

    const drawFrame = (now: number) => {
      if (!ctx) return;
      const rawDt = Math.min((now - lastTs) / 1000, 0.05);
      const dt = reducedMotion ? 0 : rawDt;
      lastTs = now;

      // Consume queued click bursts by feeding outer lavender plasma particles
      if (burstQueueRef.current > 0) {
        const bursts = burstQueueRef.current;
        burstQueueRef.current = 0;
        for (let b = 0; b < bursts; b++) {
          const p = particles[(Math.floor(Math.random() * particles.length)) | 0];
          p.radius = 2.9 + Math.random() * 1.1;
          p.alpha = 1;
          p.paletteIndex = 0;
          p.radialDrift = 0.22 + Math.random() * 0.14;
        }
      }

      smoothNx += (pointerTargetRef.current.nx - smoothNx) * 0.08;
      smoothNy += (pointerTargetRef.current.ny - smoothNy) * 0.08;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5 + smoothNx * 8;
      const cy = height * 0.5 + smoothNy * 6;
      const ehR = Math.max(40, Math.min(width * 0.125, height * 0.205));
      const tiltY = 0.265 + smoothNy * 0.06;
      const roll = -0.14 + smoothNx * 0.07;

      // 1. Volumetric purple surrounding aura anchored to singularity
      const outerHalo = ctx.createRadialGradient(cx, cy, ehR * 0.75, cx, cy, ehR * 4.2);
      outerHalo.addColorStop(0, 'rgba(157, 123, 255, 0.34)');
      outerHalo.addColorStop(0.24, 'rgba(129, 82, 245, 0.24)');
      outerHalo.addColorStop(0.55, 'rgba(105, 59, 208, 0.11)');
      outerHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = outerHalo;
      ctx.beginPath();
      ctx.arc(cx, cy, ehR * 4.2, 0, Math.PI * 2);
      ctx.fill();

      // 2. Deep cosmic starfield with mild gravitational lensing magnification near core
      for (const s of stars) {
        let sx = s.xFrac * width;
        let sy = s.yFrac * height;
        const dx = sx - cx;
        const dy = sy - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < ehR * 2.8 && dist > 1) {
          const bend = ((ehR * 2.8 - dist) / (ehR * 2.8)) * ehR * 0.42;
          sx += (dx / dist) * bend;
          sy += (dy / dist) * bend;
        }
        if (Math.hypot(sx - cx, sy - cy) <= ehR * 1.03) continue;

        const twinkle = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin((now * 0.001) * s.twinkleSpeed + s.phase));
        ctx.fillStyle = s.purpleTint
          ? `rgba(196, 181, 253, ${twinkle})`
          : `rgba(250, 250, 250, ${twinkle * 0.85})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Smooth gravitationally lensed Einstein photon dome & south mirage glow
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(roll);
      ctx.globalCompositeOperation = 'screen';

      // Seamless feathered lensing corona (fades radially with zero sharp stroke ends)
      const lensCorona = ctx.createRadialGradient(-ehR * 0.14, 0, ehR * 0.96, 0, 0, ehR * 1.92);
      lensCorona.addColorStop(0, 'rgba(245, 243, 255, 0.72)');
      lensCorona.addColorStop(0.14, 'rgba(196, 181, 253, 0.56)');
      lensCorona.addColorStop(0.36, 'rgba(129, 82, 245, 0.32)');
      lensCorona.addColorStop(0.68, 'rgba(91, 33, 182, 0.12)');
      lensCorona.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = lensCorona;
      ctx.beginPath();
      ctx.ellipse(0, 0, ehR * 1.88, ehR * 1.76, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle glowing relativistic photon-bending shear arcs with soft shadow blur
      ctx.save();
      ctx.shadowColor = 'rgba(157, 123, 255, 0.85)';
      ctx.shadowBlur = 18;
      ctx.strokeStyle = 'rgba(221, 214, 254, 0.42)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, -ehR * 0.03, ehR * 1.18, ehR * 1.14, 0, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(157, 123, 255, 0.30)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, ehR * 0.05, ehR * 1.14, ehR * 1.02, 0, Math.PI * 0.08, Math.PI * 0.92);
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      // 4. Back half of tilted accretion disk (occluded behind event horizon)
      drawRibbonEllipses(ctx, cx, cy, ehR, tiltY, roll, 'back');

      // Advance particle state once per frame and draw back-side particles before core
      const frontParticles: {
        x: number;
        y: number;
        px: number;
        py: number;
        p: AccretionParticle;
        doppler: number;
      }[] = [];
      const backParticles: typeof frontParticles = [];

      const cosRoll = Math.cos(roll);
      const sinRoll = Math.sin(roll);

      for (const p of particles) {
        const prevAngle = p.angle;
        const prevRadius = p.radius;

        if (dt > 0) {
          p.angle = (p.angle + p.speed * dt) % (Math.PI * 2);
          p.radius -= p.radialDrift * dt;
          if (p.radius <= 1.03) {
            p.radius = p.lensed ? 1.15 + Math.random() * 0.55 : 2.85 + Math.random() * 1.25;
            p.alpha = 0.35 + Math.random() * 0.65;
            p.radialDrift = 0.035 + Math.random() * 0.07;
            p.paletteIndex = p.radius < 1.6 ? 1 : Math.floor(Math.random() * 3) + 2;
          }
        }

        const localYScale = p.lensed ? 0.96 : tiltY + p.bandOffset;
        const rPx = ehR * p.radius;
        const prevRPx = ehR * prevRadius;

        const lx = Math.cos(p.angle) * rPx;
        const ly = Math.sin(p.angle) * rPx * localYScale;
        const plx = Math.cos(prevAngle) * prevRPx;
        const ply = Math.sin(prevAngle) * prevRPx * localYScale;

        const x = cx + lx * cosRoll - ly * sinRoll;
        const y = cy + lx * sinRoll + ly * cosRoll;
        const px = cx + plx * cosRoll - ply * sinRoll;
        const py = cy + plx * sinRoll + ply * cosRoll;

        // Relativistic Doppler beaming: approaching left side glows brighter
        const doppler = Math.max(0.45, Math.min(1.45, 1.0 - (lx / (ehR * 3)) * 0.42));
        const sinA = Math.sin(p.angle);

        if (p.lensed || sinA < 0) {
          backParticles.push({ x, y, px, py, p, doppler });
        } else {
          frontParticles.push({ x, y, px, py, p, doppler });
        }
      }

      const drawParticleList = (list: typeof frontParticles, alphaMult: number) => {
        if (!ctx) return;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (const item of list) {
          const [rCol, gCol, bCol] = ACCRETION_COLORS[item.p.paletteIndex] ?? ACCRETION_COLORS[3];
          const a = Math.min(1, item.p.alpha * item.doppler * alphaMult);
          ctx.strokeStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${a})`;
          ctx.lineWidth = item.p.size;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(item.px, item.py);
          ctx.lineTo(item.x, item.y);
          ctx.stroke();

          ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${a * 0.9})`;
          ctx.beginPath();
          ctx.arc(item.x, item.y, item.p.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };

      drawParticleList(backParticles, 0.72);

      // Update debris tokens (render back-pass ones behind the event horizon)
      const frontDebris: { x: number; y: number; scale: number; alpha: number; label: string; tangent: number }[] = [];
      const backDebris: typeof frontDebris = [];

      for (const token of debris) {
        if (dt > 0) {
          token.angle = (token.angle + (token.speed / Math.pow(token.radius, 0.9)) * dt) % (Math.PI * 2);
          token.radius -= token.radialDrift * dt;
          if (token.radius <= 1.12) {
            token.radius = 2.75 + Math.random() * 0.95;
          }
        }
        const rPx = ehR * token.radius;
        const lx = Math.cos(token.angle) * rPx;
        const ly = Math.sin(token.angle) * rPx * (tiltY + 0.08);
        const x = cx + lx * cosRoll - ly * sinRoll;
        const y = cy + lx * sinRoll + ly * cosRoll;
        const proximity = Math.max(0, Math.min(1, (token.radius - 1.12) / 0.85));
        const item = {
          x,
          y,
          scale: 0.72 + proximity * 0.28,
          alpha: token.opacity * proximity,
          label: token.label,
          tangent: roll + Math.cos(token.angle) * 0.22,
        };
        if (Math.sin(token.angle) < 0) backDebris.push(item);
        else frontDebris.push(item);
      }

      const drawDebrisList = (list: typeof frontDebris) => {
        if (!ctx) return;
        ctx.save();
        ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const item of list) {
          if (item.alpha <= 0.03) continue;
          ctx.save();
          ctx.translate(item.x, item.y);
          ctx.rotate(item.tangent);
          ctx.scale(item.scale, item.scale);
          ctx.fillStyle = `rgba(221, 214, 254, ${item.alpha})`;
          ctx.fillText(item.label, 0, 0);
          ctx.restore();
        }
        ctx.restore();
      };

      drawDebrisList(backDebris);

      // 5. Pure black singularity Event Horizon core & razor-thin purple photon sphere rim
      const shadowHalo = ctx.createRadialGradient(cx, cy, ehR * 0.92, cx, cy, ehR * 1.24);
      shadowHalo.addColorStop(0, 'rgba(0, 0, 0, 1)');
      shadowHalo.addColorStop(0.7, 'rgba(0, 0, 0, 0.96)');
      shadowHalo.addColorStop(0.84, 'rgba(157, 123, 255, 0.42)');
      shadowHalo.addColorStop(1, 'rgba(129, 82, 245, 0)');
      ctx.fillStyle = shadowHalo;
      ctx.beginPath();
      ctx.arc(cx, cy, ehR * 1.24, 0, Math.PI * 2);
      ctx.fill();

      // Solid black event horizon disk
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(cx, cy, ehR, 0, Math.PI * 2);
      ctx.fill();

      // Photon sphere rim stroke (Doppler gradient brighter on approaching left limb)
      const photonGrad = ctx.createLinearGradient(cx - ehR, cy - ehR * 0.4, cx + ehR, cy + ehR * 0.4);
      photonGrad.addColorStop(0, 'rgba(245, 243, 255, 0.92)');
      photonGrad.addColorStop(0.45, 'rgba(157, 123, 255, 0.72)');
      photonGrad.addColorStop(1, 'rgba(105, 59, 208, 0.45)');
      ctx.strokeStyle = photonGrad;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.arc(cx, cy, ehR + 0.6, 0, Math.PI * 2);
      ctx.stroke();

      // 6. Front half of tilted accretion disk & luminous foreground plasma sweeping across horizon
      drawRibbonEllipses(ctx, cx, cy, ehR, tiltY, roll, 'front');
      drawParticleList(frontParticles, 1);
      drawDebrisList(frontDebris);

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const resizeObserver =
      typeof ResizeObserver === 'function'
        ? new ResizeObserver(() => {
            syncCanvasSize();
            if (reducedMotion) drawFrame(performance.now());
          })
        : null;
    resizeObserver?.observe(stage);

    if (reducedMotion) {
      drawFrame(performance.now());
    } else {
      rafId = requestAnimationFrame(drawFrame);
    }

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
    };
  }, [requestedPath]);

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const rx = (event.clientX - rect.left) / rect.width;
    const ry = (event.clientY - rect.top) / rect.height;
    pointerTargetRef.current = {
      nx: Math.max(-1, Math.min(1, (rx - 0.5) * 2)),
      ny: Math.max(-1, Math.min(1, (ry - 0.5) * 2)),
    };
    setGlowOffset({
      x: Math.round(35 + rx * 30),
      y: Math.round(35 + ry * 30),
    });
  };

  const handlePointerLeave = () => {
    pointerTargetRef.current = { nx: 0, ny: 0 };
    setGlowOffset({ x: 50, y: 50 });
  };

  const handleFeedSingularity = (_event: MouseEvent<HTMLElement>) => {
    burstQueueRef.current = Math.min(48, burstQueueRef.current + 18);
  };

  return (
    <figure
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleFeedSingularity}
      className="relative w-full max-w-[780px] h-[290px] sm:h-[360px] mx-auto select-none cursor-crosshair overflow-visible flex items-center justify-center"
      aria-label={
        isDe
          ? 'Animiertes Schwarzes Loch mit violettem Lichtring für Fehler 404'
          : 'Animated purple-haloed black hole scene for 404'
      }
    >
      {/* Wide purple surrounding gravitational aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-16 -inset-y-12 transition-[background] duration-300"
        style={{
          background: `radial-gradient(ellipse 62% 54% at ${glowOffset.x}% ${glowOffset.y}%, rgba(129, 82, 245, 0.30) 0%, rgba(105, 59, 208, 0.16) 36%, rgba(76, 29, 149, 0.06) 64%, transparent 100%)`,
        }}
      />

      {/* Fallback static purple black hole when 2D canvas is unavailable (e.g. jsdom or no-canvas env) */}
      {!canvasReady && (
        <div
          aria-hidden="true"
          className="relative flex items-center justify-center w-64 h-64 pointer-events-none"
        >
          <div className="absolute w-72 h-24 rounded-full border-2 border-[#9D7BFF]/65 shadow-[0_0_48px_rgba(129,82,245,0.65)] -rotate-[8deg]" />
          <div className="relative w-28 h-28 rounded-full bg-black border border-[#C4B5FD]/80 shadow-[0_0_70px_rgba(129,82,245,0.85)]" />
        </div>
      )}

      {/* Real-time accretion disk & event horizon canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="relative z-10 w-full h-full block"
      />
    </figure>
  );
}
