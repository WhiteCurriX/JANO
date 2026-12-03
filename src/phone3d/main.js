/* Jano · móvil 3D que acompaña todo el recorrido (Three.js, un único renderer)
   1. Inicio: lo mueve story.js (window.JANO_PHONE), igual que antes.
   2. Recorrido: viaja con el scroll por «Cómo funciona», «Qué recibes», «Para quién» y «Cómo trabajamos»,
      con la pantalla sincronizada con cada bloque (journey.js + screen.js).
   3. «Pruébala tú mismo»: se coloca exactamente sobre la demo real y le cede el sitio (iframe funcional).
   Si WebGL o la carga fallan, se quita y la página vuelve al móvil de CSS. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, PlaneGeometry, MeshBasicMaterial, CanvasTexture,
  SRGBColorSpace, NeutralToneMapping, PMREMGenerator, DirectionalLight, AmbientLight, Color, MathUtils
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildPhone, DIM } from "./model.js";
import { createScreen } from "./screen.js";
import { SCRIPT, measureKeys } from "./journey.js";

(function () {
  "use strict";
  var root = document.documentElement;
  var story = document.querySelector(".story");
  var sticky = story && story.querySelector(".story__sticky");
  var cssPhone = story && story.querySelector(".phone3d");
  var demoPhone = document.querySelector(".demo__phone");
  if (!story || !cssPhone || root.classList.contains("is-static")) return;

  var GOLD = "#D97706";
  var H = DIM.H;
  var mqMobile = window.matchMedia("(max-width: 900px)");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  // Solo los equipos realmente modestos bajan calidad; un móvil normal se ve a resolución completa
  var lite = (navigator.hardwareConcurrency || 8) <= 4 && (navigator.deviceMemory || 8) <= 4;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function smoother(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function fail() {
    stop();
    if (canvas.parentNode) canvas.remove();
    root.classList.remove("has-phone3d", "journey-on");
    if (demoPhone) demoPhone.style.opacity = "";
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  /* ---------- renderer y escena ---------- */
  var canvas = document.createElement("canvas");
  canvas.className = "phone-gl"; canvas.setAttribute("aria-hidden", "true");
  var renderer;
  try { renderer = new WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); }
  catch (e) { root.classList.remove("journey-on"); return; }
  // En móvil el teléfono ocupa poco del lienzo: se puede pintar a 2× para que se vea nítido
  var dprMax = lite ? 1.5 : (mqMobile.matches ? 2 : 1.75);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprMax));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  var scene = new Scene();
  var pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .03).texture;
  pmrem.dispose();
  var camera = new PerspectiveCamera(30, 1, .1, 60);
  camera.position.set(0, 0, 8);
  scene.add(new AmbientLight(0xffffff, .35));
  var key = new DirectionalLight(0xffffff, 1.6); key.position.set(-3, 4, 6); scene.add(key);
  var rim = new DirectionalLight(new Color(GOLD), 4.5); rim.position.set(4, 1.5, -3); scene.add(rim);
  var rim2 = new DirectionalLight(0x9db4ff, 1.2); rim2.position.set(-5, -2, -2); scene.add(rim2);

  var pivot = new Group(); scene.add(pivot);
  var model = buildPhone({ lite: lite });
  pivot.add(model.body);

  // sombra suave de contacto
  var sh = document.createElement("canvas"); sh.width = sh.height = 128;
  var sx = sh.getContext("2d"), sg = sx.createRadialGradient(64, 64, 0, 64, 64, 64);
  sg.addColorStop(0, "rgba(0,0,0,.5)"); sg.addColorStop(1, "rgba(0,0,0,0)");
  sx.fillStyle = sg; sx.fillRect(0, 0, 128, 128);
  var shadow = new Mesh(new PlaneGeometry(1.5, .45), new MeshBasicMaterial({ map: new CanvasTexture(sh), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2 + .25; scene.add(shadow);

  var screen = createScreen({ width: lite ? 600 : 860, vcfName: "curro-romero-diaz.vcf" });
  function layerTex(l) {
    var t2 = new CanvasTexture(l.canvas); t2.colorSpace = SRGBColorSpace;
    t2.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t2;
  }
  var layerA = screen.makeLayer(), layerB = screen.makeLayer();
  var texA = layerTex(layerA), texB = layerTex(layerB);
  model.screenMat.map = texA; model.screenMat.needsUpdate = true;
  model.screenMatB.map = texB; model.screenMatB.needsUpdate = true;

  /* ---------- medidas ---------- */
  var M = { vw: 1, vh: 1, px: 1, keys: [], storyTop: 0, storyEnd: 0, heroX: 0, heroY: 0, heroH: 1, lane: null, header: 72, slots: {} };
  function measure() {
    M.vw = window.innerWidth; M.vh = window.innerHeight;
    // el lienzo mide el alto «grande» del móvil (100lvh): no se deforma al mostrarse/ocultarse la barra
    var probe = document.createElement("div");
    probe.style.cssText = "position:fixed;top:0;left:0;width:1px;height:100lvh;visibility:hidden;pointer-events:none";
    document.body.appendChild(probe);
    M.ch = Math.max(M.vh, probe.offsetHeight || 0); probe.remove();
    renderer.setSize(M.vw, M.ch, false);
    camera.aspect = M.vw / M.ch; camera.updateProjectionMatrix();
    M.px = M.ch / (2 * camera.position.z * Math.tan(MathUtils.degToRad(camera.fov / 2)));
    var sy = window.scrollY;
    var hdr = document.querySelector(".site-header"); M.header = hdr ? hdr.offsetHeight : 72;
    // móvil del inicio (posición sin transformar, relativa al contenedor sticky)
    var sr = sticky.getBoundingClientRect();
    var prev = cssPhone.style.transform; cssPhone.style.transform = "none";
    var pr = cssPhone.getBoundingClientRect(); cssPhone.style.transform = prev;
    M.heroX = pr.left + pr.width / 2; M.heroY = pr.top + pr.height / 2 - sr.top;
    M.heroH = pr.height * (mqMobile.matches ? .92 : 1.08);
    var stR = story.getBoundingClientRect();
    M.storyTop = stR.top + sy; M.storyEnd = M.storyTop + story.offsetHeight - M.vh;
    // carril lateral (escritorio)
    M.lane = null;
    if (!mqMobile.matches) {
      var wrap = document.querySelector("#como-funciona .wrap");
      if (wrap) {
        var wr = wrap.getBoundingClientRect(), lw = parseFloat(getComputedStyle(wrap).paddingRight) || 0;
        var avail = M.vh - M.header;
        M.lane = { x: wr.right - lw / 2 + 8, y: M.header + avail / 2, h: Math.min(avail * .8, 700, lw * 1.9) };
      }
    }
    M.keys = measureKeys(M.vh);
    window.__janoPhoneKeys = M.keys.map(function (k) { return { y: Math.round(k.y), scene: k.k.screen.id, sec: k.k.sec }; });
  }

  /* ---------- anclas: dónde y a qué tamaño se dibuja el móvil ---------- */
  function slotFor(sec) {
    var el = M.slots[sec];
    if (!el) { el = document.querySelector('.phone-slot[data-sec="' + sec + '"]'); M.slots[sec] = el; }
    if (!el) return null;
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height * .9 };
  }
  function journeyAnchor(sec) {
    if (M.lane) return M.lane;
    return slotFor(sec) || { x: M.vw / 2, y: M.vh / 2, h: M.vh * .4 };
  }

  /* ---------- estado de pantalla y pose a partir del scroll ---------- */
  function lerpP(a, b, t) {
    var o = {}, k2;
    for (k2 in a) o[k2] = typeof a[k2] === "number" && typeof b[k2] === "number" ? lerp(a[k2], b[k2], t) : a[k2];
    for (k2 in b) if (!(k2 in o)) o[k2] = b[k2];
    return o;
  }
  var ZERO = { ry: 0, rx: 0, rz: 0, s: 1, ox: 0, oy: 0, z: 0 };
  function pose(p) { var o = {}; for (var k2 in ZERO) o[k2] = p && p[k2] !== undefined ? p[k2] : ZERO[k2]; return o; }
  function lerpPose(a, b, t) { var o = {}; for (var k2 in ZERO) o[k2] = lerp(a[k2], b[k2], t); return o; }

  function journeyAt(sy) {
    var ks = M.keys, n = ks.length;
    if (!n) return null;
    if (sy <= ks[0].y) return { a: ks[0].k, b: null, t: 0, i: 0 };
    if (sy >= ks[n - 1].y) return { a: ks[n - 1].k, b: null, t: 0, i: n - 1 };
    for (var i = 0; i < n - 1; i++) if (sy < ks[i + 1].y) return { a: ks[i].k, b: ks[i + 1].k, t: (sy - ks[i].y) / (ks[i + 1].y - ks[i].y), i: i };
    return null;
  }

  function heroScreen(J) {
    var ts = J.tSteps || 0;
    return { id: "page", p: {
      s: lerp(0, .4, sstep(0, .14, ts)),
      beam: ts > .06 && ts < .34 ? (ts - .06) / .26 : 0,
      ok: sstep(.3, .36, ts) * (1 - sstep(.4, .46, ts)),
      save: sstep(.4, .48, ts) * (1 - sstep(.62, .68, ts)),
      acts: sstep(.66, 1, ts)
    } };
  }

  /* ---------- bucle ---------- */
  var cur = null, running = false, ready = false, t0 = performance.now(), mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  var lastOpacity = -1, lastDemo = -1, lastNow = 0, vs = null, mSel = "hero";
  var SLOTS = ["como", "incluye", "quien", "proceso"];
  function visib(cy, h) {                                    // fracción del móvil visible bajo la cabecera
    var top = cy - h / 2, bot = cy + h / 2;
    return clamp((Math.min(bot, M.vh) - Math.max(top, M.header)) / h, 0, 1);
  }

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    if (!ready) return;
    var dt = Math.min(64, now - (lastNow || now)); lastNow = now;
    var realY = window.scrollY;
    // scroll «virtual» amortiguado: escenas y poses avanzan con suavidad aunque la rueda vaya a saltos
    if (vs === null || Math.abs(realY - vs) > M.vh * 3) vs = realY;
    vs += (realY - vs) * (1 - Math.pow(1 - .09, dt / 16.67));
    var sy = vs, t = (now - t0) / 1000;
    var J = window.JANO_PHONE || { tp: 0, tiltX: 0, tiltY: 0, shiftY: 0, tSteps: 0 };

    // 1) Inicio
    var tp = J.tp, turn = smoother(clamp(tp, 0, 1));
    var stickyTop = realY < M.storyTop ? M.storyTop - realY : (realY <= M.storyEnd ? 0 : M.storyEnd - realY);
    var heroA = { x: M.heroX, y: M.heroY + stickyTop + (J.shiftY || 0), h: M.heroH };
    var heroP = {
      ry: lerp(-Math.PI * 1.18, 0, turn) + MathUtils.degToRad(J.tiltY * .9) * tp + Math.sin(t * .6) * .05 * tp,
      rx: lerp(.55, 0, turn) + MathUtils.degToRad(J.tiltX * .9) * tp + Math.sin(t * .8) * .025 * tp,
      rz: lerp(.32, 0, turn), s: lerp(.62, 1, turn), ox: 0, oy: Math.sin(t * 1.1) * .015 * tp, z: lerp(-2.4, 0, sstep(0, 1, tp))
    };
    var heroO = sstep(0, .35, tp);

    // 2) Recorrido
    var wj = sstep(M.storyEnd - M.vh * .02, M.storyEnd + M.vh * .7, sy);
    var j = journeyAt(sy);
    var jScreen, jPose, jA, jO = 1;
    if (j) {
      var tt = smoother(j.t);
      var A = j.a, B = j.b || j.a;
      var pa = pose(A.pose), pb = pose(B.pose);
      jPose = lerpPose(pa, pb, tt);
      if (j.b && A.sec !== B.sec) {                       // cambio de bloque: el móvil «viaja» (se aleja y vuelve)
        var arc = Math.sin(Math.PI * j.t);
        jPose.z -= .55 * arc; jPose.oy += .04 * arc;
        jPose.ry += (B.spin || 0) * arc;
      }
      if (j.b && Math.abs(pa.rz - pb.rz) > 1) jPose.s *= 1 - .22 * Math.sin(Math.PI * j.t);   // al ponerse en horizontal no invade el texto
      if (!j.b || A.screen.id === B.screen.id) jScreen = { a: { id: A.screen.id, p: lerpP(A.screen.p, B.screen.p, tt) }, b: null, t: 0 };
      else jScreen = { a: A.screen, b: B.screen, t: sstep(.28, .72, j.t) };
      var aA = journeyAnchor(A.sec), aB = journeyAnchor(B.sec);
      if (A.demo) aA = aB = M.lane || aA;
      jA = aA === aB ? aA : { x: lerp(aA.x, aB.x, tt), y: lerp(aA.y, aB.y, tt), h: lerp(aA.h, aB.h, tt) };
      if (!M.lane && j.b && A.sec !== B.sec) jO = 1 - .8 * Math.sin(Math.PI * clamp((j.t - .1) / .8, 0, 1));
    }

    // 3) Demo real: el móvil se ajusta a su marco y le cede el sitio
    var wd = 0, hand = 0, demoA = null;
    if (demoPhone) {
      var dr = demoPhone.getBoundingClientRect();
      var dc = dr.top + dr.height / 2;
      wd = sstep(M.vh * 1.25, M.vh * .62, dc);
      hand = sstep(M.vh * .58, M.vh * .5, dc);
      demoA = { x: dr.left + dr.width / 2, y: dc, h: dr.height };
    }

    // Mezcla final
    var A2 = heroA, P = heroP, O = heroO;
    if (j && wj > 0) {
      A2 = { x: lerp(heroA.x, jA.x, smoother(wj)), y: lerp(heroA.y, jA.y, smoother(wj)), h: lerp(heroA.h, jA.h, smoother(wj)) };
      P = lerpPose(heroP, jPose, smoother(wj));
      var arcH = Math.sin(Math.PI * wj); P.z -= .5 * arcH; P.ry += .5 * arcH;
      O = lerp(heroO, jO, wj);
      if (!M.lane) O *= 1 - .75 * Math.sin(Math.PI * clamp((wj - .05) / .9, 0, 1));   // en móvil cruza el texto casi transparente
    }
    if (demoA && wd > 0) {
      A2 = { x: lerp(A2.x, demoA.x, wd), y: lerp(A2.y, demoA.y, wd), h: lerp(A2.h, demoA.h, wd) };
      P = lerpPose(P, ZERO, wd);
    }
    O *= 1 - hand;

    // 4) Móvil: el teléfono va «pegado» a su escenario (inicio, franja de cada bloque o demo).
    //    Nunca vuela por encima del texto: cambia de escenario cuando el anterior ya casi no se ve.
    var mScreen = null, glued = null;
    if (!M.lane) {
      var cands = [{ k: "hero", a: heroA }];
      SLOTS.forEach(function (sec) { var r = slotFor(sec); if (r) cands.push({ k: sec, a: r }); });
      if (demoA) cands.push({ k: "demo", a: demoA });
      var best = null, curC = null;
      cands.forEach(function (c) {
        c.v = visib(c.a.y, c.a.h);
        if (c.k === mSel) curC = c;
        if (!best || c.v > best.v) best = c;
      });
      if (curC && curC.v >= best.v - .12 && curC.v > .05) best = curC;      // histéresis: sin parpadeos
      mSel = best.k; glued = best;
      var vf = sstep(0, .3, best.v);
      if (best.k === "hero") { A2 = heroA; P = heroP; O = heroO * vf; mScreen = { a: heroScreen(J), b: null, t: 0 }; }
      else if (best.k === "demo") { A2 = demoA; P = ZERO; O = vf * (1 - hand); mScreen = { a: SCRIPT[SCRIPT.length - 1].screen, b: null, t: 0 }; }
      else {
        A2 = best.a; O = vf; P = jPose || ZERO; mScreen = jScreen || null;
        // si el guion aún no ha llegado a este bloque (o ya lo ha dejado), se muestra su primera (o última) escena
        if (j) {
          var si = SLOTS.indexOf(best.k), ja = SLOTS.indexOf(j.a.sec), jb = SLOTS.indexOf((j.b || j.a).sec);
          var own = SCRIPT.filter(function (k4) { return k4.sec === best.k; });
          var pick = null;
          if (own.length && ja !== si) pick = (ja > si || (ja < 0 && jb < 0)) ? own[own.length - 1] : own[0];
          if (pick) { P = pose(pick.pose); mScreen = { a: pick.screen, b: null, t: 0 }; }
        }
      }
    }

    // Pantalla
    var scr;
    if (mScreen) scr = mScreen;
    else if (wj <= 0 || !j) scr = { a: heroScreen(J), b: null, t: 0 };
    else if (wj < 1 && j.i === 0 && sy <= M.keys[0].y) scr = { a: heroScreen(J), b: SCRIPT[0].screen, t: sstep(.2, .8, wj) };
    else scr = jScreen;
    if (layerA.set(scr.a)) texA.needsUpdate = true;
    var fade = scr.b ? scr.t : 0;
    if (scr.b && fade > .002 && layerB.set(scr.b)) texB.needsUpdate = true;
    model.screenB.visible = fade > .002;
    model.screenMatB.opacity = fade;

    // Inclinación por ratón (sutil, solo escritorio)
    mouse.x += (mouse.tx - mouse.x) * .06; mouse.y += (mouse.ty - mouse.y) * .06;
    var tilt = finePointer && M.lane ? wj * (1 - wd) : 0;

    // Suavizado final para un movimiento continuo sin saltos
    var target = {
      x: A2.x + P.ox * A2.h, y: A2.y + P.oy * A2.h, h: A2.h * P.s,
      ry: P.ry + mouse.x * .12 * tilt + Math.sin(t * .5) * .03 * wj * (1 - wd), rx: P.rx + mouse.y * .08 * tilt, rz: P.rz, z: P.z
    };
    // Encaje en pantalla: nunca bajo la cabecera ni fuera de los bordes (salvo al llegar a la demo)
    if (glued && glued.k !== "hero" && glued.k !== "demo") {      // móvil: cabe entero en su franja, también en horizontal
      var ar0 = DIM.W / H, c0 = Math.abs(Math.cos(target.rz)), s0 = Math.abs(Math.sin(target.rz));
      target.h = Math.min(target.h, glued.a.h / (c0 + ar0 * s0), (M.vw * .9) / (ar0 * c0 + s0));
      target.y = glued.a.y; target.x = glued.a.x;
    }
    if (wd < .5 && M.lane) {
      var ar = DIM.W / H, cz = Math.abs(Math.cos(target.rz)), sz = Math.abs(Math.sin(target.rz));
      var halfH = target.h / 2 * cz + target.h * ar / 2 * sz, halfW = target.h * ar / 2 * cz + target.h / 2 * sz;
      var topMin = M.header + 14, botMax = M.vh - 14;
      var maxH = (botMax - topMin) / 2;
      if (halfH > maxH && wj > .5) { var f = maxH / halfH; target.h *= f; halfH = maxH; halfW *= f; }
      if (wj > .5 && j && !(!M.lane && j.b && j.a.sec !== j.b.sec)) target.y = clamp(target.y, topMin + halfH, botMax - halfH);
      target.x = clamp(target.x, halfW + 8, M.vw - halfW - 8);
    }
    if (!cur) cur = target;
    var k3 = wd > .98 ? 1 : 1 - Math.pow(1 - .12, dt / 16.67);   // independiente de los Hz de la pantalla
    for (var key2 in target) {
      var kk = glued && (key2 === "x" || key2 === "y" || key2 === "h") ? 1 : k3;   // en móvil la posición va fija a su escenario
      cur[key2] += (target[key2] - cur[key2]) * kk;
    }

    // Coordenadas de pantalla → mundo (plano z = 0)
    var wx = (cur.x - M.vw / 2) / M.px, wy = -(cur.y - M.ch / 2) / M.px;
    var sc = cur.h / (H * M.px);
    pivot.position.set(wx, wy, cur.z);
    pivot.rotation.set(cur.rx, cur.ry, cur.rz);
    pivot.scale.setScalar(sc);
    shadow.position.set(wx, wy - (H / 2) * sc - .16 * sc, cur.z - .2);
    shadow.scale.set(sc * 1.1, sc, 1);
    shadow.material.opacity = .7 * (1 - Math.abs(Math.sin(cur.rz))) * (1 - wd);

    if (Math.abs(O - lastOpacity) > .002) { canvas.style.opacity = O.toFixed(3); lastOpacity = O; }
    if (demoPhone && Math.abs(hand - lastDemo) > .002) { demoPhone.style.opacity = hand.toFixed(3); lastDemo = hand; }
    if (O > .003) renderer.render(scene, camera);
  }
  function start() { if (running || !ready) return; running = true; requestAnimationFrame(frame); }
  function stop() { running = false; }

  /* ---------- arranque ---------- */
  var base = "";
  var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.all([fontsReady, screen.load(base), loadBackLogo()]).then(function (r) {
    document.body.appendChild(canvas);
    root.classList.add("has-phone3d");
    if (demoPhone) demoPhone.style.opacity = "0";
    // la demo real ya no hace su propia entrada: el móvil 3D llega hasta ella
    if (window.ScrollTrigger) {
      window.ScrollTrigger.getAll().forEach(function (st) { if (st.trigger === demoPhone && st.animation) { st.animation.progress(1); st.kill(); } });
      if (window.gsap) window.gsap.set(demoPhone, { clearProps: "transform" });
      window.ScrollTrigger.addEventListener("refresh", measure);
      window.ScrollTrigger.refresh();
    }
    measure();
    renderer.compile(scene, camera);
    ready = true;
    start();
  }).catch(function () { fail(); });

  function loadBackLogo() {
    return fetch("assets/jano-icono.svg").then(function (r) { return r.text(); }).then(function (txt) {
      txt = txt.replace(/var\(--logo-ink,[^)]*\)/g, "#E8DCC4").replace(/var\(--logo-accent,[^)]*\)/g, GOLD);
      return new Promise(function (res) {
        var img = new Image();
        img.onload = function () {
          var c = document.createElement("canvas"); c.width = c.height = 512;
          var x = c.getContext("2d"), s = 512 / Math.max(img.width, img.height);
          x.drawImage(img, (512 - img.width * s) / 2, (512 - img.height * s) / 2, img.width * s, img.height * s);
          var tx = new CanvasTexture(c); tx.colorSpace = SRGBColorSpace;
          model.backLogo.material.map = tx; model.backLogo.material.needsUpdate = true; model.backLogo.visible = true;
          res();
        };
        img.onerror = function () { res(); };
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(txt);
      });
    }).catch(function () {});
  }

  var resizeT = 0, lastW = window.innerWidth, lastH = window.innerHeight;
  window.addEventListener("resize", function () {
    clearTimeout(resizeT);
    resizeT = setTimeout(function () {
      if (!ready) return;
      var w2 = window.innerWidth, h2 = window.innerHeight;
      // en móvil, la barra del navegador cambia el alto al hacer scroll: no recalcular por eso
      if (w2 === lastW && Math.abs(h2 - lastH) < 140) return;
      lastW = w2; lastH = h2; measure();
    }, 150);
  }, { passive: true });
  window.addEventListener("load", function () { if (ready) measure(); });
  if (finePointer) window.addEventListener("pointermove", function (e) {
    mouse.tx = (e.clientX / window.innerWidth - .5) * 2; mouse.ty = (e.clientY / window.innerHeight - .5) * 2;
  }, { passive: true });
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduce.addEventListener) reduce.addEventListener("change", function (e) { if (e.matches) fail(); });
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); fail(); });
})();
