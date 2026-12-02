/* Modelo del smartphone: geometría y materiales PBR hechos con Three.js (sin archivos externos).
   Proporciones de un móvil actual de 6,1": 71,5 × 147 × 8 mm aprox. */
import {
  Group, Mesh, Shape, ExtrudeGeometry, ShapeGeometry, PlaneGeometry, CylinderGeometry, CircleGeometry,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export var DIM = { W: 1, H: 2.06, D: .085, R: .15 };
var W = DIM.W, H = DIM.H, D = DIM.D, R = DIM.R;
export var SCREEN = { W: W - .11, H: H - .11 };

export function roundedRect(w, h, r) {
  var s = new Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function planarUV(geo, w, h) {
  var p = geo.attributes.position, uv = geo.attributes.uv;
  for (var i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
  uv.needsUpdate = true;
  return geo;
}

export function buildPhone(opts) {
  var lite = opts && opts.lite;
  var seg = lite ? 12 : 24;
  var body = new Group();

  var metal = new MeshPhysicalMaterial({ color: "#2A3554", metalness: 1, roughness: .26, clearcoat: .6, clearcoatRoughness: .2, envMapIntensity: 1.25 });
  var backGlass = new MeshPhysicalMaterial({ color: "#182240", metalness: .15, roughness: .42, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: .9 });

  // Chasis: perfil redondeado extruido con bisel → caras = cristal trasero, cantos = aluminio
  var bevel = .028;
  var shellGeo = new ExtrudeGeometry(roundedRect(W - bevel * 2, H - bevel * 2, R - bevel), {
    depth: D - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: lite ? 4 : 8, curveSegments: seg
  });
  shellGeo.translate(0, 0, -(D - bevel * 2) / 2);
  body.add(new Mesh(shellGeo, [backGlass, metal]));

  var zFront = D / 2 + .0015;
  var front = new Mesh(new ShapeGeometry(roundedRect(W - .03, H - .03, R - .015), seg),
    new MeshPhysicalMaterial({ color: "#04060B", roughness: .08, metalness: 0, clearcoat: 1, clearcoatRoughness: .03 }));
  front.position.z = zFront; body.add(front);

  // Pantalla: emisiva, sin reflejos que impidan leerla
  var screenGeo = planarUV(new ShapeGeometry(roundedRect(SCREEN.W, SCREEN.H, R - .06), seg), SCREEN.W, SCREEN.H);
  var screenMat = new MeshBasicMaterial({ color: "#ffffff" });
  var screen = new Mesh(screenGeo, screenMat);
  screen.position.z = zFront + .001; body.add(screen);
  // capa superior para los fundidos entre escenas (la mezcla la hace la GPU)
  var screenMatB = new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false });
  var screenB = new Mesh(screenGeo, screenMatB);
  screenB.position.z = zFront + .0018; screenB.visible = false; screenB.renderOrder = 2; body.add(screenB);

  var island = new Mesh(new ShapeGeometry(roundedRect(.25, .068, .034), 16), new MeshBasicMaterial({ color: "#020306" }));
  island.position.set(0, SCREEN.H / 2 - .065, zFront + .003); body.add(island);

  function sideButton(x, y, h) {
    var m = new Mesh(new RoundedBoxGeometry(.018, h, .03, 3, .008), metal);
    m.position.set(x, y, 0); body.add(m);
  }
  sideButton(-W / 2 - .004, .52, .13); sideButton(-W / 2 - .004, .33, .2); sideButton(-W / 2 - .004, .1, .2);
  sideButton(W / 2 + .004, .38, .3);

  // Módulo de cámaras
  var zBack = -D / 2 - .0015;
  var bump = new Mesh(new RoundedBoxGeometry(.44, .44, .03, 4, .1),
    new MeshPhysicalMaterial({ color: "#1E2947", metalness: .3, roughness: .2, clearcoat: 1, clearcoatRoughness: .05 }));
  bump.position.set(W / 2 - .3, H / 2 - .3, zBack - .01); body.add(bump);
  var lensRing = new MeshStandardMaterial({ color: "#3A466A", metalness: 1, roughness: .2 });
  var lensGlass = new MeshPhysicalMaterial({ color: "#05070C", metalness: .2, roughness: .02, clearcoat: 1, clearcoatRoughness: 0, iridescence: .8, iridescenceIOR: 1.6 });
  [[-.1, .1], [.1, .1], [-.1, -.1]].forEach(function (o) {
    var ring = new Mesh(new CylinderGeometry(.075, .078, .03, lite ? 24 : 40), lensRing);
    ring.rotation.x = Math.PI / 2; ring.position.set(bump.position.x + o[0], bump.position.y + o[1], zBack - .035); body.add(ring);
    var glass = new Mesh(new CircleGeometry(.056, lite ? 24 : 40), lensGlass);
    glass.rotation.y = Math.PI; glass.position.set(ring.position.x, ring.position.y, zBack - .051); body.add(glass);
  });
  var flash = new Mesh(new CircleGeometry(.022, 24), new MeshStandardMaterial({ color: "#FFF4DA", emissive: "#5a4a2a", roughness: .3 }));
  flash.rotation.y = Math.PI; flash.position.set(bump.position.x + .1, bump.position.y - .1, zBack - .026); body.add(flash);

  var backLogo = new Mesh(new PlaneGeometry(.36, .36), new MeshPhysicalMaterial({ transparent: true, metalness: .9, roughness: .3, color: "#ffffff", alphaTest: .05 }));
  backLogo.rotation.y = Math.PI; backLogo.position.set(0, -.05, zBack - .0005); backLogo.visible = false; body.add(backLogo);

  return { body: body, screenMat: screenMat, screenMatB: screenMatB, screenB: screenB, backLogo: backLogo };
}
