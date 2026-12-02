/* Jano · interacción de la landing (sin dependencias) */
(function () {
  "use strict";
  document.documentElement.classList.remove("no-js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Menú móvil ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("nav");
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      nav.classList.toggle("is-open", open);
    };
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setOpen(false); toggle.focus(); }
    });
  }

  /* ---------- Tarjeta que gira (papel ↔ móvil) ---------- */
  var flip = document.getElementById("flip");
  var flipBtn = document.getElementById("flip-btn");
  if (flip && flipBtn) {
    var label = flipBtn.querySelector("[data-label]");
    var setFlipped = function (on) {
      flip.classList.toggle("is-flipped", on);
      flipBtn.setAttribute("aria-pressed", String(on));
      if (label) label.textContent = on ? "Ver la cara de papel" : "Ver la cara digital";
      flip.querySelector(".face--paper").setAttribute("aria-hidden", String(on));
      flip.querySelector(".face--digital").setAttribute("aria-hidden", String(!on));
    };
    flipBtn.addEventListener("click", function () { setFlipped(!flip.classList.contains("is-flipped")); });
    // Único momento protagonista: un giro automático al cargar, solo si no se pide movimiento reducido
    if (!reduceMotion) {
      setTimeout(function () { setFlipped(true); }, 1400);
      setTimeout(function () { setFlipped(false); }, 4200);
    }
  }

  /* ---------- Vídeo: bucle silencioso; el único control es el sonido ---------- */
  var video = document.querySelector(".video video");
  if (video) {
    var box = video.closest(".video");
    var source = video.querySelector("source");
    var markMissing = function () { box.classList.add("is-missing"); };
    if (source) source.addEventListener("error", markMissing);
    var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var userPaused = still;
    video.muted = true;
    if (still) { video.removeAttribute("autoplay"); video.pause(); }

    var soundBtn = box.querySelector(".video__sound");
    var soundLabel = box.querySelector(".video__label");
    if (soundBtn) {
      soundBtn.addEventListener("click", function () {
        var on = video.muted;
        video.muted = !on;
        if (on) { video.volume = 1; userPaused = false; var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); }
        soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
        soundBtn.setAttribute("aria-label", on ? "Silenciar" : "Activar sonido");
        soundLabel.textContent = on ? "Silenciar" : "Activar sonido";
        box.classList.toggle("has-sound", on);
      });
    }

    // Ahorra batería y datos: solo se reproduce cuando está a la vista
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { if (!userPaused) { var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); } }
          else video.pause();
        });
      }, { threshold: 0.25 }).observe(video);
    }
  }

  /* ---------- Formulario (Formspree o similar, sin servidor propio) ---------- */
  var form = document.getElementById("contact-form");
  if (form) {
    var status = form.querySelector(".form__status");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var endpoint = form.getAttribute("action") || "";
      var data = new FormData(form);

      // Mientras el endpoint esté pendiente, se abre el correo con el mensaje ya escrito
      if (endpoint.indexOf("PENDIENTE") !== -1 || !/^https:\/\//.test(endpoint)) {
        var body = "Nombre: " + data.get("nombre") +
          "\nEmail: " + data.get("email") +
          "\nTeléfono: " + (data.get("telefono") || "-") +
          "\nTipo: " + data.get("tipo") +
          "\nPersonas: " + (data.get("personas") || "-") +
          "\n\n" + data.get("mensaje");
        window.location.href = "mailto:curroromerodiaz@gmail.com?subject=" +
          encodeURIComponent("Presupuesto tarjetas Jano") + "&body=" + encodeURIComponent(body);
        status.className = "form__status is-warn";
        status.textContent = "Se ha abierto tu correo con el mensaje preparado. Envíalo desde allí.";
        return;
      }

      var btn = form.querySelector("button[type=submit]");
      btn.disabled = true;
      status.className = "form__status";
      status.textContent = "Enviando…";
      fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
        .then(function (r) {
          if (!r.ok) throw new Error(String(r.status));
          form.reset();
          status.className = "form__status is-ok";
          status.textContent = "Mensaje enviado. Te responderé lo antes posible.";
        })
        .catch(function () {
          status.className = "form__status is-warn";
          status.textContent = "No se ha podido enviar. Escríbeme por WhatsApp al 600 22 15 22 o a curroromerodiaz@gmail.com.";
        })
        .finally(function () { btn.disabled = false; });
    });
  }

  /* ---------- Año del pie ---------- */
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();

/* Extra: plan elegido → mensaje del formulario; altura de la mitad "papel" en móvil */
(function () {
  "use strict";
  document.querySelectorAll("[data-plan]").forEach(function (a) {
    a.addEventListener("click", function () {
      var msg = document.getElementById("f-msg");
      if (msg && !msg.value) msg.value = "Me interesa el plan " + a.getAttribute("data-plan") + ". ";
    });
  });
  var hero = document.querySelector(".hero");
  var stage = document.querySelector(".hero__stage");
  function sizeHalves() {
    if (!hero || !stage) return;
    if (window.innerWidth <= 900) {
      var y = stage.getBoundingClientRect().top - hero.getBoundingClientRect().top - 40;
      hero.style.setProperty("--paper-h", y + "px");
    } else {
      hero.style.removeProperty("--paper-h");
    }
  }
  sizeHalves();
  window.addEventListener("resize", sizeHalves);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeHalves);

  /* ---------- Móvil: barra de acciones y carrusel de planes ---------- */
  var mbar = document.querySelector(".mbar");
  var mqM = window.matchMedia("(max-width: 760px)");
  if (mbar) {
    mbar.hidden = false;
    var heroEl = document.querySelector(".story") || document.querySelector(".hero");
    var contactEl = document.getElementById("contacto");
    var updBar = function () {
      if (!mqM.matches) { mbar.classList.remove("is-on"); document.body.classList.remove("has-mbar"); return; }
      document.body.classList.add("has-mbar");
      var past = heroEl ? heroEl.getBoundingClientRect().top + heroEl.offsetHeight * .35 < 0 || window.scrollY > window.innerHeight * 1.2 : window.scrollY > 400;
      var inContact = contactEl ? contactEl.getBoundingClientRect().top < window.innerHeight * .75 : false;
      var on = past && !inContact;
      mbar.classList.toggle("is-on", on);
      mbar.setAttribute("aria-hidden", on ? "false" : "true");
      mbar.querySelectorAll("a").forEach(function (a) { a.tabIndex = on ? 0 : -1; });
    };
    var barTick = false;
    window.addEventListener("scroll", function () { if (!barTick) { barTick = true; requestAnimationFrame(function () { barTick = false; updBar(); }); } }, { passive: true });
    window.addEventListener("resize", updBar, { passive: true });
    updBar();
  }
  var plansEl = document.querySelector(".plans");
  if (plansEl) {
    var cards = plansEl.querySelectorAll(".plan");
    var dots = document.createElement("div"); dots.className = "plans-dots"; dots.setAttribute("aria-hidden", "true");
    cards.forEach(function () { dots.appendChild(document.createElement("span")); });
    plansEl.after(dots);
    var setDot = function () {
      var mid = plansEl.scrollLeft + plansEl.clientWidth / 2, best = 0, bd = Infinity;
      cards.forEach(function (c, i) { var d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
      dots.querySelectorAll("span").forEach(function (d, i) { d.classList.toggle("is-on", i === best); });
    };
    plansEl.addEventListener("scroll", function () { requestAnimationFrame(setDot); }, { passive: true });
    // empieza centrado en el plan destacado
    var centerFeatured = function () {
      if (!mqM.matches) return;
      var f = plansEl.querySelector(".plan--featured");
      if (f) plansEl.scrollLeft = f.offsetLeft - (plansEl.clientWidth - f.offsetWidth) / 2;
      setDot();
    };
    if (document.readyState === "complete") centerFeatured(); else window.addEventListener("load", centerFeatured);
    setDot();
  }
})();
