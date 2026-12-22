'use client';

import { useEffect, useRef } from 'react';
import type { ViewId } from '@/data/portfolio';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface ProjPt {
  x: number;
  y: number;
  z: number;
}

interface Face {
  pts: ProjPt[];
  z: number;
  fill: string;
  stroke: string | null;
  lw: number;
  patternKind?: 'hatch' | 'halftone';
  nodePt?: ProjPt;
}

const VIEW_PRESETS: Record<
  ViewId,
  { ox: number; oy: number; scale: number; alpha: number }
> = {
  home: { ox: 0.25, oy: 0.35, scale: 1.0, alpha: 1.0 },
  projects: { ox: 0.5, oy: 0.5, scale: 0.72, alpha: 0.15 },
  experience: { ox: 0.5, oy: 0.5, scale: 0.72, alpha: 0.15 },
  about: { ox: 0.5, oy: 0.5, scale: 0.76, alpha: 0.2 },
};

const C = {
  bg: '#0E1FC8',
  wireRed: 'rgba(220, 230, 255, 0.36)',
  wireRedSoft: 'rgba(130, 225, 255, 0.24)',
  wireBlack: 'rgba(220, 230, 255, 0.28)',
  wireBlackSoft: 'rgba(179, 217, 255, 0.2)',
};

function rotX(p: Vec3, a: number): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: p.x, y: p.y * c - p.z * s, z: p.y * s + p.z * c };
}

function rotY(p: Vec3, a: number): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c };
}

function rotZ(p: Vec3, a: number): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c, z: p.z };
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function norm(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

const LIGHT = norm({ x: -0.42, y: -0.72, z: 0.55 });

function shade(material: string, ndl: number): string {
  switch (material) {
    case 'terra':
      return ndl > 0.72
        ? '#DCE6FF'
        : ndl > 0.45
          ? '#B3CFFF'
          : ndl > 0.24
            ? '#66A3F5'
            : '#1A33B8';
    case 'white':
      return ndl > 0.65 ? '#DCE6FF' : ndl > 0.36 ? '#C4D7FF' : '#A6C4FF';
    case 'salmon':
      return ndl > 0.65 ? '#66A3F5' : ndl > 0.36 ? '#1A33B8' : '#0B1A9E';
    case 'charcoal':
      return ndl > 0.58 ? '#091470' : '#07091A';
    default:
      return ndl > 0.6 ? '#1A33B8' : '#0B1A9E';
  }
}

function transformGlobal(p: Vec3, rx: number, ry: number, rz: number): Vec3 {
  let q = rotX(p, rx);
  q = rotY(q, ry);
  q = rotZ(q, rz);
  return q;
}

export default function ShardCanvas({ activeView }: { activeView: ViewId }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewTargetRef = useRef(VIEW_PRESETS[activeView]);

  useEffect(() => {
    viewTargetRef.current = VIEW_PRESETS[activeView] || VIEW_PRESETS.home;
  }, [activeView]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = reducedMotionQuery.matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId: number | null = null;

    const pointer = { targetX: 0, targetY: 0, x: 0, y: 0 };
    const hashView = window.location.hash.replace('#', '') as ViewId;
    const initialPreset = VIEW_PRESETS[hashView] ?? viewTargetRef.current;
    viewTargetRef.current = initialPreset;
    const viewState = { ...initialPreset };

    /* Deterministic PRNG matching exact static composition */
    let seed = 200309;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    /* 1. 68 Extruded 3D Crystalline Spikes */
    const spikes = Array.from({ length: 68 }, (_, i) => {
      let theta: number;
      if (i < 18) theta = Math.PI * (0.55 + rand() * 0.95);
      else if (i < 38) theta = -0.78 + rand() * 0.85;
      else if (i < 54) theta = Math.PI * 0.35 + (rand() - 0.5) * 0.55;
      else theta = rand() * Math.PI * 2;

      const towardsBottomRight = Math.cos(theta) > 0.38 && Math.sin(theta) > 0.25;
      const rStart = 4 + rand() * 38;
      const len = towardsBottomRight ? 60 + rand() * 140 : 140 + rand() * 440;
      const phi = (rand() - 0.5) * 1.15;
      const baseW = 5 + rand() * 24;
      const baseH = 5 + rand() * 22;
      const tipRatio = rand() < 0.65 ? 0.04 + rand() * 0.14 : 0.25 + rand() * 0.45;
      const sideSkew = (rand() - 0.5) * 0.4;

      const mPick = rand();
      const material =
        mPick < 0.38
          ? 'terra'
          : mPick < 0.64
            ? 'white'
            : mPick < 0.78
              ? 'gray'
              : mPick < 0.89
                ? 'salmon'
                : 'charcoal';

      const stroke =
        material === 'charcoal'
          ? C.wireBlack
          : material === 'white'
            ? C.wireRed
            : material === 'gray'
              ? C.wireBlackSoft
              : '#66B2FF';

      return {
        theta,
        phi,
        rStart,
        len,
        baseW,
        baseH,
        tipRatio,
        sideSkew,
        material,
        stroke,
        lw: 0.6 + rand() * 0.35,
        depthFactor: 0.35 + rand() * 0.85,
        breathPhase: rand() * Math.PI * 2,
        breathSpeed: 0.00035 + rand() * 0.00045,
        breathAmp: 0.015 + rand() * 0.025,
      };
    });

    /* 2. 26 Irregular Floating 3D Polyhedra */
    const polyShards = Array.from({ length: 26 }, () => {
      let ang = rand() * Math.PI * 2;
      if (Math.cos(ang) > 0.35 && Math.sin(ang) > 0.15) ang -= 1.2;
      const dist = 50 + rand() * 340;
      const zPos = (rand() - 0.5) * 260;
      const sz = 18 + rand() * 58;
      const stretch = 1.4 + rand() * 2.4;

      const mPick = rand();
      const material =
        mPick < 0.4
          ? 'terra'
          : mPick < 0.68
            ? 'white'
            : mPick < 0.85
              ? 'gray'
              : 'charcoal';

      return {
        ox: Math.cos(ang) * dist,
        oy: Math.sin(ang) * dist,
        oz: zPos,
        sz,
        stretch,
        rx: rand() * Math.PI,
        ry: rand() * Math.PI,
        rz: rand() * Math.PI,
        spinX: (rand() - 0.5) * 0.00024,
        spinY: (rand() - 0.5) * 0.00028,
        floatPhase: rand() * Math.PI * 2,
        material,
        stroke:
          material === 'white'
            ? C.wireRed
            : material === 'charcoal'
              ? C.wireBlack
              : '#66B2FF',
        depthFactor: 0.4 + rand() * 0.8,
      };
    });

    /* 3. 6 Jagged Directional Ribbons */
    const ribbons = [
      { pts: [[-120, 40, -20], [80, -30, 30], [260, -140, 10], [430, -220, -30], [520, -195, -50]], width: 28, material: 'terra', stroke: '#66B2FF', depth: 0.7 },
      { pts: [[-60, 80, 40], [110, 10, 15], [270, -70, -25], [390, -110, -40]], width: 16, material: 'salmon', stroke: C.wireRedSoft, depth: 0.58 },
      { pts: [[-180, -50, 20], [-20, 30, 50], [140, 115, 20], [240, 165, -20]], width: 20, material: 'white', stroke: C.wireRed, depth: 0.65 },
      { pts: [[-90, -120, -10], [20, -20, 30], [120, 75, 45], [160, 220, 10]], width: 14, material: 'charcoal', stroke: C.wireBlack, depth: 0.76 },
      { pts: [[-200, 150, -30], [-60, 40, 10], [130, -90, 40], [340, -260, 0]], width: 12, material: 'terra', stroke: '#66B2FF', depth: 0.82 },
      { pts: [[-10, 20, 60], [100, -10, 20], [230, -35, -35], [320, -60, -55]], width: 10, material: 'gray', stroke: C.wireBlackSoft, depth: 0.52 },
    ];

    /* 4. 48 Intersecting Wireframe Rays */
    const rays = Array.from({ length: 48 }, (_, i) => {
      const fromCore = i < 34;
      const ang = fromCore
        ? i < 16
          ? -0.85 + rand() * 1.1
          : rand() * Math.PI * 2
        : (rand() > 0.5 ? 0 : Math.PI * 0.5) + (rand() - 0.5) * 0.15;
      const r0 = fromCore ? rand() * 25 : -420 + rand() * 840;
      const len = 260 + rand() * 580;
      const x1 = fromCore ? Math.cos(ang) * r0 : (rand() - 0.5) * 520;
      const y1 = fromCore ? Math.sin(ang) * r0 : (rand() - 0.5) * 420;
      const z1 = (rand() - 0.5) * 180;
      return {
        a: { x: x1, y: y1, z: z1 },
        b: { x: x1 + Math.cos(ang) * len, y: y1 + Math.sin(ang) * len, z: z1 + (rand() - 0.5) * 140 },
        color: i % 3 === 0 ? C.wireBlackSoft : i % 2 === 0 ? C.wireRed : C.wireRedSoft,
        lw: i % 6 === 0 ? 0.95 : 0.6,
        dashed: i % 4 === 0 ? [5, 7] : [],
        depth: 0.3 + rand() * 0.6,
      };
    });

    /* 5. 56 Crosshairs & Floating Debris */
    const debris = Array.from({ length: 56 }, (_, i) => {
      let ang = rand() * Math.PI * 2;
      if (Math.cos(ang) > 0.52 && Math.sin(ang) > 0.38) ang -= 1.4;
      return {
        dist: 45 + rand() * 440,
        ang,
        z: (rand() - 0.5) * 320,
        size: 2.5 + rand() * 9,
        kind: i % 4 === 0 ? 'cross' : i % 3 === 0 ? 'rect' : 'tri',
        color:
          i % 5 === 0
            ? '#050510'
            : i % 2 === 0
              ? '#00FFFF'
              : 'rgba(255, 255, 255, 0.75)',
        rot: rand() * Math.PI * 2,
        speed: 0.00008 + rand() * 0.00018,
        phase: rand() * Math.PI * 2,
        depth: 0.4 + rand() * 0.85,
      };
    });

    /* Subtle bottom-left balancing extensions (added after core PRNG so core cluster stays identical) */
    const bottomLeftRays: Array<{
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      color: string;
      lw: number;
      dashed: number[];
    }> = [
      { x1: 0.24, y1: 0.42, x2: -0.02, y2: 0.96, color: 'rgba(255, 255, 255, 0.30)', lw: 0.7, dashed: [] },
      { x1: 0.22, y1: 0.46, x2: 0.04, y2: 1.02, color: 'rgba(0, 255, 255, 0.26)', lw: 0.65, dashed: [6, 8] },
      { x1: 0.28, y1: 0.44, x2: -0.03, y2: 0.80, color: 'rgba(179, 217, 255, 0.24)', lw: 0.6, dashed: [3, 7] },
      { x1: 0.18, y1: 0.52, x2: -0.02, y2: 0.68, color: 'rgba(255, 255, 255, 0.20)', lw: 0.6, dashed: [] },
      { x1: 0.0, y1: 0.78, x2: 0.44, y2: 0.78, color: 'rgba(255, 255, 255, 0.16)', lw: 0.55, dashed: [4, 10] },
      { x1: 0.12, y1: 0.60, x2: 0.12, y2: 1.02, color: 'rgba(179, 217, 255, 0.18)', lw: 0.55, dashed: [2, 8] },
      { x1: 0.27, y1: 0.58, x2: 0.27, y2: 1.02, color: 'rgba(0, 255, 255, 0.20)', lw: 0.55, dashed: [4, 9] },
      { x1: 0.32, y1: 0.52, x2: 0.14, y2: 1.02, color: 'rgba(255, 255, 255, 0.18)', lw: 0.55, dashed: [] },
    ];

    /* Tiny crosshairs, dots, and micro-triangles in bottom-left empty space */
    const bottomLeftDebris = [
      { x: 0.08, y: 0.68, size: 4.5, kind: 'cross', color: 'rgba(255, 255, 255, 0.55)', phase: 0.2, depth: 0.5 },
      { x: 0.12, y: 0.84, size: 4, kind: 'cross', color: 'rgba(0, 255, 255, 0.6)', phase: 1.1, depth: 0.6 },
      { x: 0.27, y: 0.78, size: 5, kind: 'cross', color: 'rgba(255, 255, 255, 0.5)', phase: 2.3, depth: 0.55 },
      { x: 0.36, y: 0.89, size: 3.5, kind: 'cross', color: 'rgba(179, 217, 255, 0.55)', phase: 3.4, depth: 0.45 },
      { x: 0.06, y: 0.88, size: 3.5, kind: 'tri', color: '#FFFFFF', phase: 0.7, depth: 0.7, rot: -0.4 },
      { x: 0.16, y: 0.74, size: 3, kind: 'tri', color: '#00FFFF', phase: 1.6, depth: 0.65, rot: 0.8 },
      { x: 0.21, y: 0.91, size: 4, kind: 'tri', color: 'rgba(179, 217, 255, 0.75)', phase: 2.8, depth: 0.55, rot: -1.1 },
      { x: 0.32, y: 0.72, size: 2.5, kind: 'tri', color: '#FFFFFF', phase: 3.9, depth: 0.8, rot: 0.3 },
      { x: 0.41, y: 0.82, size: 2.5, kind: 'tri', color: '#66B2FF', phase: 4.5, depth: 0.6, rot: 1.4 },
      { x: 0.04, y: 0.76, size: 1.8, kind: 'dot', color: 'rgba(255, 255, 255, 0.8)', phase: 0.5, depth: 0.5 },
      { x: 0.10, y: 0.93, size: 1.6, kind: 'dot', color: '#00FFFF', phase: 1.8, depth: 0.65 },
      { x: 0.19, y: 0.81, size: 2.0, kind: 'dot', color: 'rgba(255, 255, 255, 0.75)', phase: 2.6, depth: 0.75 },
      { x: 0.24, y: 0.69, size: 1.5, kind: 'dot', color: '#B3D9FF', phase: 3.1, depth: 0.6 },
      { x: 0.29, y: 0.94, size: 1.8, kind: 'dot', color: '#00FFFF', phase: 4.2, depth: 0.5 },
      { x: 0.34, y: 0.84, size: 1.4, kind: 'dot', color: 'rgba(255, 255, 255, 0.7)', phase: 5.0, depth: 0.4 },
      { x: 0.09, y: 0.62, size: 1.7, kind: 'dot', color: '#FFFFFF', phase: 1.2, depth: 0.55 },
      { x: 0.38, y: 0.95, size: 2.8, kind: 'tri', color: 'rgba(255, 255, 255, 0.65)', phase: 2.1, depth: 0.5, rot: -0.7 },
    ];

    function project(p: Vec3, cx: number, cy: number, fov: number, camDist: number, depthFactor: number): ProjPt {
      const paraX = prefersReducedMotion ? 0 : -pointer.x * 10 * depthFactor;
      const paraY = prefersReducedMotion ? 0 : -pointer.y * 7 * depthFactor;
      const z = p.z + camDist;
      const s = fov / Math.max(z, 90);
      return {
        x: cx + p.x * s + paraX,
        y: cy + p.y * s + paraY,
        z,
      };
    }

    function createHatchPattern(): CanvasPattern | null {
      if (!ctx) return null;
      const pCanvas = document.createElement('canvas');
      pCanvas.width = 10;
      pCanvas.height = 10;
      const pCtx = pCanvas.getContext('2d');
      if (!pCtx) return null;
      pCtx.strokeStyle = 'rgba(130, 225, 255, 0.24)';
      pCtx.lineWidth = 0.85;
      pCtx.beginPath();
      pCtx.moveTo(-2, 10);
      pCtx.lineTo(10, -2);
      pCtx.moveTo(0, 12);
      pCtx.lineTo(12, 0);
      pCtx.stroke();
      return ctx.createPattern(pCanvas, 'repeat');
    }

    function createHalftonePattern(): CanvasPattern | null {
      if (!ctx) return null;
      const pCanvas = document.createElement('canvas');
      pCanvas.width = 8;
      pCanvas.height = 8;
      const pCtx = pCanvas.getContext('2d');
      if (!pCtx) return null;
      pCtx.fillStyle = 'rgba(220, 230, 255, 0.28)';
      pCtx.beginPath();
      pCtx.arc(2, 2, 1.05, 0, Math.PI * 2);
      pCtx.arc(6, 6, 0.85, 0, Math.PI * 2);
      pCtx.fill();
      return ctx.createPattern(pCanvas, 'repeat');
    }

    const hatchPattern = createHatchPattern();
    const halftonePattern = createHalftonePattern();

    function pushFace(
      faces: Face[],
      verts3: Vec3[],
      cx: number,
      cy: number,
      fov: number,
      camDist: number,
      depthFactor: number,
      material: string,
      stroke: string,
      lw: number,
      patternKind?: 'hatch' | 'halftone',
      nodeVertIdx?: number
    ) {
      const pts: ProjPt[] = new Array(verts3.length);
      let avgZ = 0;
      for (let i = 0; i < verts3.length; i++) {
        const pr = project(verts3[i], cx, cy, fov, camDist, depthFactor);
        pts[i] = pr;
        avgZ += pr.z;
      }
      avgZ /= verts3.length;
      const n = norm(cross(sub(verts3[1], verts3[0]), sub(verts3[2], verts3[0])));
      const ndl = Math.abs(dot(n, LIGHT));
      const nodePt = nodeVertIdx !== undefined ? pts[nodeVertIdx] : undefined;
      faces.push({ pts, z: avgZ, fill: shade(material, ndl), stroke, lw, patternKind, nodePt });
    }

    function resize() {
      if (!canvas || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawFrame(time: number) {
      if (!ctx) return;
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, width, height);

      pointer.x += (pointer.targetX - pointer.x) * 0.022;
      pointer.y += (pointer.targetY - pointer.y) * 0.022;

      const target = viewTargetRef.current;
      const isPortrait = height > width;
      const targetOx = isPortrait && target === VIEW_PRESETS.home ? 0.38 : target.ox;
      const targetOy = isPortrait && target === VIEW_PRESETS.home ? 0.28 : target.oy;
      const lerp = prefersReducedMotion ? 1 : 0.06;
      viewState.ox += (targetOx - viewState.ox) * lerp;
      viewState.oy += (targetOy - viewState.oy) * lerp;
      viewState.scale += (target.scale - viewState.scale) * lerp;
      viewState.alpha += (target.alpha - viewState.alpha) * lerp;

      const cx = width * viewState.ox;
      const cy = height * viewState.oy;
      const baseSpan = isPortrait ? Math.min(width * 1.15, height * 0.62) : Math.max(width, height) * 0.72;
      const fov = baseSpan * viewState.scale;
      const camDist = 640;

      ctx.save();
      ctx.globalAlpha = viewState.alpha;

      /* Very slow, damped autonomous sway for calm, comfortable viewing */
      const autoTiltY = prefersReducedMotion ? 0 : Math.sin(time * 0.00018) * (isPortrait ? 0.055 : 0.028);
      const autoTiltX = prefersReducedMotion ? 0 : Math.sin(time * 0.00015) * (isPortrait ? 0.04 : 0.022);
      const rx = autoTiltX + (prefersReducedMotion ? 0 : pointer.y * 0.05);
      const ry = autoTiltY + (prefersReducedMotion ? 0 : pointer.x * 0.06);
      const rz = -0.06;

      for (let i = 0; i < rays.length; i++) {
        const r = rays[i];
        const pa = project(transformGlobal(r.a, rx, ry, rz), cx, cy, fov, camDist, r.depth);
        const pb = project(transformGlobal(r.b, rx, ry, rz), cx, cy, fov, camDist, r.depth);
        ctx.beginPath();
        ctx.setLineDash(r.dashed);
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lw;
        ctx.stroke();
      }
      ctx.setLineDash([]);

      const faces: Face[] = [];

      for (let i = 0; i < spikes.length; i++) {
        const sp = spikes[i];
        const breathe = prefersReducedMotion ? 0 : Math.sin(time * sp.breathSpeed * 0.4 + sp.breathPhase) * (sp.breathAmp * 0.45);
        const th = sp.theta + breathe;
        const ph = sp.phi + breathe * 0.6;
        const cT = Math.cos(th), sT = Math.sin(th);
        const cP = Math.cos(ph), sP = Math.sin(ph);

        const dir = { x: cT * cP, y: sT * cP, z: sP };
        const up = { x: -sT, y: cT, z: 0 };
        const side = norm(cross(dir, up));

        const r0 = sp.rStart;
        const r1 = sp.rStart + sp.len * (prefersReducedMotion ? 1 : 1 + Math.sin(time * 0.0002 + sp.breathPhase) * 0.012);
        const bw = sp.baseW, bh = sp.baseH;
        const tw = bw * sp.tipRatio, thh = bh * sp.tipRatio;
        const sk = sp.sideSkew * sp.len * 0.15;

        const mkPt = (r: number, u: number, v: number, skewAmt: number) =>
          transformGlobal(
            {
              x: dir.x * r + up.x * u + side.x * (v + skewAmt),
              y: dir.y * r + up.y * u + side.y * (v + skewAmt),
              z: dir.z * r + up.z * u + side.z * (v + skewAmt),
            },
            rx,
            ry,
            rz
          );

        const b0 = mkPt(r0, -bh, -bw, 0);
        const b1 = mkPt(r0, bh, -bw, 0);
        const b2 = mkPt(r0, bh, bw, 0);
        const b3 = mkPt(r0, -bh, bw, 0);
        const t0 = mkPt(r1, -thh, -tw, sk);
        const t1 = mkPt(r1, thh, -tw, sk);
        const t2 = mkPt(r1, thh, tw, sk);
        const t3 = mkPt(r1, -thh, tw, sk);

        const spikePattern =
          i === 2 || i === 19 ? 'hatch' : i === 11 ? 'halftone' : undefined;
        const spikeNode = i % 7 === 0 ? 2 : undefined;

        pushFace(faces, [b0, b1, t1, t0], cx, cy, fov, camDist, sp.depthFactor, sp.material, sp.stroke, sp.lw, spikePattern, spikeNode);
        pushFace(faces, [b1, b2, t2, t1], cx, cy, fov, camDist, sp.depthFactor, sp.material === 'terra' ? 'charcoal' : sp.material, sp.stroke, sp.lw);
        pushFace(faces, [b2, b3, t3, t2], cx, cy, fov, camDist, sp.depthFactor, sp.material === 'terra' ? 'white' : 'gray', sp.stroke, sp.lw, i === 6 ? 'halftone' : undefined, i % 9 === 0 ? 2 : undefined);
        pushFace(faces, [b3, b0, t0, t3], cx, cy, fov, camDist, sp.depthFactor, sp.material, sp.stroke, sp.lw);
      }

      for (let i = 0; i < polyShards.length; i++) {
        const sh = polyShards[i];
        const fY = prefersReducedMotion ? 0 : Math.sin(time * 0.0002 + sh.floatPhase) * 4;
        const arx = sh.rx + (prefersReducedMotion ? 0 : time * sh.spinX * 0.35);
        const ary = sh.ry + (prefersReducedMotion ? 0 : time * sh.spinY * 0.35);
        const s = sh.sz, st = sh.stretch;

        const raw: Vec3[] = [
          { x: -s * st, y: -s * 0.3, z: -s * 0.4 },
          { x: s * st * 0.8, y: -s * 0.6, z: -s * 0.2 },
          { x: s * st, y: s * 0.45, z: s * 0.35 },
          { x: -s * 0.5, y: s * 0.7, z: s * 0.5 },
          { x: 0, y: -s * 0.2, z: s * 0.9 },
        ];

        const v = raw.map((pt) => {
          let p = rotX(pt, arx);
          p = rotY(p, ary);
          p = rotZ(p, sh.rz);
          return transformGlobal({ x: p.x + sh.ox, y: p.y + sh.oy + fY, z: p.z + sh.oz }, rx, ry, rz);
        });

        const polyPattern = i === 0 || i === 8 ? 'hatch' : i === 4 ? 'halftone' : undefined;
        const polyNode = i % 4 === 0 ? 2 : undefined;

        pushFace(faces, [v[0], v[1], v[4]], cx, cy, fov, camDist, sh.depthFactor, sh.material, sh.stroke, 0.75, polyPattern, polyNode);
        pushFace(faces, [v[1], v[2], v[4]], cx, cy, fov, camDist, sh.depthFactor, sh.material === 'terra' ? 'white' : 'gray', sh.stroke, 0.75);
        pushFace(faces, [v[2], v[3], v[4]], cx, cy, fov, camDist, sh.depthFactor, 'charcoal', C.wireBlack, 0.65);
        pushFace(faces, [v[3], v[0], v[4]], cx, cy, fov, camDist, sh.depthFactor, sh.material, sh.stroke, 0.75);
        pushFace(faces, [v[0], v[1], v[2], v[3]], cx, cy, fov, camDist, sh.depthFactor, sh.material, sh.stroke, 0.75, polyPattern);
      }

      for (let r = 0; r < ribbons.length; r++) {
        const rb = ribbons[r];
        const wave = prefersReducedMotion ? 0 : Math.sin(time * 0.00018 + r) * 3;
        for (let i = 0; i < rb.pts.length - 1; i++) {
          const a = rb.pts[i];
          const b = rb.pts[i + 1];
          const p0 = transformGlobal({ x: a[0], y: a[1] + wave, z: a[2] }, rx, ry, rz);
          const p1 = transformGlobal({ x: b[0], y: b[1] + wave * 0.8, z: b[2] }, rx, ry, rz);
          const p2 = transformGlobal({ x: b[0] + rb.width * 0.4, y: b[1] + rb.width + wave * 0.8, z: b[2] - rb.width * 0.6 }, rx, ry, rz);
          const p3 = transformGlobal({ x: a[0] + rb.width * 0.4, y: a[1] + rb.width + wave, z: a[2] - rb.width * 0.6 }, rx, ry, rz);
          pushFace(faces, [p0, p1, p2, p3], cx, cy, fov, camDist, rb.depth, rb.material, rb.stroke, 0.65);
        }
      }

      faces.sort((a, b) => b.z - a.z);

      for (let i = 0; i < faces.length; i++) {
        const f = faces[i];
        ctx.beginPath();
        ctx.moveTo(f.pts[0].x, f.pts[0].y);
        for (let j = 1; j < f.pts.length; j++) {
          ctx.lineTo(f.pts[j].x, f.pts[j].y);
        }
        ctx.closePath();
        ctx.fillStyle = f.fill;
        ctx.fill();
        if (f.patternKind) {
          const pat = f.patternKind === 'hatch' ? hatchPattern : halftonePattern;
          if (pat) {
            ctx.fillStyle = pat;
            ctx.fill();
          }
        }
        if (f.stroke) {
          ctx.strokeStyle = f.stroke;
          ctx.lineWidth = f.lw;
          ctx.stroke();
        }
        if (f.nodePt) {
          const np = f.nodePt;
          ctx.fillStyle = '#82E1FF';
          ctx.fillRect(np.x - 1.5, np.y - 1.5, 3, 3);
          ctx.strokeStyle = 'rgba(220, 230, 255, 0.65)';
          ctx.lineWidth = 0.75;
          ctx.strokeRect(np.x - 3.5, np.y - 3.5, 7, 7);
        }
      }

      for (let i = 0; i < debris.length; i++) {
        const d = debris[i];
        const pulse = prefersReducedMotion ? 0 : Math.sin(time * 0.0007 + d.phase) * 14;
        const dist = d.dist + pulse;
        const pt = project(
          transformGlobal(
            { x: Math.cos(d.ang) * dist, y: Math.sin(d.ang) * dist, z: d.z },
            rx,
            ry,
            rz
          ),
          cx,
          cy,
          fov,
          camDist,
          d.depth
        );
        const sz = d.size;

        if (d.kind === 'cross') {
          ctx.strokeStyle = d.color;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(pt.x - sz, pt.y);
          ctx.lineTo(pt.x + sz, pt.y);
          ctx.moveTo(pt.x, pt.y - sz);
          ctx.lineTo(pt.x, pt.y + sz);
          ctx.stroke();
        } else if (d.kind === 'rect') {
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(d.rot + (prefersReducedMotion ? 0 : time * d.speed));
          ctx.fillStyle = d.color;
          ctx.fillRect(-sz * 0.7, -sz * 0.28, sz * 1.4, sz * 0.56);
          ctx.restore();
        } else {
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(d.rot + (prefersReducedMotion ? 0 : time * d.speed * 1.4));
          ctx.beginPath();
          ctx.moveTo(sz, 0);
          ctx.lineTo(-sz * 0.6, sz * 0.5);
          ctx.lineTo(-sz * 0.4, -sz * 0.45);
          ctx.closePath();
          ctx.fillStyle = d.color;
          ctx.fill();
          ctx.restore();
        }
      }

      ctx.restore();

      /* Subtle bottom-left balancing layer (fades with activeView, keeps bottom-right crisp) */
      if (viewState.alpha > 0.05) {
        ctx.save();
        ctx.globalAlpha = viewState.alpha;

        const rOffX = prefersReducedMotion ? 0 : -pointer.x * 16;
        const rOffY = prefersReducedMotion ? 0 : -pointer.y * 12;

        // Extended wireframe guide rays to bottom-left edges
        for (let i = 0; i < bottomLeftRays.length; i++) {
          const r = bottomLeftRays[i];
          ctx.beginPath();
          ctx.setLineDash(r.dashed);
          ctx.moveTo(r.x1 * width + rOffX * 0.5, r.y1 * height + rOffY * 0.5);
          ctx.lineTo(r.x2 * width + rOffX * 0.8, r.y2 * height + rOffY * 0.8);
          ctx.strokeStyle = r.color;
          ctx.lineWidth = r.lw;
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Bottom-left floating micro-debris (crosshairs, tiny triangles, dots)
        for (let i = 0; i < bottomLeftDebris.length; i++) {
          const d = bottomLeftDebris[i];
          const driftX = prefersReducedMotion ? 0 : Math.sin(time * 0.0005 + d.phase) * 7;
          const driftY = prefersReducedMotion ? 0 : Math.cos(time * 0.00045 + d.phase) * 5;
          const px = d.x * width + rOffX * d.depth + driftX;
          const py = d.y * height + rOffY * d.depth + driftY;

          if (d.kind === 'cross') {
            ctx.strokeStyle = d.color;
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(px - d.size, py);
            ctx.lineTo(px + d.size, py);
            ctx.moveTo(px, py - d.size);
            ctx.lineTo(px, py + d.size);
            ctx.stroke();
          } else if (d.kind === 'dot') {
            ctx.fillStyle = d.color;
            ctx.beginPath();
            ctx.arc(px, py, d.size, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate((d.rot ?? 0) + (prefersReducedMotion ? 0 : time * 0.00018));
            ctx.beginPath();
            ctx.moveTo(d.size, 0);
            ctx.lineTo(-d.size * 0.65, d.size * 0.52);
            ctx.lineTo(-d.size * 0.4, -d.size * 0.48);
            ctx.closePath();
            ctx.fillStyle = d.color;
            ctx.fill();
            ctx.restore();
          }
        }

        ctx.restore();
      }
    }

    function loop(time: number) {
      drawFrame(time);
      rafId = window.requestAnimationFrame(loop);
    }

    function start() {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (prefersReducedMotion) drawFrame(0);
      else rafId = window.requestAnimationFrame(loop);
    }

    const handlePointerMove = (e: PointerEvent) => {
      if (width === 0 || height === 0) return;
      pointer.targetX = (e.clientX / width) * 2 - 1;
      pointer.targetY = (e.clientY / height) * 2 - 1;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (width === 0 || height === 0 || e.touches.length === 0) return;
      const t = e.touches[0];
      pointer.targetX = (t.clientX / width) * 2 - 1;
      pointer.targetY = (t.clientY / height) * 2 - 1;
    };

    const handlePointerLeave = () => {
      pointer.targetX = 0;
      pointer.targetY = 0;
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else {
        start();
      }
    };

    const handleReducedMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
      start();
    };

    resize();
    start();

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('touchstart', handleTouchMove, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handlePointerLeave, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    reducedMotionQuery.addEventListener('change', handleReducedMotionChange);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchstart', handleTouchMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handlePointerLeave);
      window.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      reducedMotionQuery.removeEventListener('change', handleReducedMotionChange);
    };
  }, []);

  return <canvas ref={canvasRef} className="bg-shards" aria-hidden="true" />;
}
