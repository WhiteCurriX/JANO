/* Genera las texturas de la pantalla del móvil 3D a partir de las páginas REALES del ejemplo.
   Uso (con la web servida en http://localhost:8766):
     node tools/escenas.js && python3 tools/escenas_webp.py
   Si cambian los datos de ejemplo/ (PERFIL, contacto.vcf), vuelve a ejecutarlo. */
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8766';
const OUT = __dirname + '/../assets/escenas/';
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
  // 1) Tarjeta digital: página completa a 300 px de ancho (mismo ancho que el visor del móvil)
  const W = 300, DPR = 2.5;
  const p = await b.newPage({ viewport: { width: W, height: 657 }, deviceScaleFactor: DPR });
  await p.goto(BASE + '/ejemplo/index.html', { waitUntil: 'load' });
  await p.waitForTimeout(1200);
  await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
  const info = await p.evaluate(() => {
    const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top + scrollY, w: b.width, h: b.height }; };
    return {
      width: innerWidth, height: document.documentElement.scrollHeight,
      save: r('#save'), qr: r('#qr'), seg: r('.seg'), name: r('#nm'),
      acts: [...document.querySelectorAll('.act')].map(e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top + scrollY, w: b.width, h: b.height }; })
    };
  });
  await p.screenshot({ path: OUT + 'tarjeta-pagina.png', fullPage: true });
  // 2) Arte final: anverso y reverso sin marcas ni guías
  const q = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
  await q.goto(BASE + '/ejemplo/tarjeta-imprenta.html', { waitUntil: 'load' });
  await q.waitForTimeout(600);
  await q.evaluate(() => { document.querySelectorAll('.toolbar input[type=checkbox]').forEach(c => { if (c.checked) c.click(); }); document.body.className = ''; });
  await q.addStyleTag({ content: '.marks,.guides{display:none!important}' });
  const cards = await q.$$('.sheet .trim');
  const tgt = cards.length ? cards : await q.$$('.sheet .card');
  await tgt[0].screenshot({ path: OUT + 'imprenta-anverso.png' });
  await tgt[1].screenshot({ path: OUT + 'imprenta-reverso.png' });
  fs.writeFileSync(OUT + 'escenas.json', JSON.stringify({ tarjeta: info, dpr: DPR }, null, 1));
  await b.close();
  console.log('ok', info);
})();
