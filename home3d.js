/* The 3D model home. Loads three.min.js only when the section is near the screen, and draws only when something changes. */
(() => {
const box = document.getElementById("model"), stage = document.getElementById("stage");
if (!box || !stage) return;
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;

// Each view: button label, caption, camera target, turn and tilt in degrees, distance, parts lifted away.
const VIEWS = {
  outside: { t: "Outside", c: "Two storeys, a roof terrace and a pool.", at: [0, 1.6, 2], turn: -28, tilt: 20, d: 27, off: [] },
  living: { t: "Living room", c: "Glass doors open straight onto the pool deck.", at: [-3, .6, 0], turn: -16, tilt: 48, d: 14.5, off: ["terrace", "upper", "roof"] },
  kitchen: { t: "Kitchen", c: "An island with seating, next to the living room.", at: [3.3, .7, 0], turn: 18, tilt: 50, d: 13, off: ["terrace", "upper", "roof"] },
  bedroom: { t: "Bedroom", c: "Upstairs, with its own bathroom and a door to the terrace.", at: [2.7, 3.7, 0], turn: -14, tilt: 50, d: 13, off: ["roof"] },
  terrace: { t: "Terrace", c: "Outdoor seating over the living room.", at: [-3.2, 3.6, 0], turn: -38, tilt: 30, d: 13, off: [] },
  pool: { t: "Pool", c: "A pool and loungers in front of the living room.", at: [-3, .3, 6.6], turn: -30, tilt: 26, d: 14, off: [] }
};

function build() {
  const T = THREE, D = Math.PI / 180;
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const canvas = renderer.domElement, scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .5, 120);

  const mat = (c, o = {}) => new T.MeshLambertMaterial({ color: c, ...o });
  const M = { wall: mat("#fffdf8"), teal: mat("#3f8b98"), deep: mat("#1d5a66"), orange: mat("#e5883a"), sand: mat("#ecd6ae"), deck: mat("#c79a69"), floor: mat("#d9b88c"), tile: mat("#dfe9e8"),
    wood: mat("#7a5230"), grass: mat("#86b57f"), leaf: mat("#1f7a52", { side: T.DoubleSide }), grey: mat("#c9c4ba"), dark: mat("#24444c"), white: mat("#ffffff"), rug: mat("#f0c79c"),
    sea: mat("#2f8f9b"), pool: mat("#5cc6cf", { emissive: "#1f98a6", emissiveIntensity: .15 }), lamp: mat("#ffe2ae", { emissive: "#ffc26b", emissiveIntensity: 0 }),
    glass: mat("#8fd0d6", { transparent: true, opacity: .34, emissive: "#ffb95e", emissiveIntensity: 0, depthWrite: false }) };

  const parts = {};
  for (const k of ["ground", "terrace", "upper", "roof"]) scene.add(parts[k] = new T.Group());
  const add = (g, geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = m !== M.glass; o.receiveShadow = true; g.add(o); return o; };
  // b: box from its left, bottom, back corner
  const b = (g, m, x, y, z, w, h, d) => add(g, new T.BoxGeometry(w, h, d), m, x + w / 2, y + h / 2, z + d / 2);
  const cyl = (g, m, x, y, z, r, h, r2 = r, n = 18) => add(g, new T.CylinderGeometry(r2, r, h, n), m, x, y + h / 2, z);

  // A wall along x or z, with openings [from, to, sill, head, "glass" | "door" | ""]
  const wall = (g, axis, from, to, c, y, h, open = []) => {
    const th = .18, put = (m, a, z0, y0, y1, t = th) => y1 - y0 > .01 && z0 - a > .01 && (axis === "x" ? b(g, m, a, y + y0, c - t / 2, z0 - a, y1 - y0, t) : b(g, m, c - t / 2, y + y0, a, t, y1 - y0, z0 - a));
    let at = from;
    for (const [p, q, lo, hi, kind] of open) {
      put(M.wall, at, p, 0, h); put(M.wall, p, q, 0, lo); put(M.wall, p, q, hi, h); at = q;
      if (kind === "door") put(M.wood, p, q, lo, hi, .1);
      if (kind === "glass") { put(M.glass, p, q, lo, hi, .05); put(M.deep, p, q, hi - .08, hi, .22); put(M.deep, p, q, lo, lo + .06, .22);
        const n = Math.max(1, Math.round((q - p) / 1.4)); for (let i = 0; i <= n; i++) { const s = p + (q - p - .07) * i / n; put(M.deep, s, s + .07, lo, hi, .14); } }
    }
    put(M.wall, at, to, 0, h);
  };

  // Land and sea
  const land = new T.Group(); scene.add(land);
  cyl(land, M.sea, 0, -.9, 1.5, 19, .25, 19, 72); cyl(land, M.sand, 0, -.7, 1.5, 14.6, .55, 13.6, 56); cyl(land, M.grass, 0, -.2, .6, 12, .17, 11.8, 56);
  b(land, M.deck, -7, -.05, 3.5, 8.4, .13, 6.6); b(land, M.grey, 1.4, -.05, 3.5, 1.5, .1, 7.6);

  // Pool, loungers and umbrella
  b(land, M.white, -6.2, .02, 5.5, 5.4, .1, 3.7); b(land, M.pool, -5.95, .06, 5.75, 4.9, .09, 3.2);
  for (const x of [-.45, .55]) { b(land, M.white, x, .1, 5.7, .7, .22, 1.9); b(land, M.orange, x + .05, .32, 5.8, .6, .1, 1.7); const r = b(land, M.orange, x + .05, .36, 5.5, .6, .1, .75); r.rotation.x = .75; }
  cyl(land, M.wood, .4, 0, 7.95, .05, 2.5); add(land, new T.ConeGeometry(1.4, .55, 10), M.teal, .4, 2.6, 7.95);

  // Palms and shrubs
  const palm = (x, z, h, lean) => { const g = new T.Group(); g.position.set(x, -.1, z); g.rotation.y = lean; land.add(g); let px = 0;
    for (let i = 0; i < 6; i++) { const s = cyl(g, M.wood, px, h * i / 6, 0, .17 - i * .012, h / 6 + .08, .15 - i * .012, 8); s.rotation.z = -.05 * i; px += .045 * i; }
    for (let i = 0; i < 9; i++) { const f = new T.Group(); f.position.set(px, h, 0); f.rotation.y = i * 40 * D; g.add(f);
      for (const [k, dx, dy, tilt] of [[0, .55, .13, .15], [1, 1.5, .02, -.4], [2, 2.2, -.5, -.95]]) { const l = add(f, new T.BoxGeometry(1.15, .05, [.42, .5, .28][k]), M.leaf, dx, dy, 0); l.rotation.z = tilt; } }
    add(g, new T.SphereGeometry(.24, 10, 8), M.orange, px, h - .15, .1); };
  palm(-10.2, 1.6, 6, .4); palm(-8.3, -3.2, 7, 2.4); palm(8.2, 3.6, 6.4, 1.1); palm(5.2, 8.2, 5.2, 5.2); palm(8.4, -4, 5.6, 3.3);
  for (const [x, z, r] of [[3.4, 4.5, .5], [4.3, 4.3, .65], [5.4, 4.5, .55], [-7.6, 1.8, .6], [-7.5, .2, .5], [7.3, 0, .6], [7.4, 1.4, .5]]) add(land, new T.IcosahedronGeometry(r, 1), M.leaf, x, r * .6, z);

  // Ground floor: x -6 to 6, z -3.5 to 3.5
  const G = parts.ground;
  b(G, M.floor, -6, 0, -3.5, 12, .12, 7);
  wall(G, "x", -6, 6, 3.41, .1, 2.9, [[-5.6, -.5, 0, 2.5, "glass"], [1.6, 2.6, 0, 2.3, "door"], [3.4, 5.5, .9, 2.3, "glass"]]);
  wall(G, "x", -6, 6, -3.41, .1, 2.9, [[2.6, 4.6, 1.2, 2.3, "glass"]]);
  wall(G, "z", -3.5, 3.5, -5.91, .1, 2.9, [[-1.6, 1.8, .7, 2.4, "glass"]]); wall(G, "z", -3.5, 3.5, 5.91, .1, 2.9, [[-1.2, 1.4, 1, 2.3, "glass"]]);
  wall(G, "z", -3.5, .1, .7, .1, 2.9);
  // Living room
  b(G, M.rug, -5, .12, -.9, 3.6, .03, 2.7); b(G, M.teal, -5.5, .3, -1.7, 3.6, .4, 1); b(G, M.teal, -5.5, .6, -1.95, 3.6, .65, .35); b(G, M.teal, -5.6, .3, -1.7, .3, .65, 2.3); b(G, M.teal, -5.4, .3, -.8, .95, .4, 1.4);
  b(G, M.orange, -4.7, .72, -1.55, .55, .45, .2); b(G, M.orange, -2.9, .72, -1.55, .55, .45, .2);
  b(G, M.wood, -3.8, .45, .15, 1.5, .09, .8); for (const [x, z] of [[-3.7, .22], [-2.45, .22], [-3.7, .8], [-2.45, .8]]) b(G, M.dark, x, .12, z, .06, .34, .06);
  b(G, M.orange, -1.7, .3, .5, .9, .35, .9); b(G, M.orange, -1, .5, .5, .22, .6, .9); cyl(G, M.dark, -5.3, .12, 1.9, .16, .05); cyl(G, M.dark, -5.3, .15, 1.9, .025, 1.4); cyl(G, M.lamp, -5.3, 1.5, 1.9, .28, .4, .18);
  for (let i = 0; i < 9; i++) b(G, i % 2 ? M.wood : M.floor, -2.9 + i * .37, .12, -3.25, .4, .3 * (i + 1), .95);
  // Kitchen
  b(G, M.deep, 1, .12, -3.3, 4.7, .85, .65); b(G, M.white, .95, .97, -3.32, 4.8, .07, .72); b(G, M.grey, .95, .12, -2.55, .7, 1.95, .75); b(G, M.dark, 4.9, 1.04, -3.15, .6, .03, .45); b(G, M.deep, .95, 1.95, -3.3, 1.45, .65, .4);
  b(G, M.orange, 2.3, .12, -1.2, 2.5, .85, .9); b(G, M.white, 2.15, .97, -1.3, 2.8, .08, 1.1);
  for (const x of [2.6, 3.5, 4.4]) { cyl(G, M.dark, x, .12, .2, .05, .6); cyl(G, M.wood, x, .7, .2, .24, .09); add(G, new T.SphereGeometry(.15, 12, 10), M.lamp, x, 2.1, -.75); cyl(G, M.dark, x, 2.2, -.75, .012, .75); }
  cyl(G, M.wood, 4.2, .8, 2, .75, .08); cyl(G, M.dark, 4.2, .12, 2, .08, .7); for (const a of [0, 90, 180, 270]) b(G, M.teal, 4.2 + Math.cos(a * D) * 1.05 - .2, .12, 2 + Math.sin(a * D) * 1 - .2, .4, .45, .4);

  // Terrace over the living room
  const R = parts.terrace;
  b(R, M.white, -6.25, 3, -3.7, 6, .2, 7.4); b(R, M.orange, -6.3, 2.96, 3.68, 6.05, .28, .1); b(R, M.orange, -6.35, 2.96, -3.7, .1, .28, 7.48); b(R, M.deck, -6, 3.2, -3.5, 5.75, .05, 7);
  const rail = (x, z, w, d) => { b(R, M.deep, x, 4.15, z, w, .07, d); b(R, M.glass, x, 3.3, z, w, .8, d); };
  rail(-6.05, 3.5, 5.8, .06); rail(-6.05, -3.55, .06, 7.1); rail(-6.05, -3.55, 5.8, .06);
  b(R, M.wood, -5.6, 3.25, -2.9, 2.9, .35, .9); b(R, M.white, -5.6, 3.6, -2.9, 2.9, .14, .9); b(R, M.orange, -5.6, 3.7, -3.05, 2.9, .45, .22); b(R, M.wood, -5.6, 3.25, -2.1, .9, .35, 1.9); b(R, M.white, -5.6, 3.6, -2.1, .9, .14, 1.9);
  cyl(R, M.dark, -3.7, 3.25, -1.1, .5, .32); for (const [x, z] of [[-1, 3], [-5.5, 3], [-1, -3]]) { cyl(R, M.teal, x, 3.25, z, .22, .5, .3); add(R, new T.IcosahedronGeometry(.42, 1), M.leaf, x, 4.05, z); }

  // Upper floor: x -.25 to 6
  const U = parts.upper;
  b(U, M.white, -.25, 3, -3.7, 6.5, .2, 7.4); b(U, M.orange, -.25, 2.96, 3.68, 6.55, .28, .1); b(U, M.orange, 6.25, 2.96, -3.7, .1, .28, 7.48); b(U, M.floor, -.2, 3.2, -3.5, 6.2, .06, 7);
  wall(U, "x", -.25, 6, 3.41, 3.2, 2.7, [[.5, 5.4, .55, 2.3, "glass"]]); wall(U, "x", -.25, 6, -3.41, 3.2, 2.7, [[1, 2.6, 1, 2.2, "glass"]]);
  wall(U, "z", -3.5, 3.5, -.16, 3.2, 2.7, [[.6, 2.8, 0, 2.3, "glass"]]); wall(U, "z", -3.5, 3.5, 5.91, 3.2, 2.7, [[.8, 2.6, .9, 2.2, "glass"]]);
  wall(U, "x", 3.2, 5.9, -.5, 3.2, 2.7); wall(U, "z", -3.4, -.5, 3.2, 3.2, 2.7, [[-1.7, -.8, 0, 2.2, ""]]);
  b(U, M.rug, .6, 3.26, -1.2, 3.4, .03, 3.6); b(U, M.wood, .9, 3.26, -1.9, 2.1, .35, 2.7); b(U, M.white, .97, 3.6, -1.8, 1.96, .28, 2.5); b(U, M.teal, .95, 3.62, -.5, 2, .3, 1.25); b(U, M.wood, .7, 3.26, -2.05, 2.5, 1.2, .14);
  for (const x of [1.1, 2.05]) b(U, M.orange, x, 3.88, -1.75, .75, .16, .45); for (const x of [.25, 3.1]) if (x < 1) { b(U, M.wood, x, 3.26, -1.8, .45, .5, .45); cyl(U, M.lamp, x + .22, 3.8, -1.57, .15, .3, .1); }
  b(U, M.deep, 4.6, 3.26, -.35, 1.2, 1.9, .55); b(U, M.orange, 4.2, 3.4, 1.6, .9, .35, .9); b(U, M.orange, 4.2, 3.6, 2.35, .9, .6, .2); cyl(U, M.wood, 3.6, 3.26, 2.3, .28, .5);
  b(U, M.tile, 3.3, 3.27, -3.3, 2.5, .03, 2.7); b(U, M.white, 4.9, 3.28, -3, .85, .55, 1.8); b(U, M.pool, 5, 3.72, -2.9, .65, .12, 1.6); b(U, M.teal, 3.35, 3.28, -3.2, 1.2, .75, .5); cyl(U, M.white, 3.95, 4.03, -2.95, .22, .1);

  // Roof
  const F = parts.roof; b(F, M.white, -.7, 5.9, -4, 7.3, .2, 8); b(F, M.orange, -.8, 5.92, -4.1, 7.5, .26, 8.2); b(F, M.white, -.55, 6.17, -3.85, 7, .04, 7.7);
  for (const x of [1.2, 3, 4.8]) { const s = b(F, M.dark, x, 6.4, -2.4, 1.5, .06, 2.1); s.rotation.x = .22; }

  // Light
  const sky = new T.HemisphereLight("#ffffff", "#e8cfa4", 1.7), sun = new T.DirectionalLight("#fff1d6", 2.3), warm = [];
  sun.position.set(-11, 17, 13); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 50 }); scene.add(sky, sun);
  for (const [g, x, y, z] of [["ground", -3, 2.2, .3], ["ground", 3.5, 2.2, 0], ["upper", 2.2, 5.2, .6]]) { const l = new T.PointLight("#ffb765", 0, 11, 1.4); l.position.set(x, y, z); parts[g].add(l); warm.push(l); }

  // Camera state eases from where it is to where the view wants it
  const now = { x: 0, y: 1.6, z: 2, turn: -62, tilt: 26, d: 34, night: 0, terrace: 0, upper: 0, roof: 0 }, want = { ...now };
  let view = "outside", night = 0, queued = false, last = 0;
  const clamp = (v, a, z) => Math.min(z, Math.max(a, v)), mix = (a, z, k) => a + (z - a) * k;
  const frame = t => { queued = false; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; let moving = false;
    for (const k in want) { const gap = want[k] - now[k]; if (Math.abs(gap) > .002) { now[k] += still ? gap : gap * (1 - Math.exp(-dt * 6)); moving = true; } else now[k] = want[k]; }
    for (const k of ["terrace", "upper", "roof"]) { parts[k].position.y = now[k] * 13; parts[k].visible = now[k] < .93; }
    const n = now.night; sky.intensity = mix(1.7, .5, n); sky.color.set("#ffffff").lerp(new T.Color("#7fb4c4"), n); sun.intensity = mix(2.3, .35, n); sun.color.set("#fff1d6").lerp(new T.Color("#9cc7e0"), n);
    for (const l of warm) l.intensity = n * 16; M.lamp.emissiveIntensity = n * 1.3; M.glass.emissiveIntensity = n * .75; M.pool.emissiveIntensity = mix(.15, .8, n);
    const a = now.turn * D, e = now.tilt * D, far = now.d * Math.max(1, 1.22 / cam.aspect);
    cam.position.set(now.x + Math.sin(a) * Math.cos(e) * far, now.y + Math.sin(e) * far, now.z + Math.cos(a) * Math.cos(e) * far); cam.lookAt(now.x, now.y, now.z);
    renderer.render(scene, cam); if (moving) draw(); };
  const draw = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  const wake = () => { if (!queued) last = performance.now(); draw(); };

  const rooms = document.getElementById("rooms"), cap = document.getElementById("roomcap"), light = document.getElementById("light");
  const go = k => { view = k; const v = VIEWS[k]; let turn = v.turn; while (turn - now.turn > 180) turn -= 360; while (turn - now.turn < -180) turn += 360;
    Object.assign(want, { x: v.at[0], y: v.at[1], z: v.at[2], turn, tilt: v.tilt, d: v.d }); for (const p of ["terrace", "upper", "roof"]) want[p] = v.off.includes(p) ? 1 : 0;
    cap.textContent = v.c; for (const q of rooms.children) q.setAttribute("aria-pressed", q.dataset.v === k); wake(); };
  rooms.innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button type="button" data-v="${k}">${v.t}</button>`).join("");
  rooms.addEventListener("click", e => { const q = e.target.closest("[data-v]"); if (q) go(q.dataset.v); });
  light.addEventListener("click", () => { night = 1 - night; want.night = night; box.classList.toggle("night", !!night); light.textContent = night ? "See it by day" : "See it at night"; wake(); });
  const turnBy = (dx, dy) => { want.turn += dx; want.tilt = clamp(want.tilt + dy, 6, 78); wake(); }, zoom = k => { want.d = clamp(want.d * k, 8, 38); wake(); };
  document.getElementById("nearer").addEventListener("click", () => zoom(.82)); document.getElementById("further").addEventListener("click", () => zoom(1.22));

  let drag = null;
  canvas.addEventListener("pointerdown", e => { if (!e.isPrimary || e.button) return; drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); canvas.classList.add("held"); });
  canvas.addEventListener("pointermove", e => { if (!drag || !e.isPrimary) return; turnBy(-(e.clientX - drag[0]) * .35, e.pointerType === "mouse" ? (e.clientY - drag[1]) * .25 : 0); drag = [e.clientX, e.clientY]; });
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(n, () => { drag = null; canvas.classList.remove("held"); });
  canvas.tabIndex = 0; canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", "3D model of a two-storey villa with a pool. Use the arrow keys to turn it and plus or minus to zoom.");
  canvas.addEventListener("keydown", e => { const m = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 7], ArrowDown: [0, -7] }[e.key]; if (m) { e.preventDefault(); turnBy(...m); } else if (e.key === "+" || e.key === "=") zoom(.82); else if (e.key === "-") zoom(1.22); });

  const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); };
  stage.replaceChildren(canvas); new ResizeObserver(fit).observe(stage); fit(); go("outside"); box.classList.add("ready");
}

const load = () => { const s = document.createElement("script"); s.src = "three.min.js"; s.onload = () => { try { build(); } catch (e) { console.warn("3D home unavailable", e); box.classList.add("flat"); } }; s.onerror = () => box.classList.add("flat"); document.head.append(s); };
if ("IntersectionObserver" in window) { const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: "500px" }); io.observe(box); } else load();
})();
