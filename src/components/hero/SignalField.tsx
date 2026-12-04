"use client";

import { useEffect, useRef } from "react";

/**
 * Hero background: a lattice of short "needles", like iron filings around a
 * magnet. They turn to face the pointer (or a slowly orbiting focus point on
 * touch devices). Red threat particles drift in from the edges. Any that pass
 * through the lens around the focus point are caught: they flash amber and dissolve.
 *
 * Plain Canvas 2D, no WebGL. It pauses when off-screen or when the tab is
 * hidden, and draws one static frame for reduced-motion users.
 */
export function SignalField({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let running = false;
    const t0 = performance.now();

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, active: false };
    const colors = { fg: "#f2ede4", signal: "#ffb224", danger: "#ff6b5c" };

    const readColors = () => {
      const s = getComputedStyle(document.documentElement);
      colors.fg = s.getPropertyValue("--fg").trim() || colors.fg;
      colors.signal = s.getPropertyValue("--signal").trim() || colors.signal;
      colors.danger = s.getPropertyValue("--danger").trim() || colors.danger;
    };

    type Threat = { x: number; y: number; vx: number; vy: number; life: number; caught: number };
    let threats: Threat[] = [];
    const LENS = () => Math.min(170, Math.max(110, w * 0.11));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!pointer.active) {
        pointer.x = pointer.tx = w * 0.68;
        pointer.y = pointer.ty = h * 0.45;
      }
    };

    const spawnThreat = () => {
      const edge = Math.floor(Math.random() * 4);
      const speed = 0.35 + Math.random() * 0.55;
      let x = 0;
      let y = 0;
      if (edge === 0) { x = Math.random() * w; y = -10; }
      else if (edge === 1) { x = w + 10; y = Math.random() * h; }
      else if (edge === 2) { x = Math.random() * w; y = h + 10; }
      else { x = -10; y = Math.random() * h; }
      // head roughly toward the middle of the canvas, with some randomness
      const ang = Math.atan2(h * (0.3 + Math.random() * 0.4) - y, w * (0.3 + Math.random() * 0.4) - x);
      threats.push({ x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, life: 1, caught: 0 });
    };

    const draw = (now: number) => {
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, w, h);

      // Touch devices: the focus slowly orbits on its own
      if (!pointer.active) {
        pointer.tx = w * 0.62 + Math.cos(t * 0.35) * w * 0.16;
        pointer.ty = h * 0.48 + Math.sin(t * 0.5) * h * 0.14;
      }
      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;

      const gap = w < 640 ? 26 : 32;
      const lens = LENS();
      ctx.lineCap = "round";

      for (let gx = gap / 2; gx < w; gx += gap) {
        for (let gy = gap / 2; gy < h; gy += gap) {
          const dx = pointer.x - gx;
          const dy = pointer.y - gy;
          const dist = Math.hypot(dx, dy);
          const ang = Math.atan2(dy, dx);
          const near = Math.max(0, 1 - dist / (lens * 2.4));
          const len = 3 + near * 9;
          const alpha = 0.1 + near * 0.55;
          ctx.strokeStyle = near > 0.55 ? colors.signal : colors.fg;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(gx - Math.cos(ang) * len * 0.5, gy - Math.sin(ang) * len * 0.5);
          ctx.lineTo(gx + Math.cos(ang) * len * 0.5, gy + Math.sin(ang) * len * 0.5);
          ctx.stroke();
        }
      }

      // Lens ring
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = colors.signal;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 6]);
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, lens, t * 0.2, t * 0.2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Threats
      if (threats.length < 14 && Math.random() < 0.04) spawnThreat();
      threats = threats.filter((p) => p.life > 0 && p.x > -40 && p.x < w + 40 && p.y > -40 && p.y < h + 40);
      for (const p of threats) {
        const d = Math.hypot(pointer.x - p.x, pointer.y - p.y);
        if (!p.caught && d < lens) p.caught = 1;
        if (p.caught) {
          p.life -= 0.025;
          p.vx *= 0.9;
          p.vy *= 0.9;
          // expanding capture ring
          ctx.globalAlpha = Math.max(0, p.life) * 0.8;
          ctx.strokeStyle = colors.signal;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4 + (1 - p.life) * 22, 0, Math.PI * 2);
          ctx.stroke();
        }
        p.x += p.vx;
        p.y += p.vy;
        ctx.globalAlpha = p.caught ? Math.max(0, p.life) : 0.9;
        ctx.fillStyle = p.caught ? colors.signal : colors.danger;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        // short trail
        if (!p.caught) {
          ctx.globalAlpha = 0.25;
          ctx.strokeStyle = colors.danger;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 18, p.y - p.vy * 18);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (running || reduce) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const onPointer = (e: PointerEvent) => {
      if (!finePointer) return;
      const r = canvas.getBoundingClientRect();
      pointer.tx = e.clientX - r.left;
      pointer.ty = e.clientY - r.top;
      pointer.active = true;
    };

    readColors();
    resize();
    if (reduce) draw(performance.now());

    const ro = new ResizeObserver(() => {
      resize();
      if (reduce) draw(performance.now());
    });
    ro.observe(canvas);

    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    io.observe(canvas);

    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointermove", onPointer, { passive: true });

    // Re-read colors when the theme changes
    const mo = new MutationObserver(() => {
      readColors();
      if (reduce) draw(performance.now());
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className={`block h-full w-full ${className}`} />;
}
