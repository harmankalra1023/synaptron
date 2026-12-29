"use client";

import React, { useEffect, useRef } from "react";

interface SynapseNode {
  angle: number;
  orbitX: number;
  orbitY: number;
  speed: number;
  radius: number;
  hue: "cyan" | "violet" | "magenta";
  phase: number;
  layer: number;
}

/**
 * Living, logo-inspired Canvas2D background featuring layered breathing
 * cyan -> violet -> magenta lotus petals, flowing infinity ribbons,
 * orbiting synapse nodes with energy threads, smooth mouse parallax,
 * and scroll depth. Respects prefers-reduced-motion.
 */
export function SynapseBackground({
  intensity = "normal",
}: {
  intensity?: "subtle" | "normal";
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    let disposed = false;

    // Smooth mouse parallax & scroll depth state
    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;
    let targetScroll = window.scrollY || 0;
    let scrollY = targetScroll;

    const energy = intensity === "subtle" ? 0.85 : 1.0;

    // Orbiting synapse nodes across 3 synchronized layers
    const nodes: SynapseNode[] = Array.from({ length: 34 }, (_, i) => {
      const layer = i % 3;
      const spread = 0.24 + layer * 0.14;
      const hues: Array<"cyan" | "violet" | "magenta"> = ["cyan", "violet", "magenta"];
      return {
        angle: (i / 34) * Math.PI * 2,
        orbitX: spread + ((i * 17) % 10) * 0.015,
        orbitY: spread * 0.72 + ((i * 13) % 10) * 0.012,
        speed: (layer === 1 ? -1 : 1) * (0.08 + (i % 5) * 0.016),
        radius: 1.7 + (i % 3) * 0.85,
        hue: hues[i % 3],
        phase: (i / 34) * Math.PI * 2,
        layer,
      };
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e: PointerEvent) => {
      targetMouseX = (e.clientX / Math.max(width, 1) - 0.5) * 2;
      targetMouseY = (e.clientY / Math.max(height, 1) - 0.5) * 2;
    };

    const onScroll = () => {
      targetScroll = window.scrollY || 0;
    };

    resize();
    window.addEventListener("resize", resize);
    if (!prefersReduced) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    const drawLotusLayer = (
      cx: number,
      cy: number,
      baseRadius: number,
      time: number,
      layerIndex: number
    ) => {
      const breathe = 1 + Math.sin(time * (0.55 + layerIndex * 0.12) + layerIndex * 1.1) * 0.045;
      const sway = Math.sin(time * 0.28 + layerIndex * 0.8) * 0.07;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(sway);
      ctx.scale(breathe, breathe);

      const grad = ctx.createLinearGradient(-baseRadius, -baseRadius * 0.6, baseRadius, baseRadius * 0.6);
      grad.addColorStop(0, `rgba(0, 217, 255, ${(0.28 - layerIndex * 0.05) * energy})`);
      grad.addColorStop(0.5, `rgba(157, 78, 221, ${(0.24 - layerIndex * 0.04) * energy})`);
      grad.addColorStop(1, `rgba(224, 64, 251, ${(0.27 - layerIndex * 0.05) * energy})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = layerIndex === 0 ? 1.8 : 1.15;

      // Flowing Synaptron lotus petals
      const petalAngles = layerIndex === 0 ? [-1.05, -0.52, 0, 0.52, 1.05] : [-0.78, -0.26, 0.26, 0.78];
      for (let i = 0; i < petalAngles.length; i++) {
        const angle = petalAngles[i] + Math.sin(time * 0.4 + i) * 0.03;
        ctx.save();
        ctx.rotate(angle);
        const len =
          baseRadius *
          (layerIndex === 0
            ? i === 2
              ? 0.96
              : i === 1 || i === 3
                ? 0.82
                : 0.66
            : 0.74);
        const w = len * (layerIndex === 0 ? 0.27 : 0.22);

        ctx.beginPath();
        ctx.moveTo(0, baseRadius * 0.16);
        ctx.bezierCurveTo(-w, -len * 0.18, -w * 0.76, -len * 0.72, 0, -len);
        ctx.bezierCurveTo(w * 0.76, -len * 0.72, w, -len * 0.18, 0, baseRadius * 0.16);
        ctx.stroke();

        // Faint luminous petal fill
        const fillGrad = ctx.createLinearGradient(0, baseRadius * 0.1, 0, -len);
        fillGrad.addColorStop(0, "rgba(0, 217, 255, 0)");
        fillGrad.addColorStop(
          0.55,
          i < petalAngles.length / 2
            ? `rgba(0, 217, 255, ${0.045 * energy})`
            : `rgba(224, 64, 251, ${0.042 * energy})`
        );
        fillGrad.addColorStop(1, "rgba(157, 78, 221, 0)");
        ctx.fillStyle = fillGrad;
        ctx.fill();
        ctx.restore();
      }

      // Signature infinity ribbon flowing across base
      const rx = baseRadius * (layerIndex === 0 ? 0.98 : 1.18);
      const ry = baseRadius * (layerIndex === 0 ? 0.34 : 0.42);
      const yOff = baseRadius * 0.16;
      const ribbonWave = Math.sin(time * 0.65 + layerIndex) * baseRadius * 0.035;

      ctx.beginPath();
      ctx.moveTo(-rx, yOff + ribbonWave);
      ctx.bezierCurveTo(-rx, yOff - ry, -rx * 0.32, yOff - ry, 0, yOff);
      ctx.bezierCurveTo(rx * 0.32, yOff + ry, rx, yOff + ry, rx, yOff - ribbonWave);
      ctx.bezierCurveTo(rx, yOff - ry, rx * 0.32, yOff - ry, 0, yOff);
      ctx.bezierCurveTo(-rx * 0.32, yOff + ry, -rx, yOff + ry, -rx, yOff + ribbonWave);
      ctx.strokeStyle = grad;
      ctx.lineWidth = layerIndex === 0 ? 2.2 : 1.25;
      ctx.stroke();

      // Subtle traveling energy bead along the infinity ribbon
      const beadT = (time * 0.42 + layerIndex * 1.9) % (Math.PI * 2);
      const denom = 1 + Math.sin(beadT) * Math.sin(beadT);
      const bx = (rx * 0.94 * Math.cos(beadT)) / denom;
      const by = yOff + (ry * 0.62 * Math.sin(beadT) * Math.cos(beadT)) / denom;
      const beadGrad = ctx.createRadialGradient(bx, by, 0, bx, by, 18);
      beadGrad.addColorStop(0, bx < 0 ? `rgba(0, 217, 255, ${0.42 * energy})` : `rgba(224, 64, 251, ${0.42 * energy})`);
      beadGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = beadGrad;
      ctx.beginPath();
      ctx.arc(bx, by, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawFrame = (timestamp: number) => {
      if (disposed) return;
      const time = timestamp * 0.001;

      // Smooth lerp toward mouse & scroll
      mouseX += (targetMouseX - mouseX) * 0.05;
      mouseY += (targetMouseY - mouseY) * 0.05;
      scrollY += (targetScroll - scrollY) * 0.07;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5 + mouseX * 26;
      const cy = height * 0.5 + mouseY * 18 - (scrollY * 0.06) % 120;
      const baseRadius = Math.min(width, height) * 0.42;

      // Soft ambient dual aura gliding with the lotus
      const cyanAura = ctx.createRadialGradient(
        cx - baseRadius * 0.55,
        cy + Math.sin(time * 0.35) * 28,
        0,
        cx - baseRadius * 0.55,
        cy,
        baseRadius * 1.15
      );
      cyanAura.addColorStop(0, `rgba(0, 217, 255, ${0.1 * energy})`);
      cyanAura.addColorStop(1, "rgba(4, 3, 22, 0)");
      ctx.fillStyle = cyanAura;
      ctx.fillRect(0, 0, width, height);

      const magentaAura = ctx.createRadialGradient(
        cx + baseRadius * 0.58,
        cy - Math.cos(time * 0.32) * 24,
        0,
        cx + baseRadius * 0.58,
        cy,
        baseRadius * 1.1
      );
      magentaAura.addColorStop(0, `rgba(224, 64, 251, ${0.095 * energy})`);
      magentaAura.addColorStop(1, "rgba(4, 3, 22, 0)");
      ctx.fillStyle = magentaAura;
      ctx.fillRect(0, 0, width, height);

      // Two synchronized breathing lotus layers with depth offset
      drawLotusLayer(cx - mouseX * 8, cy - mouseY * 6, baseRadius * 1.16, time, 1);
      drawLotusLayer(cx, cy, baseRadius, time, 0);

      // Orbiting synapse nodes & connecting energy lines
      const screenNodes: Array<{ x: number; y: number; hue: SynapseNode["hue"]; r: number; pulse: number }> = [];
      for (const n of nodes) {
        const a = n.angle + time * n.speed;
        const depth = (n.layer + 1) * 14;
        const x =
          width * 0.5 +
          Math.cos(a) * width * n.orbitX +
          Math.sin(time * 0.4 + n.phase) * 18 +
          mouseX * depth;
        const y =
          height * 0.5 +
          Math.sin(a) * height * n.orbitY +
          Math.cos(time * 0.35 + n.phase) * 14 +
          mouseY * depth * 0.7 -
          ((scrollY * (0.04 + n.layer * 0.02)) % 90);
        const pulse = 0.65 + 0.35 * Math.sin(time * 1.8 + n.phase);
        screenNodes.push({ x, y, hue: n.hue, r: n.radius, pulse });
      }

      const maxDist = Math.min(200, width * 0.16 + 50);
      for (let i = 0; i < screenNodes.length; i++) {
        const a = screenNodes[i];
        for (let j = i + 1; j < screenNodes.length; j++) {
          const b = screenNodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.22 * energy;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle =
              a.hue === "cyan" && b.hue === "cyan"
                ? `rgba(0, 217, 255, ${alpha})`
                : a.hue === "magenta" || b.hue === "magenta"
                  ? `rgba(224, 64, 251, ${alpha * 0.85})`
                  : `rgba(157, 78, 221, ${alpha})`;
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }
        }
      }

      for (const s of screenNodes) {
        const glowColor =
          s.hue === "cyan"
            ? `rgba(0, 217, 255, ${0.32 * s.pulse * energy})`
            : s.hue === "violet"
              ? `rgba(157, 78, 221, ${0.32 * s.pulse * energy})`
              : `rgba(224, 64, 251, ${0.3 * s.pulse * energy})`;

        const coreColor =
          s.hue === "cyan"
            ? `rgba(120, 238, 255, ${0.55 * s.pulse * energy})`
            : s.hue === "violet"
              ? `rgba(200, 155, 255, ${0.5 * s.pulse * energy})`
              : `rgba(242, 145, 255, ${0.52 * s.pulse * energy})`;

        const halo = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 5);
        halo.addColorStop(0, glowColor);
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft dark readability vignette across center so text stays effortless to read
      const vignette = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.14,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.72
      );
      vignette.addColorStop(0, "rgba(4, 3, 22, 0.28)");
      vignette.addColorStop(1, "rgba(4, 3, 22, 0.62)");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);

      if (!prefersReduced) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(1800);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, [intensity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
