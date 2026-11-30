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

  /* ---------- Vídeo: si el archivo aún no está subido, mostrar aviso ---------- */
  var video = document.querySelector(".video video");
  if (video) {
    var markMissing = function () { video.closest(".video").classList.add("is-missing"); };
    var source = video.querySelector("source");
    if (source) source.addEventListener("error", markMissing);
    video.addEventListener("error", markMissing);
    if (video.networkState === 3) markMissing(); // NETWORK_NO_SOURCE: el archivo no existe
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
})();
