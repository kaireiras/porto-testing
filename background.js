/* Dense, explosive 3D Y2K vector shard burst
 * Real 3D extruded polyhedra, crystalline spikes, needle shards, jagged ribbons,
 * wireframe rays, crosshairs, and floating splinters originating at (0.25, 0.35).
 */
(() => {
  const canvas = document.getElementById('bg-shards');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReducedMotion = reducedMotionQuery.matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;

  /* Smooth mouse parallax state (-1..1) */
  const pointer = { targetX: 0, targetY: 0, x: 0, y: 0 };

  /* Smooth view-reactive state: full explosion on home, calm faded shift on sub-views */
  const VIEW_PRESETS = {
    home: { ox: 0.25, oy: 0.35, scale: 1.0, alpha: 1.0 },
    projects: { ox: 0.90, oy: 0.88, scale: 0.72, alpha: 0.18 },
    experience: { ox: 0.90, oy: 0.88, scale: 0.72, alpha: 0.18 },
    about: { ox: 0.84, oy: 0.62, scale: 0.80, alpha: 0.22 },
  };
  const initialHash = window.location.hash.replace('#', '');
  const initialPreset = VIEW_PRESETS[initialHash] || VIEW_PRESETS.home;
  const viewState = {
    ox: initialPreset.ox,
    oy: initialPreset.oy,
    scale: initialPreset.scale,
    alpha: initialPreset.alpha,
    targetOx: initialPreset.ox,
    targetOy: initialPreset.oy,
    targetScale: initialPreset.scale,
    targetAlpha: initialPreset.alpha,
  };

  function applyViewTarget(viewName) {
    const preset = VIEW_PRESETS[viewName] || VIEW_PRESETS.home;
    viewState.targetOx = preset.ox;
    viewState.targetOy = preset.oy;
    viewState.targetScale = preset.scale;
    viewState.targetAlpha = preset.alpha;
    if (prefersReducedMotion) {
      viewState.ox = preset.ox;
      viewState.oy = preset.oy;
      viewState.scale = preset.scale;
      viewState.alpha = preset.alpha;
      drawFrame(0);
    }
  }

  /* High-contrast electric blue Y2K palette on pure #0000FF */
  const C = {
    bg: '#0000FF',
    white: '#FFFFFF',
    offWhite: '#B3D9FF',
    grayLight: '#1A33CC',
    grayMid: '#0000B3',
    terracotta: '#FFFFFF',
    terracottaBright: '#FFFFFF',
    rust: '#B3D9FF',
    rustDark: '#66B2FF',
    salmon: '#66B2FF',
    charcoal: '#050510',
    charcoalSoft: '#000080',
    wireRed: 'rgba(255, 255, 255, 0.45)',
    wireRedSoft: 'rgba(0, 255, 255, 0.32)',
    wireBlack: 'rgba(255, 255, 255, 0.35)',
    wireBlackSoft: 'rgba(179, 217, 255, 0.24)',
  };

  /* Deterministic PRNG */
  let seed = 200309;
  function rand() {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  }

  /* 3D vector helpers */
  function rotX(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return { x: p.x, y: p.y * c - p.z * s, z: p.y * s + p.z * c };
  }
  function rotY(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c };
  }
  function rotZ(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return { x: p.x * c - p.y * s, y: p.x * s + p.y * c, z: p.z };
  }
  function sub(a, b) {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
  }
  function cross(a, b) {
    return {
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x,
    };
  }
  function dot(a, b) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
  }
  function norm(v) {
    const len = Math.hypot(v.x, v.y, v.z) || 1;
    return { x: v.x / len, y: v.y / len, z: v.z / len };
  }

  const LIGHT = norm({ x: -0.42, y: -0.72, z: 0.55 });

  function project(p, cx, cy, fov, camDist, depthFactor) {
    const paraX = prefersReducedMotion ? 0 : -pointer.x * 26 * depthFactor;
    const paraY = prefersReducedMotion ? 0 : -pointer.y * 18 * depthFactor;
    const z = p.z + camDist;
    const s = fov / Math.max(z, 90);
    return {
      x: cx + p.x * s + paraX,
      y: cy + p.y * s + paraY,
      z,
    };
  }

  /* Color selector by material family & directional light intensity */
  function shade(material, ndl, isBack) {
    if (isBack && rand() > 0.7) return C.charcoal;
    switch (material) {
      case 'terra':
        return ndl > 0.72 ? '#FFFFFF' : ndl > 0.45 ? '#B3D9FF' : ndl > 0.24 ? '#66B2FF' : '#1A33CC';
      case 'white':
        return ndl > 0.65 ? '#FFFFFF' : ndl > 0.36 ? '#E0E7FF' : '#B3D9FF';
      case 'salmon':
        return ndl > 0.65 ? '#66B2FF' : ndl > 0.36 ? '#1A33CC' : '#0000B3';
      case 'charcoal':
        return ndl > 0.58 ? '#000080' : '#050510';
      default:
        return ndl > 0.6 ? '#1A33CC' : '#0000B3';
    }
  }

  function pushFace(faces, verts3, cx, cy, fov, camDist, depthFactor, material, stroke, lw, forceFill) {
    const pts = new Array(verts3.length);
    let avgZ = 0;
    for (let i = 0; i < verts3.length; i++) {
      const pr = project(verts3[i], cx, cy, fov, camDist, depthFactor);
      pts[i] = pr;
      avgZ += pr.z;
    }
    avgZ /= verts3.length;

    let fill = forceFill;
    if (!fill) {
      const n = norm(cross(sub(verts3[1], verts3[0]), sub(verts3[2], verts3[0])));
      const ndl = Math.abs(dot(n, LIGHT));
      fill = shade(material, ndl, false);
    }

    faces.push({ pts, z: avgZ, fill, stroke, lw });
  }

  /* ----------------------------------------------------------
     1. Extruded 3D Crystalline Spikes & Beams (68 elements)
     Originates from (0,0,0) in core space -> projects to (0.25, 0.35)
     ---------------------------------------------------------- */
  const SPIKE_COUNT = 68;
  const spikes = [];
  for (let i = 0; i < SPIKE_COUNT; i++) {
    let theta;
    if (i < 18) {
      // Dramatic bleeding spikes plunging left, up-left, and down-left
      theta = Math.PI * (0.55 + rand() * 0.95);
    } else if (i < 38) {
      // Aggressive spears shooting far up-right
      theta = -0.78 + rand() * 0.85;
    } else if (i < 54) {
      // Dense downward & bottom-edge bleeding shards
      theta = Math.PI * 0.35 + (rand() - 0.5) * 0.55;
    } else {
      // Full radial core density
      theta = rand() * Math.PI * 2;
    }

    // Steer away from lower-right corner (projects / experience / about)
    const dirX = Math.cos(theta);
    const dirY = Math.sin(theta);
    const towardsBottomRight = dirX > 0.38 && dirY > 0.25;

    const rStart = 4 + rand() * 38;
    const len = towardsBottomRight
      ? 60 + rand() * 140
      : 140 + rand() * 440;

    const phi = (rand() - 0.5) * 1.15; // 3D pitch depth
    const baseW = 5 + rand() * 24;
    const baseH = 5 + rand() * 22;
    const tipRatio = rand() < 0.65 ? 0.04 + rand() * 0.14 : 0.25 + rand() * 0.45;
    const sideSkew = (rand() - 0.5) * 0.4;

    const mPick = rand();
    const material =
      mPick < 0.38 ? 'terra' :
      mPick < 0.64 ? 'white' :
      mPick < 0.78 ? 'gray' :
      mPick < 0.89 ? 'salmon' : 'charcoal';

    const stroke =
      material === 'charcoal' ? C.wireBlack :
      material === 'white' ? C.wireRed :
      material === 'gray' ? C.wireBlackSoft : C.rustDark;

    spikes.push({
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
    });
  }

  /* ----------------------------------------------------------
     2. Irregular Floating 3D Polyhedra & Shards (26 elements)
     ---------------------------------------------------------- */
  const SHARD_COUNT = 26;
  const polyShards = [];
  for (let i = 0; i < SHARD_COUNT; i++) {
    let ang = rand() * Math.PI * 2;
    // Keep bottom-right clean
    if (Math.cos(ang) > 0.35 && Math.sin(ang) > 0.15) ang -= 1.2;

    const dist = 50 + rand() * 340;
    const zPos = (rand() - 0.5) * 260;
    const sz = 18 + rand() * 58;
    const stretch = 1.4 + rand() * 2.4;

    const mPick = rand();
    const material =
      mPick < 0.4 ? 'terra' :
      mPick < 0.68 ? 'white' :
      mPick < 0.85 ? 'gray' : 'charcoal';

    polyShards.push({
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
      stroke: material === 'white' ? C.wireRed : material === 'charcoal' ? C.wireBlack : C.rustDark,
      depthFactor: 0.4 + rand() * 0.8,
    });
  }

  /* ----------------------------------------------------------
     3. Jagged Directional Ribbons slicing diagonally (6 major ribbons)
     ---------------------------------------------------------- */
  const RIBBONS = [
    { pts: [[-120, 40, -20], [80, -30, 30], [260, -140, 10], [430, -220, -30], [520, -195, -50]], width: 28, material: 'terra', stroke: C.rustDark, depth: 0.7 },
    { pts: [[-60, 80, 40], [110, 10, 15], [270, -70, -25], [390, -110, -40]], width: 16, material: 'salmon', stroke: C.wireRedSoft, depth: 0.58 },
    { pts: [[-180, -50, 20], [-20, 30, 50], [140, 115, 20], [240, 165, -20]], width: 20, material: 'white', stroke: C.wireRed, depth: 0.65 },
    { pts: [[-90, -120, -10], [20, -20, 30], [120, 75, 45], [160, 220, 10]], width: 14, material: 'charcoal', stroke: C.wireBlack, depth: 0.76 },
    { pts: [[-200, 150, -30], [-60, 40, 10], [130, -90, 40], [340, -260, 0]], width: 12, material: 'terra', stroke: C.rustDark, depth: 0.82 },
    { pts: [[-10, 20, 60], [100, -10, 20], [230, -35, -35], [320, -60, -55]], width: 10, material: 'gray', stroke: C.wireBlackSoft, depth: 0.52 },
  ];

  /* ----------------------------------------------------------
     4. Intersecting Wireframe Rays & Dashed Technical Guides (48 lines)
     ---------------------------------------------------------- */
  const RAYS = [];
  for (let i = 0; i < 48; i++) {
    const fromCore = i < 34;
    const ang = fromCore
      ? (i < 16 ? -0.85 + rand() * 1.1 : rand() * Math.PI * 2)
      : (rand() > 0.5 ? 0 : Math.PI * 0.5) + (rand() - 0.5) * 0.15;
    const r0 = fromCore ? rand() * 25 : -420 + rand() * 840;
    const len = 260 + rand() * 580;
    const x1 = fromCore ? Math.cos(ang) * r0 : (rand() - 0.5) * 520;
    const y1 = fromCore ? Math.sin(ang) * r0 : (rand() - 0.5) * 420;
    const z1 = (rand() - 0.5) * 180;
    RAYS.push({
      a: { x: x1, y: y1, z: z1 },
      b: { x: x1 + Math.cos(ang) * len, y: y1 + Math.sin(ang) * len, z: z1 + (rand() - 0.5) * 140 },
      color: i % 3 === 0 ? C.wireBlackSoft : i % 2 === 0 ? C.wireRed : C.wireRedSoft,
      lw: i % 6 === 0 ? 0.95 : 0.6,
      dashed: i % 4 === 0 ? [5, 7] : [],
      depth: 0.3 + rand() * 0.6,
    });
  }

  /* ----------------------------------------------------------
     5. Crosshairs (+) & Tiny Floating Debris Splinters (56 elements)
     ---------------------------------------------------------- */
  const DEBRIS = Array.from({ length: 56 }, (_, i) => {
    let ang = rand() * Math.PI * 2;
    if (Math.cos(ang) > 0.52 && Math.sin(ang) > 0.38) ang -= 1.4;
    return {
      dist: 45 + rand() * 440,
      ang,
      z: (rand() - 0.5) * 320,
      size: 2.5 + rand() * 9,
      kind: i % 4 === 0 ? 'cross' : i % 3 === 0 ? 'rect' : 'tri',
      color: i % 5 === 0 ? '#050510' : i % 2 === 0 ? '#00FFFF' : 'rgba(255, 255, 255, 0.75)',
      rot: rand() * Math.PI * 2,
      speed: 0.00008 + rand() * 0.00018,
      phase: rand() * Math.PI * 2,
      depth: 0.4 + rand() * 0.85,
    };
  });

  function transformGlobal(p, rx, ry, rz) {
    let q = rotX(p, rx);
    q = rotY(q, ry);
    q = rotZ(q, rz);
    return q;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawFrame(time) {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, width, height);

    /* Smooth mouse damping */
    pointer.x += (pointer.targetX - pointer.x) * 0.048;
    pointer.y += (pointer.targetY - pointer.y) * 0.048;

    /* Smooth view transition damping */
    const lerp = prefersReducedMotion ? 1 : 0.06;
    viewState.ox += (viewState.targetOx - viewState.ox) * lerp;
    viewState.oy += (viewState.targetOy - viewState.oy) * lerp;
    viewState.scale += (viewState.targetScale - viewState.scale) * lerp;
    viewState.alpha += (viewState.targetAlpha - viewState.alpha) * lerp;

    /* Focal epicenter reacts smoothly to active view */
    const cx = width * viewState.ox;
    const cy = height * viewState.oy;
    const fov = Math.max(width, height) * 0.72 * viewState.scale;
    const camDist = 640;

    ctx.save();
    ctx.globalAlpha = viewState.alpha;

    /* Subtle continuous 3D perspective breathing + mouse tilt */
    const rx = (prefersReducedMotion ? 0 : Math.sin(time * 0.00026) * 0.055 + pointer.y * 0.14);
    const ry = (prefersReducedMotion ? 0 : Math.cos(time * 0.00022) * 0.065 + pointer.x * 0.18);
    const rz = -0.06;

    /* Draw wireframe rays behind/through */
    for (let i = 0; i < RAYS.length; i++) {
      const r = RAYS[i];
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

    const faces = [];

    /* 1. Build extruded 3D crystalline spikes (each = 4 side walls + cap) */
    for (let i = 0; i < spikes.length; i++) {
      const sp = spikes[i];
      const breathe = prefersReducedMotion ? 0 : Math.sin(time * sp.breathSpeed + sp.breathPhase) * sp.breathAmp;
      const th = sp.theta + breathe;
      const ph = sp.phi + breathe * 0.6;

      const cT = Math.cos(th), sT = Math.sin(th);
      const cP = Math.cos(ph), sP = Math.sin(ph);

      // Local orthonormal basis along spike axis
      const dir = { x: cT * cP, y: sT * cP, z: sP };
      const up = { x: -sT, y: cT, z: 0 };
      const side = norm(cross(dir, up));

      const r0 = sp.rStart;
      const r1 = sp.rStart + sp.len * (prefersReducedMotion ? 1 : 1 + Math.sin(time * 0.0005 + sp.breathPhase) * 0.035);

      const bw = sp.baseW, bh = sp.baseH;
      const tw = bw * sp.tipRatio, thh = bh * sp.tipRatio;
      const sk = sp.sideSkew * sp.len * 0.15;

      function mkPt(r, u, v, skewAmt) {
        return transformGlobal(
          {
            x: dir.x * r + up.x * u + side.x * (v + skewAmt),
            y: dir.y * r + up.y * u + side.y * (v + skewAmt),
            z: dir.z * r + up.z * u + side.z * (v + skewAmt),
          },
          rx,
          ry,
          rz
        );
      }

      const b0 = mkPt(r0, -bh, -bw, 0);
      const b1 = mkPt(r0, bh, -bw, 0);
      const b2 = mkPt(r0, bh, bw, 0);
      const b3 = mkPt(r0, -bh, bw, 0);

      const t0 = mkPt(r1, -thh, -tw, sk);
      const t1 = mkPt(r1, thh, -tw, sk);
      const t2 = mkPt(r1, thh, tw, sk);
      const t3 = mkPt(r1, -thh, tw, sk);

      pushFace(faces, [b0, b1, t1, t0], cx, cy, fov, camDist, sp.depthFactor, sp.material, sp.stroke, sp.lw);
      pushFace(faces, [b1, b2, t2, t1], cx, cy, fov, camDist, sp.depthFactor, sp.material === 'terra' ? 'charcoal' : sp.material, sp.stroke, sp.lw);
      pushFace(faces, [b2, b3, t3, t2], cx, cy, fov, camDist, sp.depthFactor, sp.material === 'terra' ? 'white' : 'gray', sp.stroke, sp.lw);
      pushFace(faces, [b3, b0, t0, t3], cx, cy, fov, camDist, sp.depthFactor, sp.material, sp.stroke, sp.lw);
    }

    /* 2. Build floating irregular 3D polyhedra */
    for (let i = 0; i < polyShards.length; i++) {
      const sh = polyShards[i];
      const fY = prefersReducedMotion ? 0 : Math.sin(time * 0.0005 + sh.floatPhase) * 12;
      const arx = sh.rx + (prefersReducedMotion ? 0 : time * sh.spinX);
      const ary = sh.ry + (prefersReducedMotion ? 0 : time * sh.spinY);

      const s = sh.sz;
      const st = sh.stretch;
      const raw = [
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

      pushFace(faces, [v[0], v[1], v[4]], cx, cy, fov, camDist, sh.depthFactor, sh.material, sh.stroke, 0.7);
      pushFace(faces, [v[1], v[2], v[4]], cx, cy, fov, camDist, sh.depthFactor, sh.material === 'terra' ? 'white' : 'gray', sh.stroke, 0.7);
      pushFace(faces, [v[2], v[3], v[4]], cx, cy, fov, camDist, sh.depthFactor, 'charcoal', C.wireBlack, 0.65);
      pushFace(faces, [v[3], v[0], v[4]], cx, cy, fov, camDist, sh.depthFactor, sh.material, sh.stroke, 0.7);
      pushFace(faces, [v[0], v[1], v[2], v[3]], cx, cy, fov, camDist, sh.depthFactor, sh.material, sh.stroke, 0.7);
    }

    /* 3. Build jagged 3D ribbons */
    for (let r = 0; r < RIBBONS.length; r++) {
      const rb = RIBBONS[r];
      const wave = prefersReducedMotion ? 0 : Math.sin(time * 0.00042 + r) * 8;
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

    /* Painter's algorithm sort: draw farthest facets first */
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
      if (f.stroke) {
        ctx.strokeStyle = f.stroke;
        ctx.lineWidth = f.lw;
        ctx.stroke();
      }
    }

    /* Foreground microscopic debris & crosshairs (+) */
    for (let i = 0; i < DEBRIS.length; i++) {
      const d = DEBRIS[i];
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
  }

  function loop(time) {
    drawFrame(time);
    rafId = window.requestAnimationFrame(loop);
  }

  function start() {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    if (prefersReducedMotion) {
      drawFrame(0);
    } else {
      rafId = window.requestAnimationFrame(loop);
    }
  }

  function handlePointerMove(e) {
    if (width === 0 || height === 0) return;
    pointer.targetX = (e.clientX / width) * 2 - 1;
    pointer.targetY = (e.clientY / height) * 2 - 1;
  }

  function handlePointerLeave() {
    pointer.targetX = 0;
    pointer.targetY = 0;
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else {
      start();
    }
  }

  function handleReducedMotionChange(e) {
    prefersReducedMotion = e.matches;
    start();
  }

  resize();
  start();

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', handlePointerMove, { passive: true });
  window.addEventListener('pointerleave', handlePointerLeave, { passive: true });
  window.addEventListener('rakai:viewchange', (e) => applyViewTarget(e.detail));
  document.addEventListener('visibilitychange', handleVisibilityChange);
  reducedMotionQuery.addEventListener('change', handleReducedMotionChange);
})();
