// Equip demo — świat 3D: mapa budynku, Studio C, przejścia
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ROOMS, CORRIDORS, ROUTE } from './data.js';

export const COL = {
  bg: 0xeef0ed, line: 0xc6cbc7, ink: 0x1d2324,
  olive: 0xc3cc96, oliveD: 0x7a8743, orange: 0xf5bb8d, orangeD: 0xcc7a3f,
  violet: 0xb9a8e6, grey: 0xd9dcd9, greyD: 0x8f9693,
};
export const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const clamp01 = (t) => Math.max(0, Math.min(1, t));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export function tween(ms, fn) {
  return new Promise((res) => {
    const t0 = performance.now();
    const step = (now) => { const t = clamp01((now - t0) / ms); fn(t); if (t < 1) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step);
  });
}

// ---------------------------------------------------------------- materiały
const std = (o) => new THREE.MeshStandardMaterial(o);
const MAT = {
  body: std({ color: 0x2b2e30, roughness: .55, metalness: .25 }),
  deep: std({ color: 0x18191b, roughness: .6, metalness: .2 }),
  panel: std({ color: 0x3a3e41, roughness: .42, metalness: .4 }),
  alu: std({ color: 0xc9ccce, roughness: .28, metalness: .9 }),
  silver: std({ color: 0xdcdedd, roughness: .35, metalness: .6 }),
  white: std({ color: 0xf6f6f4, roughness: .45 }),
  wall: std({ color: 0xf2f3f1, roughness: .92 }),
  wallG: std({ color: 0xe3e5e3, roughness: .95 }),
  carpet: std({ color: 0xd2d5d5, roughness: 1 }),
  knob: std({ color: 0x1c1e1f, roughness: .4, metalness: .45 }),
  cap: std({ color: 0xeeeeea, roughness: .4 }),
  keyW: std({ color: 0xf8f8f5, roughness: .32 }),
  keyB: std({ color: 0x141516, roughness: .35 }),
  rubber: std({ color: 0x141516, roughness: .9 }),
  pad: std({ color: 0x55595b, roughness: .8 }),
  cone: std({ color: 0x1b1c1d, roughness: .78 }),
  steel: std({ color: 0x2c2f31, roughness: .38, metalness: .8 }),
  wood: std({ color: 0x8b6b4b, roughness: .7 }),
  red: std({ color: 0xa63b3d, roughness: .45, metalness: .35 }),
  lilac: std({ color: 0xc8bce6, roughness: .35, metalness: .35 }),
  frame: std({ color: 0x6d7173, roughness: .6 }),
  lilacWall: std({ color: 0xebe6f4, roughness: .9 }),
};
const glow = (c) => new THREE.MeshBasicMaterial({ color: c });
const GLOW = { amber: glow(0xffc65c), olive: glow(0xc9d67e), orange: glow(0xff9c55), violet: glow(0xb9a4ff), white: glow(0xffffff), red: glow(0xff5b4a), sky: glow(0xf6f9ff) };

// ---------------------------------------------------------------- pomocnicze
function B(w, h, d, m, x = 0, y = 0, z = 0, r = 0) {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o;
}
function Cy(rt, rb, h, m, x = 0, y = 0, z = 0, seg = 20) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); o.castShadow = true; return o;
}
// walec skierowany do przodu (+z), np. pokrętło na froncie
function frontCy(r, h, m, x, y, z, seg = 20) { const o = Cy(r, r, h, m, x, y, z + h / 2, seg); o.rotation.x = Math.PI / 2; return o; }
function rod(a, b, r, m) {
  const dir = new THREE.Vector3().subVectors(b, a); const len = dir.length();
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), m);
  o.position.copy(a).addScaledVector(dir, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  o.castShadow = true; return o;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function knobs(p, n, x0, x1, y, z, r = .011, h = .014, m = MAT.knob) {
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? x0 : x0 + (x1 - x0) * i / (n - 1);
    const k = Cy(r, r * 1.12, h, m, x, y + h / 2, z, 16); k.castShadow = false; p.add(k);
    const d = B(r * .22, .002, r * .8, MAT.cap, x, y + h + .001, z - r * .45); d.castShadow = false; p.add(d);
  }
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function plane(w, h, map, x, y, z, basic = true) {
  const m = basic ? new THREE.MeshBasicMaterial({ map, transparent: true }) : std({ map, roughness: .9 });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); return o;
}
function textTex(text, { w = 256, h = 48, color = '#e8e8e4', bg = null, font = '500 28px "DM Mono", monospace', align = 'center' } = {}) {
  return canvasTex(w, h, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.fillStyle = color; g.font = font; g.textAlign = align; g.textBaseline = 'middle';
    g.fillText(text, align === 'center' ? w / 2 : 8, h / 2 + 1);
  });
}
// deterministyczny pseudolosowy
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function drawDaw(g, w, h) {
  g.fillStyle = '#1b1f22'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2b3034'; g.fillRect(0, 0, w, h * .09);
  for (let i = 0; i < 7; i++) { g.fillStyle = i === 2 ? '#c9d67e' : '#4a5055'; g.fillRect(w * .02 + i * w * .045, h * .025, w * .03, h * .04); }
  g.fillStyle = '#23272b'; g.fillRect(0, h * .09, w * .15, h);
  const cols = ['#c3cc96', '#f5bb8d', '#b9a8e6', '#9fb3b8', '#e3d39a'];
  const rows = 9, rh = (h * .91) / rows;
  for (let r = 0; r < rows; r++) {
    const y = h * .09 + r * rh, c = cols[r % cols.length];
    g.fillStyle = r % 2 ? '#1f2327' : '#22262a'; g.fillRect(w * .15, y, w * .85, rh);
    g.fillStyle = c; g.fillRect(w * .012, y + rh * .3, w * .018, rh * .4);
    g.fillStyle = '#5a6066'; g.fillRect(w * .04, y + rh * .42, w * .09, rh * .16);
    let x = w * .16 + rnd() * w * .06;
    while (x < w * .97) {
      const len = Math.min(w * (.06 + rnd() * .2), w * .98 - x);
      g.fillStyle = c; g.globalAlpha = .9; g.fillRect(x, y + rh * .12, len, rh * .76);
      g.globalAlpha = .45; g.fillStyle = '#1b1f22';
      for (let i = x + 2; i < x + len - 2; i += 3) { const a = (rnd() * .8 + .1) * rh * .3; g.fillRect(i, y + rh * .5 - a, 1.6, a * 2); }
      g.globalAlpha = 1; x += len + w * (.01 + rnd() * .05);
    }
  }
  g.fillStyle = '#ffffff'; g.fillRect(w * .58, h * .09, 2, h);
}
function drawWave(g, w, h) {
  g.fillStyle = '#101214'; g.fillRect(0, 0, w, h);
  [['#c3cc96', .08], ['#f5bb8d', .42]].forEach(([c, y0]) => {
    g.fillStyle = '#1c2024'; g.fillRect(0, h * y0, w, h * .3);
    g.fillStyle = c; for (let x = 0; x < w; x += 2) { const a = (Math.sin(x * .07) * .4 + .5 + rnd() * .3) * h * .12; g.fillRect(x, h * (y0 + .15) - a, 1.4, a * 2); }
    g.fillStyle = '#fff'; g.fillRect(w * .5, h * y0, 1.5, h * .3);
  });
  g.fillStyle = '#e8e8e4'; g.font = '500 26px "DM Mono", monospace'; g.fillText('124.00', w * .05, h * .88); g.fillText('126.50', w * .68, h * .88);
}
function drawLattice(tint) {
  return (g, w, h) => {
    const gr = g.createRadialGradient(w * .5, h * .6, 10, w * .5, h * .5, w * .85);
    gr.addColorStop(0, tint); gr.addColorStop(1, '#f4f4f1'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(28,33,34,.55)'; g.lineWidth = 3; g.lineJoin = 'round';
    const s = 46;
    for (let y = -s, row = 0; y < h + s; y += s * .5, row++) {
      for (let x = -s; x < w + s; x += s) {
        const ox = (row % 2) * s * .5;
        g.beginPath(); g.moveTo(x + ox, y); g.quadraticCurveTo(x + ox + s * .35, y + s * .1, x + ox + s * .5, y + s * .5);
        g.quadraticCurveTo(x + ox + s * .15, y + s * .4, x + ox, y); g.stroke();
      }
    }
  };
}

// klawiatura: n białych klawiszy, przód klawiszy w +z
function keybed(nWhite, width, depth) {
  const g = new THREE.Group(); const kw = width / nWhite; const m = new THREE.Matrix4();
  const W = new THREE.InstancedMesh(new THREE.BoxGeometry(kw * .93, .022, depth), MAT.keyW, nWhite);
  for (let i = 0; i < nWhite; i++) { m.makeTranslation(-width / 2 + kw * (i + .5), .011, 0); W.setMatrixAt(i, m); }
  const pat = [1, 1, 0, 1, 1, 1, 0]; const bl = []; for (let i = 0; i < nWhite - 1; i++) if (pat[i % 7]) bl.push(i);
  const K = new THREE.InstancedMesh(new THREE.BoxGeometry(kw * .56, .026, depth * .6), MAT.keyB, bl.length);
  bl.forEach((i, j) => { m.makeTranslation(-width / 2 + kw * (i + 1), .026, -depth * .2); K.setMatrixAt(j, m); });
  W.castShadow = K.castShadow = true; W.receiveShadow = true; g.add(W, K); return g;
}
function wheels(p, x, y, z) { [-.018, .018].forEach((dx) => { const w = Cy(.022, .022, .014, MAT.rubber, x + dx, y, z, 18); w.rotation.z = Math.PI / 2; p.add(w); }); }

// ---------------------------------------------------------------- urządzenia (origin: środek podstawy, front w +z)
function mkIMac() {
  const g = new THREE.Group();
  g.add(B(.15, .008, .145, MAT.lilac, 0, .004, -.01, .003));
  const arm = B(.13, .22, .008, MAT.lilac, 0, .11, -.06); arm.rotation.x = -.2; g.add(arm);
  g.add(B(.547, .372, .0115, MAT.lilac, 0, .325, -.03, .004));
  g.add(plane(.545, .3, null, 0, .36, -.023)); g.children.at(-1).material = new THREE.MeshBasicMaterial({ color: 0xf6f6f4 });
  g.add(plane(.512, .288, canvasTex(1024, 576, drawDaw), 0, .362, -.0225));
  return g;
}
function mkEve() {
  const g = new THREE.Group(); const D = .3;
  g.add(B(.235, .4, D, MAT.body, 0, .2, 0, .014));
  const f = D / 2 + .001;
  const ring = (r0, r1, m, y) => { const o = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40), m); o.position.set(0, y, f); g.add(o); };
  const disc = (r, m, y, z = f) => { const o = new THREE.Mesh(new THREE.CircleGeometry(r, 40), m); o.position.set(0, y, z); g.add(o); };
  ring(.068, .09, MAT.rubber, .125); disc(.068, MAT.cone, .125); ring(.09, .096, MAT.panel, .125);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.024, 20, 10), MAT.cone); cap.scale.z = .45; cap.position.set(0, .125, f); g.add(cap);
  ring(.032, .044, MAT.rubber, .262); disc(.032, MAT.cone, .262); ring(.044, .048, MAT.panel, .262);
  g.add(B(.074, .074, .008, MAT.alu, 0, .348, f));
  for (let i = 0; i < 7; i++) g.add(B(.004, .056, .004, MAT.deep, -.024 + i * .008, .348, f + .005));
  g.add(frontCy(.014, .012, MAT.knob, .08, .035, f - .001));
  const led = new THREE.Mesh(new THREE.RingGeometry(.016, .019, 24), GLOW.violet); led.position.set(.08, .035, f + .001); g.add(led);
  g.add(plane(.07, .014, textTex('EVE', { w: 128, h: 28, font: '600 22px "Host Grotesk", sans-serif' }), -.06, .032, f + .001));
  return g;
}
function rackFace(w = .483, h = .044) { return B(w, h, .006, MAT.panel, 0, h / 2, .003); }
function mkApollo() {
  const g = new THREE.Group();
  g.add(B(.43, .043, .27, MAT.body, 0, .022, -.135)); g.add(rackFace());
  const face = .007;
  g.add(frontCy(.017, .012, MAT.silver, .17, .022, face)); // monitor
  g.add(frontCy(.011, .01, MAT.knob, -.17, .022, face));
  for (let c = 0; c < 4; c++) for (let i = 0; i < 6; i++) {
    const m = i > 4 ? GLOW.orange : (i > 2 ? GLOW.amber : GLOW.olive);
    const l = B(.006, .003, .002, i < 4 - (c % 2) ? m : MAT.deep, .02 + c * .012, .009 + i * .0045, face + .001); l.castShadow = false; g.add(l);
  }
  for (let i = 0; i < 4; i++) g.add(B(.012, .007, .004, MAT.silver, -.12 + i * .022, .028, face + .001));
  g.add(plane(.1, .012, textTex('APOLLO QUAD', { w: 256, h: 30, font: '500 22px "DM Mono", monospace' }), -.05, .012, face + .001));
  return g;
}
function mkFocusrite() {
  const g = new THREE.Group();
  g.add(B(.43, .043, .25, MAT.body, 0, .022, -.125)); g.add(B(.483, .044, .006, MAT.red, 0, .022, .003));
  for (let i = 0; i < 8; i++) {
    g.add(frontCy(.007, .008, MAT.knob, -.19 + i * .026, .027, .007));
    const led = B(.004, .004, .002, i % 3 ? GLOW.olive : MAT.deep, -.19 + i * .026, .011, .007); led.castShadow = false; g.add(led);
  }
  g.add(frontCy(.014, .01, MAT.silver, .15, .022, .007));
  g.add(plane(.09, .012, textTex('SCARLETT 18i20', { w: 256, h: 30, font: '500 20px "DM Mono", monospace' }), .06, .03, .008));
  return g;
}
function mkNeutrik() {
  const g = new THREE.Group();
  g.add(B(.43, .043, .1, MAT.body, 0, .022, -.05)); g.add(B(.483, .044, .006, MAT.deep, 0, .022, .003));
  const geo = new THREE.CylinderGeometry(.0045, .0045, .006, 12); geo.rotateX(Math.PI / 2);
  const J = new THREE.InstancedMesh(geo, MAT.silver, 48); const m = new THREE.Matrix4();
  for (let r = 0; r < 2; r++) for (let i = 0; i < 24; i++) { m.makeTranslation(-.2 + i * .0174, .013 + r * .018, .008); J.setMatrixAt(r * 24 + i, m); }
  g.add(J); g.add(B(.42, .005, .002, MAT.cap, 0, .022, .0065));
  return g;
}
function mkSatellite() {
  const g = new THREE.Group();
  g.add(B(.19, .045, .24, MAT.deep, 0, .0225, 0, .006));
  g.add(B(.19, .012, .004, MAT.silver, 0, .03, .121));
  const l = B(.006, .006, .002, GLOW.violet, .07, .015, .121); l.castShadow = false; g.add(l);
  g.add(plane(.1, .012, textTex('UAD-2 SATELLITE', { w: 256, h: 30, font: '500 20px "DM Mono", monospace' }), -.03, .015, .1215));
  return g;
}
function mkMidisport() {
  const g = new THREE.Group();
  g.add(B(.19, .035, .11, MAT.body, 0, .0175, 0, .005));
  for (let i = 0; i < 8; i++) { const l = B(.005, .004, .002, i % 2 ? GLOW.olive : GLOW.amber, -.07 + i * .02, .018, .056); l.castShadow = false; g.add(l); }
  g.add(plane(.09, .011, textTex('MIDISPORT 4x4', { w: 256, h: 30, font: '500 20px "DM Mono", monospace' }), 0, .029, .0555));
  return g;
}
function mkBlueMarvin() {
  const g = new THREE.Group();
  g.add(B(.16, .16, .16, MAT.white, 0, .08, 0, .01));
  g.add(B(.13, .13, .004, MAT.deep, 0, .08, .08));
  const hs = [.03, .05, .075, .1, .085];
  hs.forEach((h, i) => { const b = B(.016, h, .004, GLOW.amber, -.044 + i * .022, .025 + h / 2, .083); b.castShadow = false; g.add(b); });
  return g;
}
function mkKeyLab() {
  const g = new THREE.Group();
  g.add(B(.76, .05, .3, MAT.white, 0, .025, 0, .008));
  [-.39, .39].forEach((x) => g.add(B(.024, .07, .3, MAT.wood, x, .035, 0, .006)));
  const kb = keybed(29, .66, .15); kb.position.set(.04, .046, .07); g.add(kb);
  wheels(g, -.335, .056, .07);
  const P = new THREE.InstancedMesh(new THREE.BoxGeometry(.03, .008, .03), MAT.pad, 16); const m = new THREE.Matrix4();
  for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { m.makeTranslation(-.33 + i * .036, .054, -.105 + r * .036); P.setMatrixAt(r * 8 + i, m); }
  g.add(P);
  knobs(g, 10, -.02, .34, .05, -.11, .009, .012);
  for (let i = 0; i < 9; i++) { const x = .0 + i * .04; g.add(B(.004, .002, .04, MAT.deep, x, .051, -.06)); g.add(B(.014, .012, .008, MAT.knob, x, .056, -.06 + (i % 3 - 1) * .012)); }
  const lcd = plane(.08, .022, textTex('KeyLab 49', { w: 256, h: 70, bg: '#1c2125', color: '#c9d67e', font: '500 34px "DM Mono", monospace' }), -.07, .0505, -.09); lcd.rotation.x = -Math.PI / 2; g.add(lcd);
  return g;
}
function mkMatrixBrute() {
  const g = new THREE.Group();
  g.add(B(.95, .085, .5, MAT.deep, 0, .0425, 0, .01));
  [-.485, .485].forEach((x) => g.add(B(.024, .1, .5, MAT.wood, x, .05, 0, .006)));
  g.add(B(.93, .004, .3, MAT.panel, 0, .087, -.09));
  const kb = keybed(29, .78, .17); kb.position.set(.06, .07, .155); g.add(kb);
  wheels(g, -.4, .08, .155);
  for (let r = 0; r < 4; r++) knobs(g, 13, -.44, .0, .089, -.22 + r * .05, .012, .014, r % 2 ? MAT.silver : MAT.knob);
  const geo = new THREE.BoxGeometry(.016, .006, .016);
  const M = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }), 64); const m = new THREE.Matrix4(); const c = new THREE.Color();
  for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) {
    m.makeTranslation(.06 + i * .0235, .092, -.2 + r * .04); M.setMatrixAt(r * 16 + i, m);
    const lit = (i * 7 + r * 3) % 5 === 0 || (r === 1 && i % 4 === 0);
    M.setColorAt(r * 16 + i, c.set(lit ? 0xff9c55 : 0x3c4043));
  }
  g.add(M); g.userData.matrix = M;
  const lg = plane(.16, .02, textTex('MatrixBrute', { w: 320, h: 40, color: '#e8e8e4', font: '600 30px "Host Grotesk", sans-serif' }), .32, .0895, .0); lg.rotation.x = -Math.PI / 2; g.add(lg);
  return g;
}
function mkKorg() {
  const g = new THREE.Group();
  g.add(B(.5, .075, .3, MAT.deep, 0, .0375, 0, .008));
  g.add(B(.48, .004, .13, MAT.alu, 0, .077, -.075));
  const kb = keybed(22, .44, .14); kb.position.set(.02, .06, .075); g.add(kb);
  knobs(g, 8, -.22, .2, .079, -.11, .009, .012); knobs(g, 8, -.22, .2, .079, -.055, .009, .012);
  const osc = plane(.05, .025, canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#0c0f0f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9d67e'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x < w; x++) c.lineTo(x, h / 2 + Math.sin(x * .2) * h * .3); c.stroke(); }), -.02, .0795, -.08); osc.rotation.x = -Math.PI / 2; g.add(osc);
  return g;
}
function mkXDJ() {
  const g = new THREE.Group();
  g.add(B(.73, .07, .43, MAT.deep, 0, .035, 0, .01));
  g.add(B(.71, .004, .41, MAT.body, 0, .072, 0));
  const jogs = [];
  [-.235, .235].forEach((x, k) => {
    const j = new THREE.Group(); j.position.set(x, .074, .03);
    j.add(Cy(.09, .09, .012, MAT.silver, 0, .006, 0, 48));
    j.add(Cy(.078, .078, .014, MAT.deep, 0, .007, 0, 48));
    j.add(B(.004, .002, .05, GLOW.white, 0, .015, -.045));
    const ring = new THREE.Mesh(new THREE.RingGeometry(.03, .036, 40), k ? GLOW.orange : GLOW.olive); ring.rotation.x = -Math.PI / 2; ring.position.y = .0145; j.add(ring);
    g.add(j); jogs.push(j);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
      const pc = [GLOW.olive, GLOW.orange, GLOW.violet, GLOW.amber][i];
      const p = B(.026, .006, .022, pc, x - .05 + i * .034, .076, .155 + r * .03); p.castShadow = false; g.add(p);
    }
    const pl = Cy(.014, .014, .006, k ? GLOW.orange : GLOW.olive, x - .07 * (k ? -1 : 1) * -1, .077, .19, 20); g.add(pl);
  });
  const sc = plane(.22, .13, canvasTex(512, 300, drawWave), 0, .1, -.13); sc.rotation.x = -.5; g.add(sc);
  const bez = B(.23, .14, .01, MAT.deep, 0, .098, -.137); bez.rotation.x = -.5; g.add(bez);
  [-.03, .03].forEach((x) => { g.add(B(.006, .002, .09, MAT.rubber, x, .075, .1)); g.add(B(.018, .014, .01, MAT.silver, x, .081, .09)); knobs(g, 1, x, x, .074, -.02, .008, .012); knobs(g, 1, x, x, .074, .01, .008, .012); knobs(g, 1, x, x, .074, .04, .008, .012); });
  g.add(B(.08, .002, .006, MAT.rubber, 0, .075, .185)); g.add(B(.012, .014, .018, MAT.silver, 0, .081, .185));
  g.userData.jogs = jogs;
  return g;
}
function mkGeneric(name) {
  const g = new THREE.Group();
  g.add(B(.26, .1, .2, MAT.body, 0, .05, 0, .01));
  const l = B(.012, .012, .003, GLOW.olive, .1, .07, .1); l.castShadow = false; g.add(l);
  knobs(g, 3, -.08, .02, .1, .02, .012, .012);
  g.add(plane(.2, .022, textTex(name.slice(0, 18), { w: 320, h: 36, font: '500 22px "DM Mono", monospace' }), -.01, .03, .1011));
  return g;
}

// ---------------------------------------------------------------- statywy / meble
function xStand(h = .72, spread = .56, depth = .42) {
  const g = new THREE.Group();
  [-.012, .012].forEach((z) => { g.add(rod(V(-spread / 2, .02, z), V(spread / 2, h, z), .014, MAT.steel)); g.add(rod(V(spread / 2, .02, -z), V(-spread / 2, h, -z), .014, MAT.steel)); });
  [-spread / 2, spread / 2].forEach((x) => {
    g.add(B(.03, .028, depth, MAT.steel, x, h, 0));
    g.add(B(.03, .028, depth * .9, MAT.steel, x, .014, 0));
    [-1, 1].forEach((s) => { g.add(B(.034, .032, .03, MAT.rubber, x, h, s * depth / 2)); g.add(B(.034, .032, .03, MAT.rubber, x, .016, s * depth * .45)); });
  });
  const bolt = Cy(.022, .022, .07, MAT.rubber, 0, h / 2 + .01, 0, 16); bolt.rotation.x = Math.PI / 2; g.add(bolt);
  return g;
}
function speakerStand(h) {
  const g = new THREE.Group();
  g.add(Cy(.017, .017, h, MAT.steel, 0, h / 2, 0, 12)); g.add(B(.2, .014, .2, MAT.steel, 0, h, 0));
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + .4; g.add(rod(V(0, .26, 0), V(Math.sin(a) * .32, .01, Math.cos(a) * .32), .011, MAT.steel)); }
  return g;
}
function table(w, d, h, m = MAT.white, legM = MAT.white) {
  const g = new THREE.Group(); g.add(B(w, .04, d, m, 0, h - .02, 0, .008));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => g.add(B(.035, h - .04, .035, legM, sx * (w / 2 - .04), (h - .04) / 2, sz * (d / 2 - .04))));
  return g;
}
function chair() {
  const g = new THREE.Group();
  g.add(B(.46, .07, .44, MAT.rubber, 0, .48, 0, .025));
  const back = B(.44, .4, .05, MAT.rubber, 0, .78, .23, .02); back.rotation.x = .08; g.add(back);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => g.add(rod(V(sx * .2, .45, sz * .19), V(sx * .23, 0, sz * .22), .01, MAT.steel)));
  [-1, 1].forEach((sx) => g.add(rod(V(sx * .21, .45, .2), V(sx * .21, .62, .24), .01, MAT.steel)));
  return g;
}
function cable(points, m = MAT.rubber) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p)));
  const o = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, .006, 6), m); o.castShadow = true; return o;
}

// ---------------------------------------------------------------- etykiety 3D
function roomLabel(title, status, color, demo) {
  const w = 512, h = demo ? 210 : 170;
  const tex = canvasTex(w, h, (g) => {
    const r = 26, x = 14, y = 10, bw = w - 40, bh = h - 40;
    g.fillStyle = color; g.beginPath(); g.roundRect(x + 14, y + 14, bw, bh, [r, 0, r, r]); g.fill();
    g.fillStyle = 'rgba(255,255,255,.96)'; g.strokeStyle = '#1d2324'; g.lineWidth = 3;
    g.beginPath(); g.roundRect(x, y, bw, bh, [r, 0, r, r]); g.fill(); g.stroke();
    g.fillStyle = '#1d2324'; g.font = '700 58px "Host Grotesk", sans-serif'; g.textBaseline = 'alphabetic'; g.fillText(title, x + 30, y + 70);
    g.font = '500 30px "DM Mono", monospace'; g.fillStyle = '#4b5553'; g.fillText(status, x + 64, y + 114);
    g.fillStyle = color; g.beginPath(); g.arc(x + 42, y + 104, 11, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#1d2324'; g.lineWidth = 2; g.stroke();
    if (demo) { g.fillStyle = '#1d2324'; g.font = '500 26px "DM Mono", monospace'; g.fillText('▸ KLIKNIJ, ABY WEJŚĆ', x + 30, y + 156); }
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  const k = 3.3; s.scale.set(k, k * h / w, 1); s.renderOrder = 20; s.center.set(.5, 0); return s;
}

// ================================================================= WORLD
export class World {
  constructor(canvas, store, cb) {
    this.store = store; this.cb = cb; this.mode = 'map';
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(innerWidth, innerHeight);
    r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    const sc = this.scene = new THREE.Scene(); sc.background = new THREE.Color(COL.bg); sc.fog = new THREE.Fog(COL.bg, 34, 85);
    const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), .04).texture; sc.environmentIntensity = .55;
    this.camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, .05, 200);
    const c = this.controls = new OrbitControls(this.camera, canvas);
    c.enableDamping = true; c.dampingFactor = .08; c.enablePan = false;
    c.addEventListener('start', () => { this.dragging = true; });
    c.addEventListener('end', () => { this.dragging = false; this.lastInput = performance.now(); });
    this.lastInput = 0;

    sc.add(new THREE.HemisphereLight(0xffffff, 0xd6d9d6, 1.1));
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
    sc.add(sun, sun.target);

    this.ray = new THREE.Raycaster(); this.ptr = new THREE.Vector2(-9, -9); this.hasPtr = false;
    this.buildSim(); this.buildMap();
    this.setMapView(); this.lightsFor('map');

    const el = canvas; let down = null;
    el.addEventListener('pointermove', (e) => { this.ptr.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); this.hasPtr = true; this.px = e.clientX; this.py = e.clientY; this.pick(false); });
    el.addEventListener('pointerleave', () => { this.hasPtr = false; this.pick(false); });
    el.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', (e) => {
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) {
        this.ptr.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); this.hasPtr = true; this.px = e.clientX; this.py = e.clientY; this.pick(true);
      }
      down = null;
    });
    addEventListener('resize', () => this.resize());
    this.t = 0; this.last = performance.now();
    r.setAnimationLoop(() => this.loop());
  }

  resize() { this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix(); this.renderer.setSize(innerWidth, innerHeight); }

  // ------------------------------------------------ tło "symulacji"
  buildSim() {
    const g = this.sim = new THREE.Group(); this.scene.add(g);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShaderMaterial({
      toneMapped: false, fog: false,
      uniforms: { uBg: { value: new THREE.Color(COL.bg) }, uLine: { value: new THREE.Color(0xc4c9c5) }, uFade: { value: 46 } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform vec3 uBg; uniform vec3 uLine; uniform float uFade; varying vec3 vW;
        float grid(vec2 p, float s, float w){ vec2 q = p/s; vec2 g = abs(fract(q-.5)-.5)/(fwidth(q)*w); return 1.-min(min(g.x,g.y),1.); }
        void main(){ float a = max(grid(vW.xz,1.,1.)*.45, grid(vW.xz,5.,1.6)*.9);
          float f = 1.-smoothstep(.15,1.,length(vW.xz)/uFade);
          gl_FragColor = vec4(mix(uBg,uLine,a*f),1.); }`,
    }));
    fl.rotation.x = -Math.PI / 2; fl.position.y = -.3; g.add(fl);

    const N = 420, pos = new Float32Array(N * 3); this.pSpeed = new Float32Array(N);
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - .5) * 70; pos[i * 3 + 1] = Math.random() * 22; pos[i * 3 + 2] = (Math.random() - .5) * 70; this.pSpeed[i] = .1 + Math.random() * .35; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.particles = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xaab1ad, size: .07, transparent: true, opacity: .7, depthWrite: false }));
    g.add(this.particles);

    this.cubes = [];
    const cols = [0xb7bdb9, 0xb7bdb9, 0xb7bdb9, COL.oliveD, COL.orangeD, COL.violet];
    for (let i = 0; i < 26; i++) {
      const s = .3 + Math.random() * 1.3; const a = Math.random() * Math.PI * 2, rr = 17 + Math.random() * 22;
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(s, s, s)), new THREE.LineBasicMaterial({ color: cols[i % cols.length], transparent: true, opacity: .55 }));
      e.position.set(Math.cos(a) * rr, 1 + Math.random() * 12, Math.sin(a) * rr); e.userData.spd = (Math.random() - .5) * .4; g.add(e); this.cubes.push(e);
    }
    const lp = [];
    for (let i = 0; i < 60; i++) { const a = Math.random() * Math.PI * 2, rr = 24 + Math.random() * 30, h = 4 + Math.random() * 18; lp.push(Math.cos(a) * rr, 0, Math.sin(a) * rr, Math.cos(a) * rr, h, Math.sin(a) * rr); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xc9cec9, transparent: true, opacity: .5 })));
  }

  // ------------------------------------------------ mapa
  buildMap() {
    const g = this.map = new THREE.Group(); this.scene.add(g);
    this.rooms = []; this.roomVols = [];
    const H = 1.35;
    // płyta budynku
    const box = new THREE.Box3();
    [...ROOMS, ...CORRIDORS].forEach((r) => box.union(new THREE.Box3(V(r.x - r.w / 2, 0, r.z - r.d / 2), V(r.x + r.w / 2, 0, r.z + r.d / 2))));
    this.mapBox = box;
    // korytarze
    for (const c of CORRIDORS) {
      const f = B(c.w, .04, c.d, std({ color: c.entrance ? 0xe9ece4 : 0xe5e7e4, roughness: .9 }), c.x, .02, c.z); f.castShadow = false; g.add(f);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(c.w, .05, c.d)), new THREE.LineBasicMaterial({ color: 0xb2b8b4 }));
      e.position.set(c.x, .025, c.z); g.add(e);
      if (c.win) this.addWindow(g, c, c.win, H);
    }
    // trasa strzałek z kartki
    const rp = ROUTE.map(([x, z]) => V(x, .06, z));
    const path = new THREE.CatmullRomCurve3(rp, false, 'catmullrom', .1);
    const pts = path.getSpacedPoints(160);
    const lg = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.Line(lg, new THREE.LineDashedMaterial({ color: COL.greyD, dashSize: .18, gapSize: .14 })); line.computeLineDistances(); g.add(line);
    this.arrows = [];
    const ag = new THREE.ConeGeometry(.11, .26, 3); ag.rotateX(Math.PI / 2);
    for (let i = 0; i < 9; i++) { const a = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: COL.oliveD })); a.userData.u = i / 9; g.add(a); this.arrows.push(a); }
    this.routeCurve = path;
    // wejście
    const ent = CORRIDORS.find((c) => c.entrance);
    const entLabel = roomLabel('Wejście', '', '#e1e4dd', false); entLabel.scale.multiplyScalar(.6); entLabel.position.set(ent.x, .3, ent.z + ent.d / 2 + .5); g.add(entLabel);

    // sale
    for (const r of ROOMS) {
      const kind = r.lecture ? 'lecture' : r.neutral ? 'neutral' : r.busy ? 'busy' : 'free';
      const fillC = { free: COL.olive, busy: COL.orange, lecture: 0xcfd2cf, neutral: 0xe4e6e3 }[kind];
      const edgeC = { free: COL.oliveD, busy: COL.orangeD, lecture: 0x8d938f, neutral: 0xaab0ac }[kind];
      const w = r.w - .14, d = r.d - .14, h = r.neutral ? .9 : H;
      const grp = new THREE.Group(); grp.position.set(r.x, 0, r.z); g.add(grp);
      const floor = B(w, .05, d, std({ color: fillC, roughness: .85 }), 0, .03, 0); floor.castShadow = false; grp.add(floor);
      const vm = std({ color: fillC, transparent: true, opacity: r.lecture ? .45 : .26, roughness: .35, depthWrite: false, side: THREE.DoubleSide });
      const vol = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), vm); vol.position.y = h / 2 + .05; grp.add(vol);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(vol.geometry), new THREE.LineBasicMaterial({ color: edgeC, transparent: true, opacity: .95 }));
      edges.position.copy(vol.position); grp.add(edges);
      if (r.lecture) { // kreskowanie jak na kartce
        const hp = []; const n = 9; for (let i = 1; i < n * 2; i++) { const t = i / n - 1; const x0 = -w / 2 + Math.max(0, t) * w, z0 = d / 2 - Math.max(0, -t) * d; const L = Math.min(w - Math.max(0, t) * w, d - Math.max(0, -t) * d); hp.push(x0, .07, z0, x0 + L, .07, z0 - L); }
        const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3));
        grp.add(new THREE.LineSegments(hg, new THREE.LineBasicMaterial({ color: 0x8d938f })));
      }
      if (r.door) this.addDoor(grp, r, w, d);
      if (r.win) this.addWindow(g, r, r.win, h);
      this.roomProps(grp, r, w, d, edgeC);
      if (r.tag) {
        const status = r.lecture ? 'WYŁĄCZONA' : r.busy ? 'ZAJĘTA' : 'WOLNA';
        const lc = { free: '#c3cc96', busy: '#f5bb8d', lecture: '#d5d8d5', neutral: '#e4e6e3' }[kind];
        const lab = roomLabel(r.tag === 'WYK' ? 'Wykład' : r.tag, status, lc, r.demo);
        lab.position.set(0, h + .35, 0); if (!r.demo) lab.scale.multiplyScalar(.78); grp.add(lab); grp.userData.label = lab;
      }
      grp.userData = { ...grp.userData, room: r, vol, edges, kind, lift: 0, baseOpacity: vm.opacity };
      if (!r.neutral && !r.lecture) { vol.userData.room = r; this.roomVols.push(vol); }
      if (r.demo) {
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 7, 32, 1, true), new THREE.MeshBasicMaterial({ color: COL.olive, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }));
        beam.position.y = 3.5; grp.add(beam);
        const ring = new THREE.Mesh(new THREE.RingGeometry(.55, .68, 48), new THREE.MeshBasicMaterial({ color: COL.oliveD, transparent: true, side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2; ring.position.y = .08; grp.add(ring);
        this.marker = { beam, ring };
      }
      this.rooms.push(grp);
    }
    // obrys budynku
    const sz = box.getSize(V()), ct = box.getCenter(V());
    const slab = B(sz.x + .8, .22, sz.z + .8, std({ color: 0xfbfbfa, roughness: .9 }), ct.x, -.11, ct.z); slab.castShadow = false; g.add(slab);
    const se = new THREE.LineSegments(new THREE.EdgesGeometry(slab.geometry), new THREE.LineBasicMaterial({ color: 0xb9beba })); se.position.copy(slab.position); g.add(se);
    g.position.set(-ct.x, 0, -ct.z);
  }
  addDoor(grp, r, w, d) {
    const [side, t] = r.door; const dw = .55;
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff });
    let o;
    if (side === 'E' || side === 'W') { const x = (side === 'E' ? 1 : -1) * w / 2; o = B(.06, .85, dw, m, x, .48, -d / 2 + d * t); }
    else { const z = (side === 'S' ? 1 : -1) * d / 2; o = B(dw, .85, .06, m, -w / 2 + w * t, .48, z); }
    o.castShadow = false; grp.add(o);
    // łuk otwarcia drzwi jak na kartce
    const arc = new THREE.EllipseCurve(0, 0, dw, dw, 0, Math.PI / 2).getPoints(16).map((p) => V(p.x, .07, p.y));
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(arc), new THREE.LineBasicMaterial({ color: 0x7d8480 }));
    l.position.copy(o.position).setY(0);
    if (side === 'E') { l.position.z -= dw / 2; l.rotation.y = Math.PI / 2; l.position.x += 0; l.rotation.y = Math.PI; l.scale.set(1, 1, -1); }
    if (side === 'W') { l.position.z -= dw / 2; l.scale.set(-1, 1, -1); l.rotation.y = Math.PI; }
    if (side === 'S' || side === 'N') { l.position.x -= dw / 2; l.scale.set(1, 1, side === 'S' ? 1 : -1); }
    grp.add(l);
  }
  addWindow(parent, r, win, h) {
    const [side, t] = win; const len = Math.min(1.6, (side === 'E' || side === 'W' ? r.d : r.w) * .7);
    const m = new THREE.MeshBasicMaterial({ color: 0xdfeaf6 });
    let o;
    if (side === 'E' || side === 'W') o = B(.05, h * .5, len, m, r.x + (side === 'E' ? 1 : -1) * (r.w / 2 - .07), h * .55, r.z - r.d / 2 + r.d * t);
    else o = B(len, h * .5, .05, m, r.x - r.w / 2 + r.w * t, h * .55, r.z + (side === 'S' ? 1 : -1) * (r.d / 2 - .07));
    o.castShadow = false; parent.add(o);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry), new THREE.LineBasicMaterial({ color: 0x7f8c9a })); e.position.copy(o.position); parent.add(e);
  }
  roomProps(grp, r, w, d, edgeC) {
    const lm = new THREE.LineBasicMaterial({ color: edgeC, transparent: true, opacity: .75 });
    const add = (bw, bh, bd, x, z) => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(bw, bh, bd)), lm); e.position.set(x, bh / 2 + .05, z); grp.add(e); };
    if (r.demo) { add(.6, .3, .35, 0, -d / 2 + .35); add(.5, .25, .2, -.8, -d / 2 + .7); add(.6, .28, .25, .8, -d / 2 + .7); add(.25, .45, .25, 0, .1); return; }
    if (r.lecture || r.neutral) return;
    let s = r.id.length * 13;
    const rr = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 3; i++) add(.3 + rr() * .5, .2 + rr() * .3, .25 + rr() * .3, (rr() - .5) * (w - 1), (rr() - .5) * (d - 1));
  }
  setMapView() {
    const c = this.controls;
    const far = this.camera.aspect < 1 ? 1.9 : this.camera.aspect < 1.3 ? 1.35 : 1;
    this.camera.position.set(15 * far, 15 * far, 17 * far); c.target.set(0, 0, .5);
    c.minDistance = 12; c.maxDistance = 70; c.minPolarAngle = .25; c.maxPolarAngle = 1.2;
    c.minAzimuthAngle = -Infinity; c.maxAzimuthAngle = Infinity; c.autoRotateSpeed = .7;
    this.camera.fov = 40; this.camera.updateProjectionMatrix(); c.update();
  }
  lightsFor(mode) {
    const s = this.sun;
    if (mode === 'map') { s.position.set(9, 20, 7); s.target.position.set(0, 0, 0); Object.assign(s.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 }); s.intensity = 1.5; }
    else { s.position.set(1.8, 6.5, -8); s.target.position.set(0, 0, 0); Object.assign(s.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 }); s.intensity = 2.2; }
    s.shadow.camera.updateProjectionMatrix();
  }

  // ------------------------------------------------ Studio C
  buildStudio() {
    seed = 7;
    const S = this.studio = new THREE.Group(); S.visible = false; this.scene.add(S);
    this.items = new Map(); this.parts = [];
    const part = (o) => { S.add(o); this.parts.push(o); return o; };

    // podłoga + szkielet
    const floor = B(6, .06, 6, MAT.carpet, 0, -.03, 0); floor.castShadow = false; S.add(floor);
    const sk = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(6, 3.1, 6)), new THREE.LineBasicMaterial({ color: 0x9aa19d, transparent: true, opacity: .6 }));
    sk.position.y = 1.55; S.add(sk); this.skeleton = sk;
    // ściana tylna z oknami
    const sh = new THREE.Shape(); sh.moveTo(-3, 0); sh.lineTo(3, 0); sh.lineTo(3, 3.1); sh.lineTo(-3, 3.1); sh.closePath();
    for (const cx of [-1.6, 1.6]) { const hp = new THREE.Path(); hp.moveTo(cx - .65, .95); hp.lineTo(cx + .65, .95); hp.lineTo(cx + .65, 2.8); hp.lineTo(cx - .65, 2.8); hp.closePath(); sh.holes.push(hp); }
    const back = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .16, bevelEnabled: false }), MAT.wall);
    back.position.z = -3.16; back.castShadow = back.receiveShadow = true;
    const backG = new THREE.Group(); backG.add(back); part(backG);
    for (const cx of [-1.6, 1.6]) {
      const win = new THREE.Group();
      const glass = plane(1.3, 1.85, null, cx, 1.875, -3.12); glass.material = GLOW.sky; win.add(glass);
      [[1.34, .05, cx, .95], [1.34, .05, cx, 2.8], [1.34, .04, cx, 2.2]].forEach(([w, h, x, y]) => win.add(B(w, h, .08, MAT.frame, x, y, -3.06)));
      [[cx - .65], [cx + .65], [cx]].forEach(([x]) => win.add(B(.05, 1.9, .08, MAT.frame, x, 1.875, -3.06)));
      win.add(B(1.5, .04, .26, MAT.white, cx, .93, -2.9));
      win.add(B(1.1, .48, .07, MAT.white, cx, .5, -2.93, .01));
      backG.add(win);
    }
    backG.add(B(1.7, 3.1, .03, MAT.lilacWall, 0, 1.55, -2.985));
    const tv = new THREE.Group(); tv.add(B(1.02, .6, .04, MAT.deep, 0, 2.25, -2.95, .01)); tv.add(plane(.97, .55, canvasTex(1024, 576, drawDaw), 0, 2.25, -2.928)); backG.add(tv);
    // ściany boczne + panele akustyczne
    const lw = new THREE.Group(); lw.add(B(.16, 3.1, 6.16, MAT.wallG, -3.08, 1.55, 0));
    const rw = new THREE.Group(); rw.add(B(.16, 3.1, 6.16, MAT.wallG, 3.08, 1.55, 0));
    [[lw, -1, '#e1e8b9'], [rw, 1, '#f9c8a0']].forEach(([grp, s, tint]) => {
      grp.add(B(.07, 2.0, 1.9, MAT.white, s * 2.965, 1.65, -1.25));
      const p = plane(1.86, 1.96, canvasTex(512, 540, drawLattice(tint)), s * 2.928, 1.65, -1.25, false); p.rotation.y = -s * Math.PI / 2; grp.add(p);
      grp.add(B(.07, 2.0, 1.2, MAT.white, s * 2.965, 1.65, 1.35)); const p2 = plane(1.16, 1.96, canvasTex(320, 540, drawLattice('#eeeaf7')), s * 2.928, 1.65, 1.35, false); p2.rotation.y = -s * Math.PI / 2; grp.add(p2);
    });
    part(lw); part(rw);
    // półka na nowy sprzęt (admin)
    const shelf = new THREE.Group(); shelf.add(B(.34, .03, 2.0, MAT.white, -2.82, 1.0, -.05 + 1.0 - 1.0)); shelf.position.z = 0;
    shelf.children[0].position.z = -.05; this.shelf = shelf; part(shelf);

    // światła studia
    const L = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(x, y, z); S.add(l); return l; };
    L(0xffb27a, 3.2, 5, 2.3, 1.9, -1.2); L(0xd4e08a, 2.2, 5, -2.3, 1.9, -1.2); L(0xb59cff, 2.6, 3.5, 0, 2.7, -2.5);

    // biurko + rack
    const desk = new THREE.Group(); desk.position.set(0, 0, -2.05);
    desk.add(table(1.35, .72, .78));
    desk.add(B(.03, .1, .38, MAT.body, -.3, .835, -.15)); desk.add(B(.03, .1, .38, MAT.body, .3, .835, -.15)); desk.add(B(.63, .015, .38, MAT.body, 0, .892, -.15));
    const fr = new THREE.Group(); fr.position.set(.3, 0, -.1);
    [[.5, .02, .42, 0, .3], [.5, .02, .42, 0, .03]].forEach(([w, h, d, x, y]) => fr.add(B(w, h, d, MAT.deep, x, y, 0)));
    [-.24, .24].forEach((x) => fr.add(B(.02, .3, .42, MAT.deep, x, .165, 0))); fr.add(B(.5, .3, .02, MAT.deep, 0, .165, -.2));
    fr.add(B(.483, .044, .006, MAT.panel, 0, .2, .205)); for (let i = 0; i < 12; i++) fr.add(B(.02, .02, .002, MAT.deep, -.2 + i * .036, .2, .209));
    desk.add(fr); part(desk);
    // urządzenia na biurku i w rackach
    const put = (id, obj, parent, x, y, z, ry = 0) => { obj.position.set(x, y, z); obj.rotation.y = ry; obj.userData.itemId = id; obj.userData.ry = ry; obj.userData.y0 = y; parent.add(obj); this.items.set(id, obj); obj.traverse((o) => { if (o.isMesh) o.userData.itemId = id; }); return obj; };
    put('imac', mkIMac(), desk, 0, .9, -.13);
    put('apollo', mkApollo(), desk, 0, .833, .045);
    put('focusrite', mkFocusrite(), desk, 0, .786, .045);
    put('neutrik', mkNeutrik(), fr, 0, .045, .205);
    put('satellite', mkSatellite(), desk, -.42, .78, .12, .18);
    put('midisport', mkMidisport(), desk, .46, .78, .16, -.22);
    put('bluemarvin', mkBlueMarvin(), desk, -.52, .78, -.18, .1);
    // monitory
    const eveG = new THREE.Group(); part(eveG);
    const eve = new THREE.Group(); eve.userData.isPair = true;
    [-1, 1].forEach((s) => {
      const st = speakerStand(1.0); st.position.set(s * 1.02, 0, -2.42); eveG.add(st);
      const sp = mkEve(); sp.position.set(s * 1.02, 1.007, -2.42); sp.rotation.y = -s * Math.atan2(1.02, 1.3); eve.add(sp);
    });
    put('eve', eve, eveG, 0, 0, 0);
    // statyw lewy: KeyLab
    const st1 = new THREE.Group(); st1.position.set(-1.78, 0, -1.4); st1.rotation.y = .42; st1.add(xStand(.74, .56, .42)); part(st1);
    put('keylab', mkKeyLab(), st1, 0, .755, .0);
    // statyw prawy, dwa poziomy: MatrixBrute + Korg
    const st2 = new THREE.Group(); st2.position.set(1.78, 0, -1.4); st2.rotation.y = -.42; st2.add(xStand(.7, .58, .46)); part(st2);
    [-.29, .29].forEach((x) => { st2.add(Cy(.014, .014, .44, MAT.steel, x, .92, -.16, 10)); st2.add(B(.03, .028, .34, MAT.steel, x, 1.13, -.14)); });
    put('matrixbrute', mkMatrixBrute(), st2, 0, .715, 0);
    put('korg', mkKorg(), st2, 0, 1.145, -.14);
    // stół DJ z XDJ-RX3
    const dj = new THREE.Group(); dj.position.set(2.15, 0, 1.05); dj.rotation.y = -Math.PI / 2; dj.add(table(1.05, .62, .9)); part(dj);
    put('xdj', mkXDJ(), dj, 0, .9, 0);
    // krzesło i kable
    const ch = chair(); ch.position.set(0, 0, -1.2); part(ch);
    const cab = new THREE.Group(); part(cab);
    cab.add(cable([[-1.02, .02, -2.42], [-.8, .01, -2.2], [-.2, .01, -2.3], [.3, .02, -2.3]]));
    cab.add(cable([[1.02, .02, -2.42], [.8, .01, -2.25], [.5, .02, -2.2]]));
    cab.add(cable([[-1.6, .02, -1.35], [-1.0, .01, -1.6], [-.3, .01, -2.0], [.1, .02, -2.2]]));
    cab.add(cable([[1.6, .02, -1.3], [1.1, .01, -1.75], [.55, .02, -2.15]]));

    // ramki zaznaczenia
    this.hoverBox = new THREE.Box3Helper(new THREE.Box3(), 0x8f9693); this.hoverBox.material.depthTest = false; this.hoverBox.material.transparent = true; this.hoverBox.renderOrder = 30; this.hoverBox.visible = false; S.add(this.hoverBox);
    this.selBox = new THREE.Box3Helper(new THREE.Box3(), COL.oliveD); this.selBox.material.depthTest = false; this.selBox.material.transparent = true; this.selBox.renderOrder = 31; this.selBox.visible = false; S.add(this.selBox);
    this.syncItems();
  }

  syncItems() {
    if (!this.studio) return;
    const list = this.store.items; const ids = new Set(list.map((i) => i.id));
    for (const [id, g] of [...this.items]) {
      if (g.userData.custom && !ids.has(id)) { g.parent.remove(g); this.items.delete(id); continue; }
      g.visible = ids.has(id);
    }
    let slot = 0;
    for (const it of list) {
      let g = this.items.get(it.id);
      if (g && g.userData.custom && g.userData.name !== it.name) { g.parent.remove(g); this.items.delete(it.id); g = null; }
      if (!g) {
        g = mkGeneric(it.name); g.userData = { itemId: it.id, custom: true, name: it.name, ry: Math.PI / 2 };
        g.rotation.y = Math.PI / 2; g.traverse((o) => { if (o.isMesh) o.userData.itemId = it.id; });
        this.shelf.add(g); this.items.set(it.id, g);
      }
      if (g.userData.custom) { g.position.set(-2.82, 1.015, -.85 + (slot++) * .4); g.userData.y0 = 1.015; g.visible = slot <= 5; }
    }
    this.pickables = []; for (const [, g] of this.items) if (g.visible) g.traverse((o) => { if (o.isMesh) this.pickables.push(o); });
    if (this.selected && !this.items.get(this.selected)?.visible) this.unfocus();
  }

  // ------------------------------------------------ interakcja
  pick(click) {
    if (this.mode === 'map') {
      let hit = null;
      if (this.hasPtr) { this.ray.setFromCamera(this.ptr, this.camera); hit = this.ray.intersectObjects(this.roomVols, false)[0]?.object.userData.room || null; }
      if (hit !== this.hoverRoom) { this.hoverRoom = hit; this.renderer.domElement.style.cursor = hit ? 'pointer' : ''; }
      this.cb.roomHover?.(hit, this.px, this.py);
      if (click && hit) this.cb.roomClick?.(hit);
    } else if (this.mode === 'studio') {
      let id = null;
      if (this.hasPtr) { this.ray.setFromCamera(this.ptr, this.camera); id = this.ray.intersectObjects(this.pickables, false)[0]?.object.userData.itemId || null; }
      this.hoverId = id; this.renderer.domElement.style.cursor = id ? 'pointer' : '';
      this.cb.itemHover?.(id, this.px, this.py);
      if (click && id) this.cb.itemClick?.(id);
    }
  }

  spin(id) { const g = this.items.get(id); if (g) g.userData.spin = 0; }
  async focusItem(id) {
    const g = this.items.get(id); if (!g || this.mode !== 'studio') return;
    this.selected = id; this.spin(id);
    const box = new THREE.Box3().setFromObject(g); const ctr = box.getCenter(V()); const size = box.getSize(V()).length();
    if (!this.homeView) this.homeView = { p: this.camera.position.clone(), t: this.controls.target.clone() };
    const dir = this.camera.position.clone().sub(ctr); dir.y = 0; dir.normalize(); dir.y = .55; dir.normalize();
    const dist = Math.max(.75, size * 1.35 + .35);
    const p1 = ctr.clone().addScaledVector(dir, dist), p0 = this.camera.position.clone(), t0 = this.controls.target.clone();
    this.controls.minDistance = .3; this.moving = true;
    await tween(900, (e) => { const k = ease(e); this.camera.position.lerpVectors(p0, p1, k); this.controls.target.lerpVectors(t0, ctr, k); this.camera.lookAt(this.controls.target); });
    this.moving = false;
  }
  async unfocus(instant = false) {
    this.selected = null;
    if (!this.homeView) return;
    const { p, t } = this.homeView; this.homeView = null;
    if (instant) { this.camera.position.copy(p); this.controls.target.copy(t); }
    else {
      const p0 = this.camera.position.clone(), t0 = this.controls.target.clone(); this.moving = true;
      await tween(800, (e) => { const k = ease(e); this.camera.position.lerpVectors(p0, p, k); this.controls.target.lerpVectors(t0, t, k); this.camera.lookAt(this.controls.target); });
      this.moving = false;
    }
    this.controls.minDistance = 1.2;
  }

  // ------------------------------------------------ przejścia
  async enterStudio(warp) {
    if (!this.studio) this.buildStudio();
    this.syncItems(); this.mode = 'transition'; this.cb.roomHover?.(null);
    const room = this.rooms.find((r) => r.userData.room.id === 'STC');
    const rp = room.getWorldPosition(V());
    const p0 = this.camera.position.clone(), t0 = this.controls.target.clone();
    const p1 = V(rp.x + 4.5, 7.5, rp.z + 6.5), t1 = rp.clone().setY(.5);
    await tween(1100, (e) => { const k = ease(e); this.camera.position.lerpVectors(p0, p1, k); this.controls.target.lerpVectors(t0, t1, k); this.camera.lookAt(this.controls.target); });
    const p2 = V(rp.x + .9, .9, rp.z + .2), t2 = V(rp.x - 1.5, .5, rp.z);
    let shown = false;
    await tween(950, (e) => {
      const k = ease(e); this.camera.position.lerpVectors(p1, p2, k); this.controls.target.lerpVectors(t1, t2, k); this.camera.lookAt(this.controls.target);
      this.camera.fov = 40 + 30 * k * k; this.camera.updateProjectionMatrix();
      room.userData.vol.material.opacity = room.userData.baseOpacity + .5 * k;
      if (e > .5 && !shown) { shown = true; warp.show(); }
    });
    await sleep(420);
    room.userData.vol.material.opacity = room.userData.baseOpacity;
    this.map.visible = false; this.studio.visible = true; this.lightsFor('studio');
    this.camera.fov = 40; this.camera.updateProjectionMatrix();
    this.camera.position.set(0, 1.4, 8.5); this.controls.target.set(0, 1.0, -1.3);
    this.parts.forEach((p) => { p.userData.s0 ??= p.scale.clone(); p.scale.setScalar(.001); });
    this.skeleton.material.opacity = 0;
    warp.hide();
    const pS = this.camera.position.clone(), pE = V(0, 1.9, 5.4);
    const n = this.parts.length;
    await tween(2000, (e) => {
      this.camera.position.lerpVectors(pS, pE, ease(e)); this.camera.lookAt(this.controls.target);
      this.skeleton.material.opacity = Math.min(.6, e * 3);
      this.parts.forEach((p, i) => { const st = .12 + i / n * .5; const k = clamp01((e - st) / .3); const s = Math.max(.001, easeOutBack(k)); p.scale.set(p.userData.s0.x * s, p.userData.s0.y * s, p.userData.s0.z * s); });
    });
    this.parts.forEach((p) => p.scale.copy(p.userData.s0));
    const c = this.controls;
    c.minDistance = 1.2; c.maxDistance = 7.5; c.minPolarAngle = .55; c.maxPolarAngle = 1.52; c.minAzimuthAngle = -1.05; c.maxAzimuthAngle = 1.05;
    this.mode = 'studio'; c.update();
  }
  async exitStudio(warp) {
    this.mode = 'transition'; this.cb.itemHover?.(null);
    await this.unfocus(true); this.hoverBox.visible = this.selBox.visible = false;
    const p0 = this.camera.position.clone(), t0 = this.controls.target.clone();
    await tween(650, (e) => { const k = ease(e); this.camera.position.lerpVectors(p0, V(0, 2.4, 9), k); this.controls.target.lerpVectors(t0, V(0, 1, 0), k); this.camera.lookAt(this.controls.target); });
    warp.show(); await sleep(420);
    this.studio.visible = false; this.map.visible = true; this.lightsFor('map');
    const room = this.rooms.find((r) => r.userData.room.id === 'STC'); const rp = room.getWorldPosition(V());
    this.camera.position.set(rp.x + 1, 3, rp.z + 2); this.controls.target.copy(rp);
    const c = this.controls; c.minAzimuthAngle = -Infinity; c.maxAzimuthAngle = Infinity;
    warp.hide();
    const pS = this.camera.position.clone(), tS = this.controls.target.clone(), pE = V(15, 15, 17).multiplyScalar(this.camera.aspect < 1 ? 1.9 : this.camera.aspect < 1.3 ? 1.35 : 1), tE = V(0, 0, .5);
    await tween(1500, (e) => { const k = ease(e); this.camera.position.lerpVectors(pS, pE, k); this.controls.target.lerpVectors(tS, tE, k); this.camera.lookAt(this.controls.target); });
    this.setMapView(); this.mode = 'map'; this.lastInput = performance.now() - 1500;
  }

  // ------------------------------------------------ pętla
  loop() {
    const now = performance.now(); const dt = Math.min(.05, (now - this.last) / 1000); this.last = now; this.t += dt;
    const p = this.particles.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { let y = p.getY(i) + this.pSpeed[i] * dt; if (y > 22) y = 0; p.setY(i, y); }
    p.needsUpdate = true;
    this.cubes.forEach((c) => { c.rotation.x += c.userData.spd * dt; c.rotation.y += c.userData.spd * .7 * dt; });

    if (this.mode === 'map') {
      this.controls.autoRotate = !this.dragging && !this.hoverRoom && now - this.lastInput > 2500;
      this.controls.update(dt);
    } else if (this.mode === 'studio' && !this.moving) this.controls.update(dt);

    if (this.map.visible) {
      for (const g of this.rooms) {
        const u = g.userData; const target = u.room === this.hoverRoom ? 1 : 0;
        u.lift += (target - u.lift) * Math.min(1, dt * 10);
        g.position.y = u.lift * .22;
        if (u.kind === 'free' || u.kind === 'busy') u.vol.material.opacity = u.baseOpacity + u.lift * .3;
        if (u.label) u.label.position.y = (u.room.neutral ? .9 : 1.35) + .35 + Math.sin(this.t * 1.6 + u.room.x) * .04 + u.lift * .15;
      }
      if (this.marker) { const k = (this.t % 2) / 2; this.marker.ring.scale.setScalar(1 + k * 1.2); this.marker.ring.material.opacity = 1 - k; this.marker.beam.material.opacity = .12 + Math.sin(this.t * 2) * .05; }
      this.arrows.forEach((a) => { const u = (a.userData.u + this.t * .05) % 1; const pt = this.routeCurve.getPointAt(u); const tg = this.routeCurve.getTangentAt(u); a.position.copy(pt).setY(.12); a.lookAt(pt.clone().add(tg).setY(.12)); a.material.opacity = 1; });
    }
    if (this.studio?.visible) {
      for (const [, g] of this.items) {
        if (g.userData.spin === undefined) continue;
        g.userData.spin += dt / 1.6; const s = Math.min(1, g.userData.spin);
        const lift = g.userData.isPair ? 0 : Math.sin(Math.PI * s) * .14;
        if (g.userData.isPair) g.children.forEach((c, i) => { c.userData.r0 ??= c.rotation.y; c.rotation.y = c.userData.r0 + ease(s) * Math.PI * 2 * (i ? -1 : 1); c.position.y = 1.007 + Math.sin(Math.PI * s) * .12; });
        else { g.rotation.y = g.userData.ry + ease(s) * Math.PI * 2; g.position.y = g.userData.y0 + lift; }
        if (s >= 1) { delete g.userData.spin; if (!g.userData.isPair) g.rotation.y = g.userData.ry; }
      }
      const xdj = this.items.get('xdj'); xdj?.userData.jogs?.forEach((j, i) => { j.rotation.y += dt * (i ? -.8 : .8); });
      const mb = this.items.get('matrixbrute')?.userData.matrix;
      if (mb && Math.floor(this.t * 4) !== this.mbTick) {
        this.mbTick = Math.floor(this.t * 4); const c = new THREE.Color(); const col = this.mbTick % 16;
        for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) { const lit = i === col || ((i * 7 + r * 3) % 5 === 0); mb.setColorAt(r * 16 + i, c.set(i === col ? 0xc9d67e : lit ? 0xff9c55 : 0x3c4043)); }
        mb.instanceColor.needsUpdate = true;
      }
      const hb = this.hoverBox, sb = this.selBox;
      if (this.mode === 'studio' && this.hoverId && this.hoverId !== this.selected) { hb.box.setFromObject(this.items.get(this.hoverId)).expandByScalar(.02); hb.visible = true; } else hb.visible = false;
      if (this.selected && this.items.get(this.selected)) { sb.box.setFromObject(this.items.get(this.selected)).expandByScalar(.03); sb.visible = true; } else sb.visible = false;
    }
    this.renderer.render(this.scene, this.camera);
  }
}
