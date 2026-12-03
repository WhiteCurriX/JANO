/* ==========================================================================
   Jano · motor de movimiento (sin dependencias)
   - Escena «de papel a móvil» ligada al scroll (sticky + progreso 0→1)
   - Polvo dorado en canvas 2D (pausado fuera de pantalla o con la pestaña oculta)
   - Titulares con máscara, línea de proceso, inclinación 3D y botones magnéticos
   Solo se animan transform y opacity. Con prefers-reduced-motion todo queda estático.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- utilidades ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function seg(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }       // progreso de un tramo
  function ease(t) { return 1 - Math.pow(1 - t, 3); }                      // easeOutCubic
  function easeIO(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ---------- modo estático ---------- */
  function setStatic(on) { root.classList.toggle("is-static", on); }
  setStatic(reduce.matches);

  /* ---------- titulares con máscara (una sola vez al entrar) ---------- */
  var titles = document.querySelectorAll(".mask-title");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -12% 0px" });
    titles.forEach(function (t) { io.observe(t); });
  } else {
    titles.forEach(function (t) { t.classList.add("is-in"); });
  }

  /* ---------- botón de giro en modo estático ---------- */
  var card = document.querySelector(".card3d");
  var flipBtn = document.getElementById("flip-btn");
  if (card && flipBtn) {
    flipBtn.addEventListener("click", function () {
      var on = !card.classList.contains("is-flipped");
      card.classList.toggle("is-flipped", on);
      flipBtn.setAttribute("aria-pressed", String(on));
      flipBtn.querySelector("[data-label]").textContent = on ? "Ver la cara de papel" : "Ver la cara digital";
    });
  }

  /* ======================================================================
     ESCENA PRINCIPAL
     Capítulos (p = progreso del scroll dentro de .story):
       0.00–0.08  reposo: tarjeta de papel flotando
       0.08–0.38  la tarjeta gira y muestra su cara digital; el texto se retira
       0.38–0.66  la tarjeta se parte por la costura dorada; el papel se repliega
                  y el móvil aparece desde el fondo
       0.66–0.95  los tres pasos se encienden; el polvo dorado sale del QR
     ====================================================================== */
  var story = document.querySelector(".story");
  var sticky = story && story.querySelector(".story__sticky");
  var copy = story && story.querySelector(".story__copy");
  var paper = story && story.querySelector(".story__paper");
  var seam = story && story.querySelector(".story__seam");
  var halfL = story && story.querySelector(".half--l");
  var halfR = story && story.querySelector(".half--r");
  var phone = story && story.querySelector(".phone3d");
  var steps = story ? story.querySelectorAll(".story__steps li") : [];
  var hint = story && story.querySelector(".scroll-hint");
  var faces = story ? story.querySelectorAll(".card3d .face, .card3d .edge") : [];

  var state = { p: 0, target: 0, mx: 0, my: 0, tmx: 0, tmy: 0, visible: true, running: false };
  var vertical = false;

  function measure() {
    vertical = window.innerWidth <= 900;
    if (sticky && copy) {
      if (vertical) {
        var prev = copy.style.transform; copy.style.transform = "";
        var y = copy.getBoundingClientRect().bottom - sticky.getBoundingClientRect().top;
        copy.style.transform = prev;
        sticky.style.setProperty("--split", Math.round(y) + "px");
      } else {
        sticky.style.removeProperty("--split");
      }
    }
  }

  function readScroll() {
    if (!story) return;
    var r = story.getBoundingClientRect();
    var total = story.offsetHeight - window.innerHeight;
    state.target = total > 0 ? clamp(-r.top / total, 0, 1) : 0;
    state.visible = r.bottom > 0 && r.top < window.innerHeight;
  }

  function render() {
    var p = state.p;
    var tFlip = easeIO(seg(p, .08, .38));
    var tSplit = easeIO(seg(p, .38, .66));
    var tCopy = ease(seg(p, .04, .30));
    var tSteps = seg(p, .62, .92);
    var idle = 1 - seg(p, 0, .1);                     // flotación solo al principio
    var t = performance.now() / 1000;
    var bob = Math.sin(t * 1.2) * 6 * idle;

    // Inclinación por cursor (escritorio) o por gravedad suave (móvil)
    var tiltX = state.my * -6, tiltY = state.mx * 8;

    // Texto: se retira hacia arriba (en vertical se queda pero se atenúa)
    if (copy) {
      if (vertical) {
        copy.style.opacity = String(1 - tCopy);
        copy.style.transform = "translate3d(0," + (-tCopy * 30) + "px,0)";
      } else {
        copy.style.opacity = String(1 - tCopy);
        copy.style.transform = "translate3d(0," + (-tCopy * 60) + "px,0)";
      }
      copy.style.pointerEvents = tCopy > .9 ? "none" : "";
    }
    if (hint) hint.style.opacity = String(1 - seg(p, 0, .06));

    // Fondo: el papel se repliega y la costura se disuelve
    if (paper) paper.style.transform = vertical ? "scaleY(" + (1 - tSplit) + ")" : "scaleX(" + (1 - tSplit) + ")";
    if (seam) {
      seam.style.opacity = String(1 - tSplit * .9);
      seam.style.transform = vertical
        ? "translate3d(0," + (-tSplit * window.innerHeight * .5) + "px,0)"
        : "translate3d(" + (-tSplit * window.innerWidth * .5) + "px,0,0)";
    }

    // Tarjeta: giro completo y después se parte en dos caras
    var rotY = tFlip * 180 + tiltY * (1 - tSplit);
    var rotX = 8 * (1 - tFlip) * idle + tiltX * (1 - tSplit) - 4 * tFlip * (1 - tSplit);
    var shiftY = vertical ? -ease(seg(p, .38, .74)) * window.innerHeight * .2 : 0;
    var lift = lerp(0, -40, tSplit) + shiftY;
    if (card) card.style.transform =
      "translate3d(0," + (bob + lift) + "px,0) rotateX(" + rotX.toFixed(2) + "deg) rotateY(" + rotY.toFixed(2) + "deg) rotateZ(" + (-6 * (1 - tFlip)).toFixed(2) + "deg)";

    // Separación como dos puertas (en coordenadas de la tarjeta ya girada)
    var gap = tSplit * (vertical ? 70 : 115);
    var open = tSplit * 38;
    var fade = 1 - seg(p, .56, .68);
    if (halfL) halfL.style.transform = "translate3d(" + (-gap) + "%,0," + (tSplit * 40) + "px) rotateY(" + (-open) + "deg)";
    if (halfR) halfR.style.transform = "translate3d(" + gap + "%,0," + (tSplit * 40) + "px) rotateY(" + open + "deg)";
    // la opacidad va en las caras (no en la mitad) para no aplanar el 3D
    for (var f = 0; f < faces.length; f++) faces[f].style.opacity = String(fade);

    // Móvil: emerge desde detrás de la tarjeta
    if (phone) {
      var tp = ease(seg(p, .44, .74));
      var s = lerp(.55, vertical ? .92 : 1.08, tp);
      phone.style.opacity = String(tp);
      phone.style.transform = "translate3d(0," + (lerp(40, 0, tp) + shiftY) + "px," + lerp(-120, 0, tp) + "px) rotateY(" + (tiltY * .6 * tp - 8 * (1 - tp)).toFixed(2) + "deg) rotateX(" + (tiltX * .6 * tp) .toFixed(2) + "deg) scale(" + s.toFixed(3) + ")";
    }

    // Datos para el móvil 3D (phone3d.js), si está activo
    window.JANO_PHONE = { tp: ease(seg(p, .44, .74)), tiltX: tiltX, tiltY: tiltY, shiftY: shiftY, tSteps: tSteps };

    // Pasos
    for (var i = 0; i < steps.length; i++) {
      var ts = ease(seg(tSteps, i * .28, i * .28 + .4));
      steps[i].style.opacity = String(ts);
      steps[i].style.transform = vertical ? "translate3d(0," + (16 * (1 - ts)) + "px,0)" : "translate3d(" + (24 * (1 - ts)) + "px,0,0)";
    }

    dust.intensity = .35 + tSplit * .4 + tSteps * .6;
    dust.emitFromQR = tSteps > 0;
  }

  /* ---------- polvo dorado (canvas 2D) ---------- */
  var dust = (function () {
    var c = story && story.querySelector(".story__dust");
    var api = { intensity: .4, emitFromQR: false, step: function () {}, resize: function () {} };
    if (!c || !c.getContext) return api;
    var ctx = c.getContext("2d"), W = 0, H = 0, dpr = 1, parts = [];
    var lowPower = (navigator.hardwareConcurrency || 4) <= 4 || window.innerWidth < 600;
    var MAX = lowPower ? 60 : 140;
    function spawn(fromQR) {
      var x, y, vx, vy;
      if (fromQR && phone) {
        var r = phone.getBoundingClientRect(), cr = c.getBoundingClientRect();
        x = r.left - cr.left + r.width * .5 + (Math.random() - .5) * r.width * .4;
        y = r.top - cr.top + r.height * .72;
        var a = Math.random() * Math.PI * 2, sp = .4 + Math.random() * 1.2;
        vx = Math.cos(a) * sp; vy = Math.sin(a) * sp - .5;
      } else {
        x = vertical ? Math.random() * W : W * .5 + Math.random() * W * .5;
        y = vertical ? H * .5 + Math.random() * H * .5 : Math.random() * H;
        vx = (Math.random() - .5) * .15; vy = -.08 - Math.random() * .25;
      }
      return { x: x, y: y, vx: vx, vy: vy, life: 0, max: 220 + Math.random() * 260, r: .6 + Math.random() * 1.6 };
    }
    api.resize = function () {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = c.clientWidth; H = c.clientHeight;
      c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    api.step = function () {
      var want = Math.round(MAX * clamp(api.intensity, 0, 1.2));
      while (parts.length < want) parts.push(spawn(api.emitFromQR && Math.random() < .6));
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      for (var i = parts.length - 1; i >= 0; i--) {
        var q = parts[i];
        q.life++; q.x += q.vx + state.mx * .25; q.y += q.vy; q.vx *= .995; q.vy *= .995;
        var k = q.life / q.max, a = Math.sin(Math.PI * k) * .75;
        if (k >= 1 || q.y < -10 || q.x < -10 || q.x > W + 10) { parts.splice(i, 1); continue; }
        ctx.beginPath();
        ctx.fillStyle = "rgba(240,179,90," + a.toFixed(3) + ")";
        ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      if (parts.length > want + 20) parts.length = want + 20;
    };
    return api;
  })();

  /* ---------- bucle: solo corre si la escena es visible y la pestaña activa ---------- */
  function loop() {
    if (!state.running) return;
    readScroll();
    state.p += (state.target - state.p) * (vertical ? .12 : .08);       // amortiguación suave
    if (Math.abs(state.target - state.p) < .0005) state.p = state.target;
    state.mx += (state.tmx - state.mx) * .08;
    state.my += (state.tmy - state.my) * .08;
    if (state.visible) { render(); dust.step(); }
    requestAnimationFrame(loop);
  }
  function start() {
    if (state.running || !story || root.classList.contains("is-static")) return;
    state.running = true; requestAnimationFrame(loop);
  }
  function stop() { state.running = false; }

  function resetStatic() {
    [copy, paper, seam, card, halfL, halfR, phone, hint].forEach(function (el) { if (el) { el.style.transform = ""; el.style.opacity = ""; } });
    steps.forEach(function (el) { el.style.transform = ""; el.style.opacity = ""; });
    faces.forEach(function (el) { el.style.opacity = ""; });
  }

  if (story) {
    measure(); dust.resize(); readScroll(); state.p = state.target;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    window.addEventListener("resize", function () { measure(); dust.resize(); }, { passive: true });
    if (finePointer) {
      sticky.addEventListener("pointermove", function (e) {
        state.tmx = (e.clientX / window.innerWidth - .5) * 2;
        state.tmy = (e.clientY / window.innerHeight - .5) * 2;
      }, { passive: true });
      sticky.addEventListener("pointerleave", function () { state.tmx = 0; state.tmy = 0; });
    }
    document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
    var handleReduce = function () {
      setStatic(reduce.matches);
      if (reduce.matches) { stop(); resetStatic(); } else { start(); }
    };
    if (reduce.addEventListener) reduce.addEventListener("change", handleReduce);
    if (!reduce.matches) start();
  }

  /* ---------- móvil 3D realista: se carga después, solo con WebGL y movimiento ----------
     «journey-on» se pone ya (antes de cargar nada) para reservar el carril del móvil y evitar saltos. */
  var hasGL = (function () {
    try { var c = document.createElement("canvas"); return !!(c.getContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
    catch (e) { return false; }
  })();
  if (story && !reduce.matches && hasGL) root.classList.add("journey-on");
  if (story && !reduce.matches && hasGL) {
    var loadPhone3d = function () {
      var sc = document.createElement("script"); sc.src = "js/phone3d.js"; sc.async = true;
      document.body.appendChild(sc);
    };
    var whenIdle = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(loadPhone3d, { timeout: 1500 }); };
    if (document.readyState === "complete") whenIdle(); else window.addEventListener("load", whenIdle);
  }

  /* ======================================================================
     PROCESO: la línea dorada avanza con el scroll y enciende cada paso
     ====================================================================== */
  var proc = document.querySelector(".steps[data-progress]");
  if (proc && !window.ScrollTrigger) {
    var items = proc.querySelectorAll("li");
    var ticking = false;
    var updateProc = function () {
      ticking = false;
      var r = proc.getBoundingClientRect(), vh = window.innerHeight;
      var t = reduce.matches ? 1 : clamp((vh * .8 - r.top) / (r.height + vh * .35), 0, 1);
      proc.style.setProperty("--line", t.toFixed(3));
      items.forEach(function (li, i) { li.classList.toggle("is-on", t >= (i / items.length) + .02); });
    };
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(updateProc); } }, { passive: true });
    updateProc();
  }

  /* ======================================================================
     MICROINTERACCIONES (solo puntero fino y sin movimiento reducido)
     ====================================================================== */
  if (finePointer && !reduce.matches) {
    document.querySelectorAll(".tilt").forEach(function (el) {
      var raf = 0;
      if (window.gsap) {                     // con GSAP, el giro comparte motor con el scroll
        el.addEventListener("pointermove", function (e) {
          var r = el.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
          gsap.to(el, { rotateX: -y * 7, rotateY: x * 9, transformPerspective: 900, duration: .5, ease: "power3.out", overwrite: "auto" });
        });
        el.addEventListener("pointerleave", function () { gsap.to(el, { rotateX: 0, rotateY: 0, duration: .9, ease: "elastic.out(1, .5)", overwrite: "auto" }); });
        return;
      }
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0; el.classList.add("is-tilting");
          el.style.transform = "perspective(900px) rotateX(" + (-y * 6).toFixed(2) + "deg) rotateY(" + (x * 8).toFixed(2) + "deg) translateZ(0)";
        });
      });
      el.addEventListener("pointerleave", function () { el.classList.remove("is-tilting"); el.style.transform = ""; });
    });
    document.querySelectorAll(".magnetic").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        el.style.transform = "translate(" + (x * .18).toFixed(1) + "px," + (y * .28).toFixed(1) + "px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }
})();
