/* Pantalla del móvil: compone en un canvas las vistas REALES del producto
   (capturas de ejemplo/, arte final, ficha PDF) y los datos del contacto leídos de ejemplo/contacto.vcf.
   Solo se redibuja cuando cambia el estado. */
import { SCREEN } from "./model.js";

var NAVY = "#0F172A", GOLD = "#D97706", GOLD_L = "#F0B35A", IVORY = "#FBFAF7";
var FONT = "'Plus Jakarta Sans', system-ui, sans-serif";

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function sstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function loadImg(src) {
  return new Promise(function (res) { var i = new Image(); i.decoding = "async"; i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; });
}

/* ---------- vCard 3.0 → objeto (fuente única: ejemplo/contacto.vcf) ---------- */
export function parseVCard(text) {
  var out = {}, lines = text.replace(/\r\n[ \t]/g, "").split(/\r?\n/);
  lines.forEach(function (l) {
    var i = l.indexOf(":"); if (i < 0) return;
    var key = l.slice(0, i).split(";")[0].toUpperCase(), val = l.slice(i + 1).replace(/\\,/g, ",").replace(/\\;/g, ";");
    if (key === "ADR") { var a = val.split(";"); out.adr = [a[2], a[3], a[5], a[6]].filter(Boolean).join(", "); }
    else if (key === "N") { var n = val.split(";"); out.apellidos = n[0]; out.nombre = n[1]; }
    else out[key.toLowerCase()] = val;
  });
  return out;
}
function prettyTel(t) { return (t || "").replace(/^\+34(\d{3})(\d{2})(\d{2})(\d{2})$/, "+34 $1 $2 $3 $4"); }

export function createScreen(opts) {
  var CW = opts.width, CH = Math.round(CW * SCREEN.H / SCREEN.W);
  var canvas = document.createElement("canvas"); canvas.width = CW; canvas.height = CH;
  var ctx = canvas.getContext("2d");
  var A = {};          // imágenes
  var V = {};          // datos de la vCard
  var info = null;     // posiciones de elementos en la captura de la tarjeta
  var layer = document.createElement("canvas"); layer.width = CW; layer.height = CH;
  var lctx = layer.getContext("2d");

  function load(base) {
    return Promise.all([
      loadImg(base + "assets/escenas/tarjeta-pagina.webp"),
      loadImg(base + "assets/escenas/imprenta-anverso.webp"),
      loadImg(base + "assets/escenas/imprenta-reverso.webp"),
      loadImg(base + "assets/escenas/ficha-datos.webp"),
      fetch(base + "assets/escenas/escenas.json").then(function (r) { return r.json(); }),
      fetch(base + "ejemplo/contacto.vcf").then(function (r) { return r.text(); })
    ]).then(function (r) {
      A.page = r[0]; A.front = r[1]; A.back = r[2]; A.ficha = r[3]; info = r[4].tarjeta; V = parseVCard(r[5]);
      if (!A.page) throw new Error("sin captura de la tarjeta");
    });
  }

  /* ---------- barra de estado ---------- */
  function statusBar(c, light) {
    c.save();
    var col = light ? "#0F172A" : "#F8FAFC";
    c.fillStyle = col; c.strokeStyle = col; c.font = "700 " + Math.round(CW * .04) + "px " + FONT; c.textBaseline = "middle";
    var y = CW * .072;
    c.fillText("9:41", CW * .09, y);
    c.globalAlpha = .9; c.lineWidth = CW * .003;
    rr(c, CW * .83, y - CW * .016, CW * .062, CW * .032, CW * .009); c.stroke();
    rr(c, CW * .835, y - CW * .011, CW * .044, CW * .022, CW * .005); c.fill();
    for (var b = 0; b < 4; b++) c.fillRect(CW * (.73 + b * .016), y + CW * .012 - (b + 1) * CW * .006, CW * .01, (b + 1) * CW * .006);
    c.restore();
  }

  /* ---------- escenas ---------- */
  var S = {};
  var k = function () { return CW / info.width; };              // px de la captura → px del canvas

  // Tarjeta digital real. p.s = desplazamiento (0 arriba, 1 abajo); p.hl = resaltado
  S.page = function (c, p) {
    var sc = CW / A.page.width, ih = A.page.height * sc, off = clamp(p.s || 0, 0, 1) * Math.max(0, ih - CH);
    c.drawImage(A.page, 0, -off, CW, ih);
    var kk = k();
    function box(r, a, pad) {
      if (!r || a <= 0) return;
      c.save(); c.globalAlpha = a;
      c.shadowColor = "rgba(240,179,90,.9)"; c.shadowBlur = CW * .05;
      c.strokeStyle = GOLD_L; c.lineWidth = CW * .008;
      rr(c, r.x * kk - pad, r.y * kk - off - pad, r.w * kk + pad * 2, r.h * kk + pad * 2, CW * .05); c.stroke();
      c.restore();
    }
    if (p.save) box(info.save, p.save, CW * .012);
    if (p.acts) for (var i = 0; i < 4; i++) box(info.acts[i], sstep(i * .22, i * .22 + .2, p.acts) * (1 - sstep(i * .22 + .3, i * .22 + .45, p.acts) * .55), CW * .008);
    if (p.beam !== undefined && p.beam > 0 && p.beam < 1.02) {      // haz de escaneo sobre el QR
      var q = info.qr, qx = q.x * kk, qy = q.y * kk - off, qw = q.w * kk, qh = q.h * kk;
      var by = qy + qh * clamp(p.beam, 0, 1);
      var g = c.createLinearGradient(0, by - qh * .18, 0, by);
      g.addColorStop(0, "rgba(217,119,6,0)"); g.addColorStop(1, "rgba(240,179,90,.55)");
      c.fillStyle = g; c.fillRect(qx, Math.max(qy, by - qh * .18), qw, Math.min(qh * .18, by - qy));
      c.fillStyle = GOLD_L; c.fillRect(qx - CW * .02, by - CW * .003, qw + CW * .04, CW * .006);
    }
    if (p.ok) {                                                        // confirmación sutil tras leer el QR
      var q2 = info.qr, cx = (q2.x + q2.w / 2) * kk, cy = (q2.y + q2.h / 2) * kk - off, r = CW * .09 * (0.8 + .2 * p.ok);
      c.save(); c.globalAlpha = p.ok;
      c.fillStyle = "rgba(15,23,42,.88)"; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
      c.strokeStyle = GOLD_L; c.lineWidth = CW * .012; c.lineCap = "round"; c.lineJoin = "round";
      c.beginPath(); c.moveTo(cx - r * .38, cy); c.lineTo(cx - r * .08, cy + r * .3); c.lineTo(cx + r * .42, cy - r * .3); c.stroke();
      c.restore();
    }
    statusBar(c, false);
  };

  // Cámara apuntando al reverso impreso (su QR lleva la vCard): visor, haz y aviso de contacto detectado
  S.scan = function (c, p) {
    var g = c.createRadialGradient(CW / 2, CH * .45, 0, CW / 2, CH * .45, CH * .8);
    g.addColorStop(0, "#3a3226"); g.addColorStop(1, "#0b0a08");
    c.fillStyle = g; c.fillRect(0, 0, CW, CH);
    var z = 1 + (p.zoom || 0) * 1.25;                         // acercamiento al QR
    var cw = CW * .92 * z, ch = cw * A.back.height / A.back.width;
    var qrCx = .797, qrCy = .52;                               // centro del QR en el reverso (fracción)
    var cx = CW / 2 - (qrCx - .5) * cw * (p.zoom || 0), cy = CH * .47 - (qrCy - .5) * ch * (p.zoom || 0);
    c.save(); c.translate(cx, cy); c.rotate(-.05 * (1 - (p.zoom || 0)));
    c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = CW * .06; c.shadowOffsetY = CW * .03;
    c.drawImage(A.back, -cw / 2, -ch / 2, cw, ch);
    c.restore();
    // Visor
    var vs = CW * .5, vx = (CW - vs) / 2, vy = CH * .47 - vs / 2, L = vs * .18;
    c.strokeStyle = p.found > .5 ? GOLD_L : "rgba(255,255,255,.9)"; c.lineWidth = CW * .011; c.lineCap = "round";
    [[vx, vy, 1, 1], [vx + vs, vy, -1, 1], [vx, vy + vs, 1, -1], [vx + vs, vy + vs, -1, -1]].forEach(function (q) {
      c.beginPath(); c.moveTo(q[0] + L * q[2], q[1]); c.lineTo(q[0], q[1]); c.lineTo(q[0], q[1] + L * q[3]); c.stroke();
    });
    if (p.beam > 0 && p.beam < 1) {
      var by = vy + vs * p.beam;
      c.fillStyle = "rgba(240,179,90,.9)"; c.fillRect(vx + CW * .02, by, vs - CW * .04, CW * .005);
    }
    // Aviso de la cámara (contenido real del QR: la vCard)
    if (p.found > 0) {
      var a = sstep(0, 1, p.found), bw = CW * .84, bh = CW * .2, bx = (CW - bw) / 2, by2 = CH * .1 + (1 - a) * -CW * .1;
      c.save(); c.globalAlpha = a;
      rr(c, bx, by2, bw, bh, CW * .05); c.fillStyle = "rgba(248,250,252,.94)"; c.fill();
      c.fillStyle = NAVY; c.beginPath(); c.arc(bx + bh / 2, by2 + bh / 2, bh * .3, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#fff"; c.font = "800 " + Math.round(bh * .22) + "px " + FONT; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(((V.nombre || "")[0] || "") + ((V.apellidos || "")[0] || ""), bx + bh / 2, by2 + bh / 2 + 1);
      c.textAlign = "left"; c.fillStyle = "#64748B"; c.font = "600 " + Math.round(bh * .16) + "px " + FONT;
      c.fillText("Contacto en el QR", bx + bh * 1.02, by2 + bh * .34);
      c.fillStyle = NAVY; c.font = "800 " + Math.round(bh * .21) + "px " + FONT;
      c.fillText(V.fn || "", bx + bh * 1.02, by2 + bh * .64);
      c.restore();
    }
    statusBar(c, false);
  };

  // Ficha de contacto tal como llega en el .vcf, con la descarga del archivo
  S.vcf = function (c, p) {
    c.fillStyle = "#F4F2EC"; c.fillRect(0, 0, CW, CH);
    var hg = c.createLinearGradient(0, 0, 0, CH * .42);
    hg.addColorStop(0, "#1C2645"); hg.addColorStop(1, NAVY);
    c.fillStyle = hg; c.fillRect(0, 0, CW, CH * .42);
    var r = CW * .14, cy = CH * .17;
    c.fillStyle = GOLD; c.beginPath(); c.arc(CW / 2, cy, r, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#fff"; c.font = "800 " + Math.round(r * .8) + "px " + FONT; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(((V.nombre || "")[0] || "") + ((V.apellidos || "")[0] || ""), CW / 2, cy + 2);
    c.font = "800 " + Math.round(CW * .068) + "px " + FONT; c.fillText(V.fn || "", CW / 2, CH * .28);
    c.fillStyle = GOLD_L; c.font = "700 " + Math.round(CW * .036) + "px " + FONT;
    c.fillText([V.title, V.org].filter(Boolean).join(" · ").toUpperCase(), CW / 2, CH * .325);
    c.textAlign = "left";
    var rows = [["móvil", prettyTel(V.tel)], ["email", V.email], ["web", (V.url || "").replace(/^https?:\/\//, "")], ["dirección", V.adr]].filter(function (x) { return x[1]; });
    var y = CH * .46, x = CW * .08, w = CW * .84, rh = CH * .085;
    rr(c, x, y, w, rh * rows.length, CW * .04); c.fillStyle = "#fff"; c.fill();
    rows.forEach(function (row, i) {
      var a = sstep(i * .12, i * .12 + .4, p.rows === undefined ? 1 : p.rows);
      c.save(); c.globalAlpha = a;
      c.fillStyle = "#64748B"; c.font = "600 " + Math.round(CW * .032) + "px " + FONT; c.textBaseline = "alphabetic";
      c.fillText(row[0], x + CW * .05, y + rh * i + rh * .4);
      c.fillStyle = "#1D4ED8"; if (row[0] === "dirección") c.fillStyle = NAVY;
      c.font = "600 " + Math.round(CW * .042) + "px " + FONT;
      c.fillText(row[1], x + CW * .05, y + rh * i + rh * .78);
      c.restore();
      if (i < rows.length - 1) { c.fillStyle = "#E7E3DA"; c.fillRect(x + CW * .05, y + rh * (i + 1), w - CW * .05, 2); }
    });
    // Archivo .vcf (el mismo que se descarga en la web)
    var d = p.dl || 0;
    if (d > 0) {
      var by = CH * .83, bh = CH * .095, a2 = sstep(0, .15, d);
      c.save(); c.globalAlpha = a2;
      rr(c, x, by, w, bh, CW * .04); c.fillStyle = NAVY; c.fill();
      c.fillStyle = GOLD; rr(c, x + CW * .04, by + bh * .2, bh * .48, bh * .6, CW * .012); c.fill();
      c.fillStyle = "#fff"; c.font = "800 " + Math.round(bh * .16) + "px " + FONT; c.fillText("VCF", x + CW * .045, by + bh * .58);
      c.font = "700 " + Math.round(CW * .036) + "px " + FONT; c.fillStyle = "#F8FAFC";
      c.fillText(opts.vcfName || "contacto.vcf", x + CW * .17, by + bh * .42);
      c.fillStyle = "#94A3B8"; c.font = "600 " + Math.round(CW * .028) + "px " + FONT;
      c.fillText(d >= .99 ? "vCard 3.0 · descargado" : "vCard 3.0 · descargando…", x + CW * .17, by + bh * .7);
      rr(c, x + CW * .17, by + bh * .82, w - CW * .23, CW * .01, CW * .005); c.fillStyle = "rgba(255,255,255,.15)"; c.fill();
      rr(c, x + CW * .17, by + bh * .82, (w - CW * .23) * sstep(.1, .95, d), CW * .01, CW * .005); c.fillStyle = GOLD_L; c.fill();
      c.restore();
    }
    statusBar(c, false);
  };

  // Arte final de imprenta: se dibuja girado porque el móvil se pone en horizontal
  S.print = function (c, p) {
    var g = c.createLinearGradient(0, 0, CW, CH);
    g.addColorStop(0, "#1A2342"); g.addColorStop(1, "#0A0F1E");
    c.fillStyle = g; c.fillRect(0, 0, CW, CH);
    c.save(); c.translate(CW / 2, CH / 2); c.rotate(-Math.PI / 2);        // en horizontal: ancho = CH
    var LW = CH, LH = CW;
    var f = p.flip || 0, sx = Math.cos(f * Math.PI), img = f < .5 ? A.front : A.back;
    var cw = LW * .74, chh = cw * img.height / img.width;
    c.save(); c.translate(0, -LH * .04); c.scale(Math.max(Math.abs(sx), .02), 1);
    c.shadowColor = "rgba(0,0,0,.55)"; c.shadowBlur = LW * .03; c.shadowOffsetY = LW * .015;
    c.drawImage(img, -cw / 2, -chh / 2, cw, chh);
    c.restore();
    // El QR del reverso enlaza el papel con lo digital
    if (p.link > 0 && f > .5) {
      var qx = -cw / 2 + cw * .797, qy = -LH * .04 - chh / 2 + chh * .52;
      c.save(); c.globalAlpha = p.link;
      c.strokeStyle = GOLD_L; c.lineWidth = LW * .006; c.shadowColor = GOLD_L; c.shadowBlur = LW * .02;
      rr(c, qx - chh * .27, qy - chh * .27, chh * .54, chh * .54, LW * .015); c.stroke();
      c.restore();
    }
    c.fillStyle = "rgba(248,250,252,.72)"; c.font = "600 " + Math.round(LH * .045) + "px " + FONT; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(f < .5 ? "Anverso · 85 × 55 mm + 3 mm de sangrado" : "Reverso · QR vectorial con tu contacto", 0, LH * .41);
    c.restore();
  };

  // Ficha de datos para empresas (PDF real), con desplazamiento
  S.ficha = function (c, p) {
    c.fillStyle = "#E9E6DF"; c.fillRect(0, 0, CW, CH);
    var top = CH * .085, sc = (CW * .92) / A.ficha.width, ih = A.ficha.height * sc;
    var off = (p.s || 0) * Math.max(0, ih - (CH - top - CW * .04));
    c.save(); c.beginPath(); c.rect(0, top, CW, CH - top); c.clip();
    c.shadowColor = "rgba(0,0,0,.18)"; c.shadowBlur = CW * .03;
    c.drawImage(A.ficha, CW * .04, top + CW * .04 - off, CW * .92, ih);
    c.restore();
    c.fillStyle = "#F8F7F3"; c.fillRect(0, 0, CW, top);
    c.fillStyle = NAVY; c.font = "700 " + Math.round(CW * .033) + "px " + FONT; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("Jano-datos-tarjetas-empresa.pdf", CW / 2, top * .74); c.textAlign = "left";
    statusBar(c, true);
  };

  // Diseño: la plantilla toma la marca (colores y tipografía reales de Jano)
  S.design = function (c, p) {
    S.page(c, { s: 0 });
    var a = p.a || 0, ph = CH * .34, py = CH - ph * sstep(0, 1, a);
    c.save();
    rr(c, 0, py, CW, ph + CW * .1, CW * .06); c.fillStyle = "rgba(248,247,243,.97)"; c.fill();
    c.fillStyle = "#CBD5E1"; rr(c, CW / 2 - CW * .07, py + CW * .03, CW * .14, CW * .012, CW * .006); c.fill();
    c.fillStyle = NAVY; c.font = "800 " + Math.round(CW * .048) + "px " + FONT; c.textBaseline = "alphabetic";
    c.fillText("Tu marca", CW * .08, py + CH * .07);
    [["#0F172A", "Azul marino"], ["#D97706", "Dorado"], ["#FBFAF7", "Marfil"]].forEach(function (sw, i) {
      var x = CW * .08 + i * CW * .29, y = py + CH * .1, s2 = sstep(.2 + i * .15, .5 + i * .15, a);
      c.save(); c.globalAlpha = s2;
      rr(c, x, y, CW * .24, CH * .07, CW * .03); c.fillStyle = sw[0]; c.fill();
      c.strokeStyle = "#E2E8F0"; c.lineWidth = 2; c.stroke();
      c.fillStyle = "#334155"; c.font = "700 " + Math.round(CW * .03) + "px " + FONT;
      c.fillText(sw[1], x, y + CH * .1); c.fillStyle = "#94A3B8"; c.fillText(sw[0], x, y + CH * .125);
      c.restore();
    });
    c.fillStyle = "#334155"; c.font = "600 " + Math.round(CW * .032) + "px " + FONT;
    c.fillText("Tipografía: Plus Jakarta Sans", CW * .08, py + CH * .3);
    c.restore();
  };

  // Pruebas: las dos piezas para revisar antes de dar el visto bueno
  S.review = function (c, p) {
    c.fillStyle = "#F4F2EC"; c.fillRect(0, 0, CW, CH);
    c.fillStyle = NAVY; c.font = "800 " + Math.round(CW * .056) + "px " + FONT; c.textBaseline = "alphabetic";
    c.fillText("Pruebas para revisar", CW * .08, CH * .12);
    var items = [["Tarjeta digital", A.page, 0], ["PDF de imprenta", A.back, 1]];
    items.forEach(function (it, i) {
      var y = CH * (.17 + i * .4), h = CH * .34, x = CW * .08, w = CW * .84;
      rr(c, x, y, w, h, CW * .04); c.fillStyle = "#fff"; c.fill();
      c.save(); rr(c, x + CW * .04, y + CW * .04, w - CW * .08, h * .66, CW * .025); c.clip();
      var img = it[1], iw = w - CW * .08, ihh = iw * img.height / img.width;
      c.drawImage(img, x + CW * .04, y + CW * .04 - (it[2] ? 0 : ihh * .02), iw, ihh);
      c.restore();
      c.fillStyle = NAVY; c.font = "700 " + Math.round(CW * .04) + "px " + FONT;
      c.fillText(it[0], x + CW * .05, y + h * .86);
      var ok = sstep(.3 + i * .3, .55 + i * .3, p.a || 0);
      c.save(); c.globalAlpha = ok;
      rr(c, x + w - CW * .33, y + h * .78, CW * .28, h * .13, h * .065); c.fillStyle = "#E8F5EC"; c.fill();
      c.fillStyle = "#166534"; c.font = "700 " + Math.round(CW * .03) + "px " + FONT; c.textAlign = "center";
      c.fillText("Visto bueno ✓", x + w - CW * .19, y + h * .865); c.textAlign = "left";
      c.restore();
    });
    statusBar(c, true);
  };

  // Entrega: las tres piezas que recibe cada persona
  S.deliver = function (c, p) {
    var g = c.createLinearGradient(0, 0, 0, CH);
    g.addColorStop(0, "#1C2645"); g.addColorStop(1, NAVY);
    c.fillStyle = g; c.fillRect(0, 0, CW, CH);
    c.fillStyle = "#F8FAFC"; c.font = "800 " + Math.round(CW * .06) + "px " + FONT; c.textBaseline = "alphabetic";
    c.fillText("Tu entrega", CW * .08, CH * .15);
    c.fillStyle = "#94A3B8"; c.font = "600 " + Math.round(CW * .034) + "px " + FONT;
    c.fillText("Por cada persona del equipo", CW * .08, CH * .19);
    var web = (V.url || "").replace(/^https?:\/\//, "");
    var items = [["VCF", "Contacto descargable", "vCard 3.0 · " + (opts.vcfName || "contacto.vcf")],
                 ["WEB", "Tarjeta digital publicada", web ? web + "/ejemplo" : "con QR y botón de guardar"],
                 ["PDF", "Arte final para imprenta", "85 × 55 mm + 3 mm de sangrado"]];
    items.forEach(function (it, i) {
      var a = sstep(i * .25, i * .25 + .35, p.a || 0), y = CH * (.25 + i * .19) + (1 - a) * CW * .06;
      c.save(); c.globalAlpha = a;
      rr(c, CW * .08, y, CW * .84, CH * .155, CW * .045); c.fillStyle = "rgba(255,255,255,.07)"; c.fill();
      c.strokeStyle = "rgba(255,255,255,.12)"; c.lineWidth = 2; c.stroke();
      rr(c, CW * .13, y + CH * .035, CW * .15, CH * .085, CW * .025); c.fillStyle = GOLD; c.fill();
      c.fillStyle = "#fff"; c.font = "800 " + Math.round(CW * .036) + "px " + FONT; c.textAlign = "center";
      c.fillText(it[0], CW * .205, y + CH * .09); c.textAlign = "left";
      c.fillStyle = "#F8FAFC"; c.font = "700 " + Math.round(CW * .04) + "px " + FONT;
      c.fillText(it[1], CW * .33, y + CH * .07);
      c.fillStyle = "#94A3B8"; c.font = "600 " + Math.round(CW * .028) + "px " + FONT;
      c.fillText(it[2], CW * .33, y + CH * .105);
      c.fillStyle = GOLD_L; c.font = "800 " + Math.round(CW * .05) + "px " + FONT;
      c.fillText("✓", CW * .84, y + CH * .09);
      c.restore();
    });
  };

  /* ---------- composición: escena A → escena B con fundido y desplazamiento ---------- */
  var last = "";
  function draw(state) {
    // state: { a: {id, p}, b: {id, p} | null, t: 0..1 }
    var sig = JSON.stringify(state, function (k2, v) { return typeof v === "number" ? Math.round(v * 400) / 400 : v; });
    if (sig === last) return false;
    last = sig;
    ctx.globalAlpha = 1; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, CW, CH);
    var t = state.b ? state.t : 0;
    if (t < 1) {
      ctx.save(); ctx.globalAlpha = 1 - t * t;
      ctx.translate(0, -t * CH * .08);
      S[state.a.id](ctx, state.a.p || {});
      ctx.restore();
    }
    if (state.b && t > 0) {
      lctx.clearRect(0, 0, CW, CH);
      S[state.b.id](lctx, state.b.p || {});
      ctx.save(); ctx.globalAlpha = sstep(0, 1, t);
      ctx.drawImage(layer, 0, (1 - t) * CH * .12);
      ctx.restore();
    }
    return true;
  }

  return { canvas: canvas, load: load, draw: draw, vcard: function () { return V; } };
}
