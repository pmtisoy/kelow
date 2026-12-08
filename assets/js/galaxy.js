/* ==========================================================================
   KELO AI — 3D red galaxy spiral (grand scale)
   Spiral arms · halo population · dust clouds · precessing camera ·
   depth of field · core bloom · shooting stars
   ========================================================================== */
(() => {
  "use strict";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fine = window.matchMedia("(pointer: fine)");
  const canvas = document.getElementById("galaxy-bg");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const gauss = () => {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
  };

  const sprite = (rgb, core) => {
    const s = document.createElement("canvas");
    const size = 64;
    s.width = s.height = size;
    const c = s.getContext("2d");
    const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(" + rgb + "," + core + ")");
    g.addColorStop(0.3, "rgba(" + rgb + ",0.45)");
    g.addColorStop(1, "rgba(" + rgb + ",0)");
    c.fillStyle = g;
    c.fillRect(0, 0, size, size);
    return s;
  };

  const SPR = {
    white: sprite("255,248,249", 1),
    pink: sprite("255,205,214", 0.95),
    red: sprite("255,74,92", 0.92),
    deep: sprite("196,22,44", 0.85),
    dust: sprite("132,14,34", 0.5),
    dust2: sprite("90,10,60", 0.42)
  };

  let W = 0, H = 0, DPR = 1;
  let core = [], halo = [], dust = [];
  let rot = 0, t = 0, raf = 0, last = 0, running = false;
  let mx = 0, my = 0, px = 0, py = 0;
  let shot = null;

  const build = () => {
    const area = W * H;
    const N = Math.round(Math.min(3200, Math.max(900, area / 620)));
    const R = Math.min(W, H) * 0.7;
    const ARMS = 2;

    core = new Array(N).fill(0).map((_, i) => {
      const rn = Math.pow(Math.random(), 1.65);
      const r = 0.05 * R + rn * R;
      const arm = i % ARMS;
      const spread = 0.42 * (1 - rn * 0.5);
      const a = arm * (TAU / ARMS) + Math.log(rn * 3.4 + 1) * 3.6 + gauss() * spread * 0.36;
      const z = gauss() * (0.075 * R) * (1 - rn * 0.55);
      const tone = rn < 0.1 ? (Math.random() < 0.6 ? "white" : "pink")
        : rn < 0.4 ? (Math.random() < 0.45 ? "pink" : "red")
        : (Math.random() < 0.4 ? "red" : "deep");
      return {
        rn, r, a, z, tone,
        size: (0.6 + Math.random() * 2.1) * (1.3 - rn * 0.5),
        alpha: 0.5 + Math.random() * 0.8,
        tw: rand(0.5, 2.0),
        ph: Math.random() * TAU,
        omega: 0.1 + 0.4 / (0.35 + rn * 2.2)
      };
    });

    // spherical halo — this is what sells the 3D volume
    halo = new Array(Math.round(N * 0.28)).fill(0).map(() => {
      const rr = Math.pow(Math.random(), 0.6) * 1.25;
      return {
        r: rr * R,
        a: Math.random() * TAU,
        z: gauss() * 0.42 * R,
        size: 0.35 + Math.random() * 1.0,
        alpha: 0.12 + Math.random() * 0.4,
        tone: Math.random() < 0.25 ? "pink" : "white",
        omega: 0.02 + Math.random() * 0.05,
        tw: rand(0.3, 1.2),
        ph: Math.random() * TAU
      };
    });

    dust = new Array(Math.round(N / 22)).fill(0).map(() => {
      const rn = Math.pow(Math.random(), 1.3);
      const r = 0.08 * R + rn * R * 1.05;
      return {
        r, a: Math.random() * TAU, z: gauss() * 0.04 * R,
        size: rand(120, 320),
        alpha: rand(0.07, 0.22),
        tone: Math.random() < 0.65 ? "dust" : "dust2",
        omega: 0.07 + 0.26 / (0.4 + rn * 2)
      };
    });
  };

  const resize = () => {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth;
    H = window.innerHeight;
    if (W * H * DPR * DPR > 4200000) DPR = Math.min(DPR, 1.5);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    build();
  };

  const project = (x, y, z, cam) => {
    const yy = y * cam.cosT - z * cam.sinT;
    const zz = y * cam.sinT + z * cam.cosT;
    const persp = cam.fov / (cam.fov + zz + cam.camZ);
    return {
      x: cam.cx + x * persp * cam.zoom,
      y: cam.cy + yy * persp * cam.zoom,
      s: persp,
      depth: zz
    };
  };

  const drawFrame = () => {
    /* camera slowly precesses so you see the disc tilt — the strongest 3D cue */
    const tilt = 0.64 + Math.sin(t * 0.085) * 0.34 + py * 0.08;
    const roll = Math.sin(t * 0.037) * 0.12 + px * 0.05;
    const zoomBase = Math.min(W, H) / 1120;
    const zoom = zoomBase * (1 + Math.sin(t * 0.031) * 0.055);

    const cam = {
      cx: W * 0.5, cy: H * 0.47,
      cosT: Math.cos(tilt), sinT: Math.sin(tilt),
      zoom, fov: Math.max(W, H) * 1.2, camZ: Math.min(W, H) * 0.44
    };
    const cosR = Math.cos(roll), sinR = Math.sin(roll);

    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";

    /* dust */
    for (let i = 0; i < dust.length; i++) {
      const d = dust[i];
      const ang = d.a + rot * d.omega;
      const x0 = Math.cos(ang) * d.r;
      const y0 = Math.sin(ang) * d.r;
      const x = x0 * cosR - y0 * sinR;
      const y = x0 * sinR + y0 * cosR;
      const p = project(x, y, d.z, cam);
      const s = d.size * p.s;
      ctx.globalAlpha = d.alpha * (0.75 + p.s * 0.4);
      ctx.drawImage(SPR[d.tone], p.x - s / 2, p.y - s / 2, s, s);
    }

    /* core bloom — layered for a real bulge */
    const coreR = Math.min(W, H) * 0.13 * (1 + Math.sin(t * 0.5) * 0.03);
    const g1 = ctx.createRadialGradient(cam.cx, cam.cy, 0, cam.cx, cam.cy, coreR * 3.2);
    g1.addColorStop(0, "rgba(255,250,250,1)");
    g1.addColorStop(0.1, "rgba(255,206,212,0.85)");
    g1.addColorStop(0.26, "rgba(255,90,108,0.42)");
    g1.addColorStop(0.55, "rgba(196,22,44,0.16)");
    g1.addColorStop(1, "rgba(120,10,25,0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = g1;
    ctx.beginPath();
    ctx.arc(cam.cx, cam.cy, coreR * 3.2, 0, TAU);
    ctx.fill();

    /* anamorphic flare — reads as a real light source */
    const flareW = Math.min(W, H) * 0.62;
    const fh = ctx.createLinearGradient(cam.cx - flareW, cam.cy, cam.cx + flareW, cam.cy);
    fh.addColorStop(0, "rgba(255,80,100,0)");
    fh.addColorStop(0.42, "rgba(255,150,165,0.10)");
    fh.addColorStop(0.5, "rgba(255,225,230,0.55)");
    fh.addColorStop(0.58, "rgba(255,150,165,0.10)");
    fh.addColorStop(1, "rgba(255,80,100,0)");
    ctx.fillStyle = fh;
    ctx.fillRect(cam.cx - flareW, cam.cy - 1.2, flareW * 2, 2.4);

    const fv = ctx.createLinearGradient(cam.cx, cam.cy - flareW * 0.42, cam.cx, cam.cy + flareW * 0.42);
    fv.addColorStop(0, "rgba(255,120,140,0)");
    fv.addColorStop(0.5, "rgba(255,210,220,0.35)");
    fv.addColorStop(1, "rgba(255,120,140,0)");
    ctx.fillStyle = fv;
    ctx.fillRect(cam.cx - 1, cam.cy - flareW * 0.42, 2, flareW * 0.84);

    const hot = ctx.createRadialGradient(cam.cx, cam.cy, 0, cam.cx, cam.cy, coreR * 0.5);
    hot.addColorStop(0, "rgba(255,255,255,1)");
    hot.addColorStop(0.45, "rgba(255,225,230,0.55)");
    hot.addColorStop(1, "rgba(255,120,140,0)");
    ctx.fillStyle = hot;
    ctx.beginPath();
    ctx.arc(cam.cx, cam.cy, coreR * 0.5, 0, TAU);
    ctx.fill();

    /* halo volume */
    for (let i = 0; i < halo.length; i++) {
      const s = halo[i];
      const ang = s.a + rot * s.omega;
      const x0 = Math.cos(ang) * s.r;
      const y0 = Math.sin(ang) * s.r;
      const x = x0 * cosR - y0 * sinR;
      const y = x0 * sinR + y0 * cosR;
      const p = project(x, y, s.z, cam);
      const size = Math.max(0.5, s.size * p.s * zoom * 2.6);
      ctx.globalAlpha = s.alpha * (0.6 + Math.sin(t * s.tw + s.ph) * 0.4) * Math.min(1, p.s * 1.3);
      ctx.drawImage(SPR[s.tone], p.x - size / 2, p.y - size / 2, size, size);
    }

    /* spiral disc, back to front for a hint of occlusion in the glow */
    const order = core;
    for (let i = 0; i < order.length; i++) {
      const s = order[i];
      const ang = s.a + rot * s.omega;
      const x0 = Math.cos(ang) * s.r;
      const y0 = Math.sin(ang) * s.r;
      const x = x0 * cosR - y0 * sinR;
      const y = x0 * sinR + y0 * cosR;
      const p = project(x, y, s.z, cam);
      if (p.x < -60 || p.x > W + 60 || p.y < -60 || p.y > H + 60) continue;
      const size = Math.max(0.7, s.size * p.s * zoom * 4.0);
      const twinkle = 0.72 + Math.sin(t * s.tw + s.ph) * 0.28;
      ctx.globalAlpha = Math.min(1, s.alpha * twinkle * (0.45 + p.s * 0.8));
      ctx.drawImage(SPR[s.tone], p.x - size / 2, p.y - size / 2, size, size);
    }

    /* shooting star */
    if (shot) {
      shot.x += shot.vx;
      shot.y += shot.vy;
      shot.life++;
      const fade = Math.max(0, 1 - shot.life / shot.max);
      const len = 130 * fade;
      const m = Math.hypot(shot.vx, shot.vy);
      const g = ctx.createLinearGradient(shot.x, shot.y, shot.x - (shot.vx / m) * len, shot.y - (shot.vy / m) * len);
      g.addColorStop(0, "rgba(255,240,240," + 0.9 * fade + ")");
      g.addColorStop(1, "rgba(255,110,130,0)");
      ctx.globalAlpha = 1;
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(shot.x, shot.y);
      ctx.lineTo(shot.x - (shot.vx / m) * len, shot.y - (shot.vy / m) * len);
      ctx.stroke();
      if (shot.life > shot.max) shot = null;
    } else if (Math.random() < 0.0016) {
      const fromLeft = Math.random() > 0.5;
      shot = {
        x: fromLeft ? -40 : W + 40,
        y: Math.random() * H * 0.5,
        vx: (fromLeft ? 1 : -1) * rand(4, 7),
        vy: rand(1.4, 2.6),
        life: 0, max: rand(90, 150)
      };
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  };

  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (now - last < 30) return;
    const dt = Math.min(64, now - last) / 1000;
    last = now;
    t += dt;
    rot += dt * 0.11;
    px += (mx - px) * 0.03;
    py += (my - py) * 0.03;
    drawFrame();
  };

  const start = () => { if (running) return; running = true; last = 0; raf = requestAnimationFrame(loop); };
  const stop = () => { running = false; cancelAnimationFrame(raf); };

  window.addEventListener("resize", resize, { passive: true });
  if (fine.matches) {
    window.addEventListener("pointermove", (e) => {
      mx = (e.clientX / W - 0.5) * 2;
      my = (e.clientY / H - 0.5) * 2;
    }, { passive: true });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop(); else start();
  });

  resize();
  if (reduced.matches) drawFrame();
  else start();
})();