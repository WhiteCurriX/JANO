/* Guion del recorrido: qué muestra el móvil y cómo se coloca en cada momento del scroll.
   Cada clave se ancla a un elemento REAL de la página: cuando su centro pasa por el centro
   de la pantalla, el móvil está exactamente en ese estado. Entre claves se interpola (reversible). */

var PI = Math.PI;

// Poses: ry/rx/rz en radianes · s escala · ox/oy desplazamiento en alturas de móvil · z profundidad
export var SCRIPT = [
  // ── Cómo funciona: del papel al móvil ──────────────────────────────────────────
  { sec: "como", in: "#como-funciona", at: .1, screen: { id: "scan", p: { zoom: 0, beam: 0, found: 0 } }, pose: { ry: .32, rx: .06, rz: -.04, s: .96 } },
  { sec: "como", in: "#como-funciona", at: .34, screen: { id: "scan", p: { zoom: 1, beam: 1, found: 1 } }, pose: { ry: .08, rx: -.04, s: 1.1, z: .35 } },
  { sec: "como", in: "#como-funciona", at: .52, screen: { id: "vcf", p: { rows: 1, dl: 0 } }, pose: { ry: -.2, rx: .04, s: 1 } },
  { sec: "como", in: "#como-funciona", at: .7, screen: { id: "page", p: { s: 0, acts: 1 } }, pose: { ry: .16, rx: .02, s: 1 } },
  { sec: "como", in: "#como-funciona", at: .9, screen: { id: "page", p: { s: 0, acts: 1 } }, pose: { ry: -.06, rx: .05, s: .98 } },
  // ── Qué recibes: vCard → tarjeta digital → tarjeta física ──────────────────────
  { sel: "#que-incluye .piece:nth-child(1)", sec: "incluye", screen: { id: "vcf", p: { rows: 1, dl: 1 } }, pose: { ry: -.24, rx: .06, s: 1 }, spin: .5 },
  { sel: "#que-incluye .piece:nth-child(2)", sec: "incluye", screen: { id: "page", p: { s: .4, save: 1 } }, pose: { ry: .2, rx: -.02, s: 1.04, z: .2 } },
  { sel: "#que-incluye .piece:nth-child(3)", sec: "incluye", screen: { id: "print", p: { flip: 0, link: 0 } }, pose: { ry: -.12, rx: .1, rz: -PI / 2, s: .64 } },
  { sel: "#que-incluye .piece:nth-child(3) li:last-child", sec: "incluye", screen: { id: "print", p: { flip: 1, link: 1 } }, pose: { ry: .14, rx: .06, rz: -PI / 2, s: .66 } },
  // ── Para quién: la ficha de datos que envían las empresas ───────────────────────
  { sel: "#para-quien .aud--main", sec: "quien", screen: { id: "ficha", p: { s: 0 } }, pose: { ry: .28, rx: .1, rz: .03, s: .96 }, spin: -.6 },
  { sel: "#para-quien .aud:last-child", sec: "quien", screen: { id: "ficha", p: { s: 1 } }, pose: { ry: .12, rx: .04, s: .98 } },
  // ── Cómo trabajamos: un estado por paso (la sección va fijada en escritorio) ────
  { step: 0, sec: "proceso", screen: { id: "ficha", p: { s: .3 } }, pose: { ry: -.18, rx: .05, s: .96 } },
  { step: 1, sec: "proceso", screen: { id: "design", p: { a: 1 } }, pose: { ry: .16, rx: .02, s: 1 } },
  { step: 2, sec: "proceso", screen: { id: "review", p: { a: 1 } }, pose: { ry: -.12, rx: .04, s: 1 } },
  { step: 3, sec: "proceso", screen: { id: "deliver", p: { a: 1 } }, pose: { ry: .1, rx: .02, s: 1.02, z: .2 } },
  // ── Pruébala tú mismo: llega de frente y cede el sitio a la demo real ──────────
  { sel: ".demo__phone", sec: "ejemplo", demo: true, screen: { id: "page", p: { s: 0 } }, pose: { ry: 0, rx: 0, s: 1 } }
];

/* Calcula la posición de scroll de cada clave (y = scroll en el que su elemento queda centrado). */
export function measureKeys(vh) {
  var sy = window.scrollY, keys = [];
  var proc = document.querySelector("#proceso"), pinST = null;
  if (window.ScrollTrigger && proc) {
    window.ScrollTrigger.getAll().forEach(function (st) { if (st.pin === proc) pinST = st; });
  }
  var steps = proc ? proc.querySelectorAll(".steps li") : [];
  SCRIPT.forEach(function (k) {
    var y = null;
    if (k.step !== undefined) {
      if (pinST && pinST.end > pinST.start) {
        y = pinST.start + (pinST.end - pinST.start) * ((k.step + .55) / 4);
      } else if (steps[k.step]) {
        var r = steps[k.step].getBoundingClientRect(); y = r.top + sy + r.height / 2 - vh / 2;
      }
    } else if (k.in) {                 // fracción del bloque: 0 = su borde superior en el centro de la pantalla
      var sec = document.querySelector(k.in);
      if (sec) { var sr = sec.getBoundingClientRect(); y = sr.top + sy - vh / 2 + sr.height * k.at; }
    } else {
      var el = document.querySelector(k.sel);
      if (el) { var b = el.getBoundingClientRect(); y = b.top + sy + b.height / 2 - vh / 2; }
    }
    if (y !== null) keys.push({ y: y, k: k });
  });
  keys.sort(function (a, b) { return a.y - b.y; });
  // claves demasiado juntas → separación mínima para que cada escena tenga su lectura
  for (var i = 1; i < keys.length; i++) if (keys[i].y - keys[i - 1].y < 40) keys[i].y = keys[i - 1].y + 40;
  return keys;
}
