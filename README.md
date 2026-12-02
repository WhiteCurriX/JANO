# Jano · Identidad en dos caras

Landing page estática de **Jano**, estudio de tarjetas de visita híbridas: tarjeta en papel lista para imprenta y tarjeta digital con QR.
Está hecha con HTML, CSS y JavaScript, sin frameworks ni servidor, y lista para **GitHub Pages**.

## Estructura

```
jano/
├── index.html                 Landing (9 secciones)
├── 404.html                   Página de error
├── .nojekyll                  Hace que GitHub Pages sirva los archivos tal cual
├── css/styles.css             Estilos (tokens, componentes y secciones)
├── js/main.js                 Menú móvil, formulario y vídeo
├── js/story.js                Escena de scroll «de papel a móvil», polvo dorado y microinteracciones
├── assets/
│   ├── jano-wordmark.svg      Logotipo
│   ├── jano-logo-eslogan.svg  Logotipo con eslogan
│   ├── jano-icono.svg         Icono de los dos rostros (favicon)
│   ├── jano-logo-claro.png    Logotipo sobre fondo claro
│   ├── jano-logo-oscuro.png   Logotipo sobre fondo oscuro
│   ├── jano-icono-claro.png   Icono (apple-touch-icon)
│   ├── Jano-WhatsApp.jpg      Imagen para compartir (Open Graph)
│   └── jano-presentacion.mp4  ← SUBIR (vídeo de Veo, ~10 s)
├── ejemplo/
│   ├── index.html             Tarjeta digital de muestra (Curro Romero Díaz, Fundador)
│   ├── tarjeta-imprenta.html  Arte final de muestra
│   └── contacto.vcf           vCard de muestra
├── docs/
│   └── Jano-datos-tarjetas-empresa.pdf   Ficha de datos para empresas
└── legal/
    ├── aviso-legal.html
    ├── privacidad.html
    └── cookies.html
```

## Huecos pendientes

Busca `PENDIENTE` en todos los archivos (en VS Code: Ctrl+Shift+F). En la web se ven resaltados en naranja para que no se publiquen sin darte cuenta.

| Hueco | Dónde | Qué hacer |
|---|---|---|
| `[PENDIENTE_FORMSPREE_ENDPOINT]` | `index.html`, formulario | Ver «Activar el formulario» más abajo |
| `[PENDIENTE: NIF]` y dirección | `legal/aviso-legal.html` y `legal/privacidad.html` | Poner NIF y domicilio cuando te des de alta; los textos ya están redactados |
| `[PENDIENTE_DOMINIO_PROPIO]` | `index.html`, `<head>` | Cambiar las URL de `canonical` y `og:` si hay dominio |
| `jano-presentacion.mp4` | `assets/` | Subir el vídeo; mientras falte se muestra un aviso con el logo |

## Publicar gratis en GitHub Pages (cuenta `WhiteCurriX`)

Las URL de la web (QR de la tarjeta de ejemplo, Open Graph y canonical) están preparadas para que el repositorio se llame **`JANO`**. Así la web queda en:

**https://whitecurrix.github.io/JANO/**

Si eliges otro nombre, busca `whitecurrix.github.io/JANO` y cámbialo en `index.html` y `404.html`.

### Activar GitHub Pages (una sola vez)

El código ya está en el repositorio **WhiteCurriX/JANO**.

1. Entra en https://github.com/WhiteCurriX/JANO → **Settings → Pages**.
2. Source: **Deploy from a branch** · Branch: **main** · carpeta **/(root)** → **Save**.
3. Espera 1–2 minutos y abre **https://whitecurrix.github.io/JANO/**. La ruta distingue mayúsculas: `JANO` va en mayúsculas.
4. El repositorio debe ser **público** para usar GitHub Pages gratis.

### Subir cambios a mano (si hiciera falta)

```bash
git clone https://github.com/WhiteCurriX/JANO.git
cd JANO
# copia o edita los archivos
git add .
git commit -m "Describe el cambio"
git push
```

### Actualizar la web

Edita los archivos en GitHub (icono del lápiz) o súbelos de nuevo y haz commit. Pages se actualiza solo en uno o dos minutos.

## Precios publicados

Sin IVA: Profesional 49 € · Equipos 99 € de plantilla + 12 €/persona (1–10), 9 € (11–50), 6 € (51+) · Organizaciones desde 300 €.
No incluyen impresión: se entrega el PDF para la imprenta del cliente.
Extras: cambio de datos 5 €/persona · mantenimiento 20 €/año por empresa + 1 €/persona/año · logo desde 90 €.
Oferta de lanzamiento: 30 % para los 3 primeros clientes que permitan mostrar su tarjeta como ejemplo.
Se editan en `index.html`, sección «Planes y precios».

## Activar el formulario (gratis, sin servidor)

1. Crea una cuenta en https://formspree.io con `curroromerodiaz@gmail.com`.
2. **New form** → copia la URL que te da (algo como `https://formspree.io/f/abcdwxyz`).
3. En `index.html`, sustituye `[PENDIENTE_FORMSPREE_ENDPOINT]` por esa URL en `action="…"`.
4. Mientras no lo hagas, el botón «Enviar solicitud» abre el correo del visitante con el mensaje ya escrito, así que no se pierde ningún contacto.

## Subir el vídeo

Copia el vídeo de Gemini (está en tu carpeta de Descargas) a `assets/` con el nombre exacto `jano-presentacion.mp4`. GitHub admite archivos de hasta 100 MB; un vídeo de 10 s ocupa unos pocos MB.

## Dominio propio (más adelante)

1. Compra el dominio (por ejemplo, en un registrador español).
2. En **Settings → Pages → Custom domain**, escribe el dominio y guarda. GitHub crea un archivo `CNAME`.
3. En tu registrador, crea los registros DNS que indica GitHub: 4 registros `A` hacia las IP de GitHub Pages o un `CNAME` hacia `whitecurrix.github.io`.
4. Activa **Enforce HTTPS**.
5. Cambia las URL de `canonical`, `og:url`, `og:image` y el QR de la tarjeta de ejemplo al nuevo dominio, y borra `/JANO` de las rutas de `404.html`.

## Animaciones

- **Escena principal (`js/story.js`):** la portada queda fija mientras haces scroll y cuenta la historia de la marca en cuatro capítulos:
  1. La tarjeta de papel flota.
  2. Gira en 3D y enseña su cara digital.
  3. Se parte en dos por la costura dorada mientras el papel se repliega y aparece el móvil.
  4. Se encienden los pasos Escanea → Guarda → Contacta, con polvo dorado que sale del QR.
- **Tecnología:** motor propio sin librerías. El 3D está hecho con CSS (tarjeta con canto de cartulina), las partículas con canvas 2D y el progreso se calcula a partir del scroll. No usa GSAP, Three.js ni Lenis: así la web pesa poco, no depende de servicios externos y funciona igual en GitHub Pages.
- **Rendimiento:** solo se anima `transform` y `opacity`. El bucle se detiene si la escena no está en pantalla o la pestaña está oculta, y en móviles o equipos modestos hay menos partículas.
- **Accesibilidad:** con «reducir movimiento» activado en el sistema, la portada queda estática con un botón para girar la tarjeta. Todo el contenido de la historia está también en texto en la sección «Cómo funciona».
- **Microinteracciones:**
  - Los titulares se revelan con una máscara.
  - La línea dorada del proceso avanza con el scroll.
  - Las tarjetas de «Qué incluye» se inclinan en 3D con el ratón.
  - Los botones principales son magnéticos, solo en ordenador.

## Diseño

- **Colores:** marino `#0F172A`, dorado `#D97706` (solo como acento), marfil `#FBFAF7`, papel `#F2EEE6` y texto secundario `#5B6474`.
- **Tipografía:** Plus Jakarta Sans (Google Fonts, pesos 400–800).
- **Idea central:** la portada se divide en dos caras, papel y móvil, unidas por una línea dorada. La tarjeta gira una vez al cargar para mostrar las dos caras y luego se puede girar con un botón.
- **Accesibilidad:** navegación por teclado, foco visible, enlace «Saltar al contenido», contraste AA y respeto a `prefers-reduced-motion`.
- **Rendimiento:** sin librerías externas. Las animaciones solo usan `transform` y `opacity`.

## Móvil 3D del recorrido

- `js/phone3d.js` se genera desde `src/phone3d/` (modelo, pantalla, guion del scroll y bucle) con `tools/build-phone3d.sh` (esbuild + three.js, licencia MIT).
- El móvil está hecho con geometría de Three.js (sin modelos externos ni marcas). Un único renderer WebGL acompaña el scroll desde el inicio hasta «Pruébala tú mismo», donde cede el sitio a la demo real (`ejemplo/index.html` en un iframe).
- La pantalla usa las vistas reales del ejemplo: `assets/escenas/*.webp` se generan con `tools/escenas.js` + `tools/escenas_webp.py` a partir de `ejemplo/` y de la ficha PDF. Los datos del contacto se leen en vivo de `ejemplo/contacto.vcf`. **Si cambian los datos del ejemplo, regenera las escenas.**
- El guion (qué se ve en cada bloque) está en `src/phone3d/journey.js`.
- Sin WebGL o con «reducir movimiento» no se carga nada y se queda el móvil de CSS.
