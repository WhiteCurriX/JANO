/* Jano · coreografía de scroll con GSAP + ScrollTrigger + SplitText
   Desde «Una tarjeta híbrida…» hasta el final. El hero sigue en story.js.
   Sin GSAP o con «reducir movimiento», la página se queda en su versión estática. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!window.gsap || !window.ScrollTrigger || reduce.matches) return;

  gsap.registerPlugin(ScrollTrigger);
  var hasSplit = !!window.SplitText;
  if (hasSplit) gsap.registerPlugin(SplitText);
  root.classList.add("has-gsap");

  var EASE = "expo.out";
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  gsap.defaults({ ease: "power3.out", duration: 1 });
  ScrollTrigger.config({ ignoreMobileResize: true });

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ======================================================================
     1. SCROLL SUAVE (solo ratón/trackpad de escritorio)
     Interpola la rueda con el reloj de GSAP: la página «flota» y todas las
     animaciones con scrub van en el mismo fotograma. Teclado, barra de scroll
     y anclas siguen siendo nativos.
     ====================================================================== */
  var smooth = (function () {
    var api = { stop: function () {}, to: null };
    if (!finePointer) return api;
    var WHEEL = .55;                                   // cada golpe de rueda recorre ~55 % de lo normal
    var target = window.scrollY, current = target, active = false;
    var max = function () { return document.documentElement.scrollHeight - window.innerHeight; };
    var scrollableAncestor = function (el) {
      for (; el && el !== document.body; el = el.parentElement) {
        var s = getComputedStyle(el);
        if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
      }
      return false;
    };
    window.addEventListener("wheel", function (e) {
      if (e.ctrlKey || e.defaultPrevented || scrollableAncestor(e.target)) return;
      e.preventDefault();
      var d = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1) * WHEEL;
      if (!active) { target = current = window.scrollY; }
      target = Math.max(0, Math.min(max(), target + d));
      active = true;
    }, { passive: false });
    // Si el scroll cambia por otra vía (teclado, barra, ancla), lo seguimos sin pelear
    window.addEventListener("scroll", function () { if (!active) target = current = window.scrollY; }, { passive: true });
    gsap.ticker.add(function (time, dt) {
      if (!active) return;
      var k = 1 - Math.pow(1 - .072, dt / 16.67);           // misma suavidad a 60, 120 o 144 Hz
      current += (target - current) * k;
      if (Math.abs(target - current) < .5) { current = target; active = false; }
      window.scrollTo({ top: current, behavior: "instant" });
    });
    api.stop = function () { active = false; target = current = window.scrollY; };
    return api;
  })();
  // Un clic en un ancla corta la inercia para no pelear con el scroll nativo
  document.addEventListener("click", function (e) { if (e.target.closest('a[href^="#"]')) smooth.stop(); });

  /* ======================================================================
     2. TÍTULOS Y ENTRADILLAS: palabras que suben desde su máscara
     ====================================================================== */
  var heads = $$(".section .section-head");
  heads.forEach(function (head) {
    var h2 = $("h2", head), p = $("p", head);
    var tl = gsap.timeline({ scrollTrigger: { trigger: head, start: "top 85%", once: true } });
    if (h2 && hasSplit) {
      var inner = $(".mask-title > span > span", head) || h2;
      var st = new SplitText(inner, { type: "words", mask: "words", wordsClass: "w" });
      tl.from(st.words, { yPercent: 115, rotate: 7, transformOrigin: "0% 100%", duration: 1.25, ease: EASE, stagger: .055 });
    }
    if (p) {
      if (hasSplit) {
        var sp = new SplitText(p, { type: "lines", mask: "lines", linesClass: "l" });
        tl.from(sp.lines, { yPercent: 105, duration: 1.1, ease: EASE, stagger: .08 }, "-=.95");
      } else {
        tl.from(p, { y: 24, autoAlpha: 0 }, "-=.8");
      }
    }
    // Paralaje leve del bloque completo mientras cruza la pantalla
    gsap.fromTo(head, { y: 40 }, {
      y: -30, ease: "none",
      scrollTrigger: { trigger: head.closest(".section"), start: "top bottom", end: "bottom top", scrub: 1.2 }
    });
  });

  /* Inclinación según la velocidad del scroll: los títulos «arrastran» y vuelven solos */
  var skewTargets = $$(".section .section-head h2");
  if (skewTargets.length) {
    var proxy = { skew: 0 };
    var setSkew = gsap.quickSetter(skewTargets, "skewY", "deg");
    var clampSkew = gsap.utils.clamp(-4, 4);
    ScrollTrigger.create({
      start: 0, end: "max",
      onUpdate: function (self) {
        var sk = clampSkew(self.getVelocity() / -350);
        if (Math.abs(sk) > Math.abs(proxy.skew)) {
          proxy.skew = sk;
          gsap.to(proxy, { skew: 0, duration: .9, ease: "power3", overwrite: true, onUpdate: function () { setSkew(proxy.skew); } });
        }
      }
    });
  }

  /* ======================================================================
     3. CÓMO FUNCIONA: la línea se dibuja y cada paso cae en su sitio
     ====================================================================== */
  var flow = $(".flow");
  if (flow) {
    var lis = $$("li", flow);
    lis.forEach(function (li, i) {
      var line = document.createElement("span"); line.className = "flow__line"; line.setAttribute("aria-hidden", "true");
      var num = document.createElement("span"); num.className = "flow__num"; num.setAttribute("aria-hidden", "true"); num.textContent = i + 1;
      li.prepend(line); li.prepend(num);
    });
    var ftl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: flow, start: "top 82%", end: "bottom 60%", scrub: 1 }
    });
    lis.forEach(function (li, i) {
      var at = i * .55;
      ftl.fromTo($(".flow__line", li), { scaleX: 0 }, { scaleX: 1, duration: 1 }, at)
         .fromTo($(".flow__num", li), { scale: 0, rotate: -120 }, { scale: 1, rotate: 0, duration: .5, ease: "back.out(2)" }, at)
         .fromTo($("h3", li), { yPercent: 60, autoAlpha: 0, filter: "blur(6px)" }, { yPercent: 0, autoAlpha: 1, filter: "blur(0px)", duration: .6, ease: "power2.out" }, at + .2)
         .fromTo($("p", li), { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .6, ease: "power2.out" }, at + .32);
    });
    var note = $(".note-line");
    if (note) {
      gsap.timeline({ scrollTrigger: { trigger: note, start: "top 88%", end: "top 55%", scrub: 1 } })
        .fromTo(note, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", ease: "power2.inOut" })
        .fromTo(note.children, { x: 40, autoAlpha: 0 }, { x: 0, autoAlpha: 1, stagger: .15, ease: "power2.out" }, "<.25");
    }
  }

  /* ======================================================================
     4. QUÉ RECIBES: las tres piezas salen de detrás de la central, como un abanico
     ====================================================================== */
  var pieces = $(".pieces");
  if (pieces) {
    var cards = $$(".piece", pieces);
    var mm = gsap.matchMedia();
    var journey = root.classList.contains("journey-on");   // con el móvil 3D al lado, las piezas van en columna
    mm.add(journey ? "(min-width: 1px) and (max-width: 0px)" : "(min-width: 961px)", function () {
      var side = [cards[0], cards[2]], feat = cards[1];
      var ptl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: pieces, start: "top 92%", end: "top 30%", scrub: 1.2 } });
      ptl.fromTo(feat, { y: 160, rotateX: 28, scale: .86, autoAlpha: 0 }, { y: 0, rotateX: 0, scale: 1, autoAlpha: 1, duration: .7, ease: "power2.out" }, 0)
         .fromTo(side[0], { xPercent: 85, rotateY: 38, rotateZ: -6, scale: .8, autoAlpha: 0 }, { xPercent: 0, rotateY: 0, rotateZ: 0, scale: 1, autoAlpha: 1, duration: 1, ease: "power3.out" }, .25)
         .fromTo(side[1], { xPercent: -85, rotateY: -38, rotateZ: 6, scale: .8, autoAlpha: 0 }, { xPercent: 0, rotateY: 0, rotateZ: 0, scale: 1, autoAlpha: 1, duration: 1, ease: "power3.out" }, .25);
      return function () { gsap.set(cards, { clearProps: "transform,opacity,visibility" }); };
    });
    mm.add(journey ? "(min-width: 1px)" : "(max-width: 960px)", function () {
      cards.forEach(function (c, i) {
        gsap.fromTo(c, { y: 90, rotateX: 22, scale: .94, autoAlpha: 0 }, {
          y: 0, rotateX: 0, scale: 1, autoAlpha: 1, ease: "none",
          scrollTrigger: { trigger: c, start: "top 95%", end: "top 60%", scrub: 1 }
        });
      });
    });
    // Contenido interno: iconos que se dibujan y viñetas en cascada
    cards.forEach(function (c) {
      var paths = $$(".piece__icon svg *", c).filter(function (el) { return el.getTotalLength; });
      var tl = gsap.timeline({ scrollTrigger: { trigger: c, start: "top 70%", once: true } });
      paths.forEach(function (el) {
        var len = el.getTotalLength();
        tl.fromTo(el, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.4, ease: "power2.inOut" }, 0);
      });
      tl.from($$("li", c), { x: -18, autoAlpha: 0, stagger: .07, duration: .8, ease: EASE }, .2);
    });
  }

  /* ======================================================================
     5. PARA QUIÉN: la tarjeta azul se abre como una ventana
     ====================================================================== */
  var aud = $(".audience");
  if (aud) {
    var main = $(".aud--main", aud), rest = $$(".aud:not(.aud--main)", aud);
    if (main) {
      gsap.timeline({ scrollTrigger: { trigger: aud, start: "top 88%", end: "top 35%", scrub: 1 } })
        .fromTo(main, { clipPath: "inset(18% 22% 18% 22% round 40px)" }, { clipPath: "inset(0% 0% 0% 0% round 24px)", ease: "power2.inOut" })
        .fromTo(main.children, { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: .12, ease: "power2.out" }, "<.3");
    }
    rest.forEach(function (el, i) {
      gsap.fromTo(el, { x: 80 + i * 30, rotateY: -14, autoAlpha: 0 }, {
        x: 0, rotateY: 0, autoAlpha: 1, ease: "none",
        scrollTrigger: { trigger: el, start: "top 95%", end: "top 62%", scrub: 1 }
      });
    });
    var tags = $$(".tags li", aud);
    if (tags.length) gsap.from(tags, {
      scale: .4, autoAlpha: 0, y: 14, stagger: { each: .05, from: "random" }, duration: .7, ease: "back.out(2.2)",
      scrollTrigger: { trigger: tags[0].parentNode, start: "top 85%", once: true }
    });
  }

  /* ======================================================================
     6. CÓMO TRABAJAMOS: sección fijada; la línea dorada recorre los cuatro pasos
     ====================================================================== */
  var proc = $(".steps[data-progress]");
  if (proc) {
    var items = $$("li", proc);
    var light = function (t) { items.forEach(function (li, i) { li.classList.toggle("is-on", t >= i / items.length + .02); }); };
    var mmp = gsap.matchMedia();
    mmp.add({ pin: "(min-width: 901px) and (min-height: 620px)", flat: "(max-width: 900px), (max-height: 619px)" }, function (ctx) {
      var pinIt = ctx.conditions.pin;
      var tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: pinIt
          ? { trigger: proc.closest(".section"), start: "top top", end: "+=210%", pin: true, scrub: 1, anticipatePin: 1, onUpdate: function (s) { light(s.progress * 1.04); } }
          : { trigger: proc, start: "top 78%", end: "bottom 55%", scrub: 1, onUpdate: function (s) { light(s.progress); } }
      });
      tl.fromTo(proc, { "--line": 0 }, { "--line": 1, duration: 1 }, 0);
      items.forEach(function (li, i) {
        var at = i / items.length;
        tl.fromTo($$("h3, p", li), { y: 46, autoAlpha: .08 }, { y: 0, autoAlpha: 1, stagger: .04, duration: .18, ease: "power2.out" }, at);
      });
      return function () { light(1); };
    });
  }

  /* ======================================================================
     7. EJEMPLO: el móvil se endereza y el vídeo se abre a pantalla
     ====================================================================== */
  var phone = $(".demo__phone");
  if (phone && !root.classList.contains("journey-on")) {
    gsap.fromTo(phone, { rotateY: -32, rotateX: 12, rotateZ: 4, y: 140, scale: .86 }, {
      rotateY: 0, rotateX: 0, rotateZ: 0, y: 0, scale: 1, ease: "none",
      scrollTrigger: { trigger: phone, start: "top bottom", end: "center 55%", scrub: 1.2 }
    });
  }
  if (phone) {
    gsap.from($$(".demo__link", phone.closest(".demo")), {
      x: -50, autoAlpha: 0, stagger: .12, duration: 1.1, ease: EASE,
      scrollTrigger: { trigger: ".demo__links", start: "top 85%", once: true }
    });
  }
  var vframe = $(".video__frame");
  if (vframe) {
    gsap.timeline({ scrollTrigger: { trigger: vframe, start: "top 98%", end: "top 25%", scrub: 1.2 } })
      .fromTo(vframe, { clipPath: "inset(10% 16% 10% 16% round 48px)", y: 60 }, { clipPath: "inset(0% 0% 0% 0% round 24px)", y: 0, ease: "power2.inOut" });
    var vid = $("video", vframe);
    if (vid) gsap.fromTo(vid, { scale: 1.22, yPercent: -6 }, {
      scale: 1, yPercent: 6, ease: "none",
      scrollTrigger: { trigger: vframe, start: "top bottom", end: "bottom top", scrub: 1 }
    });
  }

  /* ======================================================================
     8. PLANES: las tarjetas se levantan y los precios cuentan hasta su cifra
     ====================================================================== */
  var plans = $(".plans");
  if (plans) {
    var pcs = $$(".plan", plans);
    gsap.from(pcs, {
      y: 110, rotateX: -16, transformOrigin: "50% 0%", autoAlpha: 0, duration: 1.3, ease: EASE,
      stagger: { each: .12, from: "center" },
      scrollTrigger: { trigger: plans, start: "top 82%", once: true }
    });
    $$(".price", plans).forEach(function (pr) {
      var node = Array.prototype.find.call(pr.childNodes, function (n) { return n.nodeType === 3 && /\d/.test(n.nodeValue); });
      if (!node) return;
      var m = node.nodeValue.match(/^(\D*)(\d+)(.*)$/);
      if (!m) return;
      var obj = { v: 0 }, end = +m[2];
      node.nodeValue = m[1] + "0" + m[3];
      gsap.to(obj, {
        v: end, duration: 1.6, ease: "power3.out",
        onUpdate: function () { node.nodeValue = m[1] + Math.round(obj.v) + m[3]; },
        scrollTrigger: { trigger: pr, start: "top 88%", once: true }
      });
    });
    var feat = $(".plan--featured", plans);
    if (feat) gsap.fromTo(feat, { "--glow": 0 }, { "--glow": 1, duration: 1.2, ease: "power2.out", scrollTrigger: { trigger: feat, start: "top 70%", once: true } });
  }
  var extras = $(".extras");
  if (extras) {
    gsap.from($$("dl > div", extras), {
      x: 60, autoAlpha: 0, stagger: .1, duration: 1, ease: EASE,
      scrollTrigger: { trigger: extras, start: "top 85%", once: true }
    });
  }
  $$(".launch, .plans-note").forEach(function (el) {
    gsap.fromTo(el, { clipPath: "inset(0 100% 0 0)" }, {
      clipPath: "inset(0 0% 0 0)", ease: "power2.inOut",
      scrollTrigger: { trigger: el, start: "top 95%", end: "top 70%", scrub: 1 }
    });
  });

  /* ======================================================================
     9. PREGUNTAS: entrada en cascada y apertura animada
     ====================================================================== */
  var faq = $(".faq");
  if (faq) {
    gsap.from($$("details", faq), {
      y: 40, autoAlpha: 0, stagger: .08, duration: 1, ease: EASE,
      scrollTrigger: { trigger: faq, start: "top 85%", once: true }
    });
    $$("details", faq).forEach(function (d) {
      var p = $("p", d);
      $("summary", d).addEventListener("click", function () {
        if (d.open) return;                          // al cerrar, comportamiento nativo
        requestAnimationFrame(function () {
          gsap.fromTo(p, { y: -12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .6, ease: EASE, onComplete: function () { ScrollTrigger.refresh(); } });
        });
      });
    });
  }

  /* ======================================================================
     10. CONTACTO: tarjetas, QR y formulario entran desde lados opuestos
     ====================================================================== */
  var contact = $(".contact");
  if (contact) {
    var ctl = gsap.timeline({ scrollTrigger: { trigger: contact, start: "top 75%", once: true } });
    ctl.from($$(".contact__card", contact), { x: -70, autoAlpha: 0, stagger: .12, duration: 1.2, ease: EASE, clearProps: "transform",
          onComplete: function () { $$(".contact__card", contact).forEach(function (c) { c.classList.add("is-ready"); }); } })
       .from(".contact__qr .qr", { scale: .5, rotate: -12, autoAlpha: 0, duration: 1.2, ease: "back.out(1.6)" }, "-=.9")
       .from(".contact__qr p", { y: 20, autoAlpha: 0, duration: .9, ease: EASE }, "-=.9");
    var form = $(".form", contact);
    if (form) {
      gsap.timeline({ scrollTrigger: { trigger: form, start: "top 92%", end: "top 45%", scrub: 1 } })
        .fromTo(form, { y: 120, rotateX: 14, transformOrigin: "50% 100%", clipPath: "inset(12% 6% 0% 6% round 40px)" },
                      { y: 0, rotateX: 0, clipPath: "inset(0% 0% 0% 0% round 24px)", ease: "power2.out" })
        .fromTo($$(".field, .check, .form h3, .form .btn", form), { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: .05, ease: "power2.out" }, "<.2");
    }
  }

  /* ---------- Recalcular cuando cargan fuentes, iframe y vídeo ---------- */
  var refresh = function () { ScrollTrigger.refresh(); };
  window.addEventListener("load", refresh);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);

  // Si el usuario activa «reducir movimiento» con la página abierta, se recarga en versión estática
  if (reduce.addEventListener) reduce.addEventListener("change", function (e) { if (e.matches) location.reload(); });
})();
