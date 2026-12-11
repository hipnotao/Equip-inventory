// Equip demo — sklejenie całości
import { Store } from './data.js';
import { World } from './world.js';
import { StudioUI } from './ui.js';
import { Admin } from './admin.js';
import { Comic } from './comic.js';

const $ = (s) => document.querySelector(s);
const store = new Store();

let toastT;
function toast(msg, kind = '') {
  const t = $('#toast'); t.textContent = msg; t.className = 'toast show ' + kind;
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), kind === 'ok' ? 5200 : 3600);
}

// czekamy na fonty, żeby etykiety 3D rysowały się DM Mono / Host Grotesk
await Promise.race([
  Promise.all([document.fonts.load('700 58px "Host Grotesk"'), document.fonts.load('500 30px "DM Mono"')]).catch(() => {}),
  new Promise((r) => setTimeout(r, 2500)),
]);

const tip = $('#room-tip'), itip = $('#item-tip');
let world;
try {
  world = new World($('#gl'), store, {
    roomHover(room, x, y) {
      if (!room) { tip.classList.remove('show'); return; }
      const st = room.busy ? '<span class="chip orange">zajęta</span>' : '<span class="chip olive">wolna</span>';
      tip.innerHTML = `<b>${room.name}</b> ${st}<small>${room.demo ? 'Kliknij, aby wejść do środka' : 'W demo do środka wchodzimy w Studio C'}</small>`;
      tip.style.transform = `translate(${x + 16}px, ${y + 16}px)`; tip.classList.add('show');
    },
    roomClick(room) {
      if (room.demo) go('studio');
      else toast(`${room.name} — ${room.busy ? 'teraz zajęta' : 'teraz wolna'}. W demo wnętrze ma Studio C.`);
    },
    itemHover(id, x, y) {
      const it = id && store.item(id);
      if (!it) { itip.classList.remove('show'); return; }
      itip.innerHTML = `<b>${it.name}</b><small>${it.model}</small>`;
      itip.style.transform = `translate(${x + 16}px, ${y + 16}px)`; itip.classList.add('show');
    },
    itemClick(id) { ui.showNote(id); },
  });
} catch (e) {
  console.error(e);
  document.body.classList.add('no-webgl');
  $('#gl').replaceWith(Object.assign(document.createElement('div'), { className: 'nogl', textContent: 'Ta przeglądarka nie obsługuje WebGL — widok 3D jest niedostępny. Panel rezerwacji działa normalnie.' }));
}

const ui = new StudioUI(store, world ?? { focusItem() {}, unfocus() {} }, toast);
const comic = new Comic((v) => go(v));
const admin = new Admin(store, toast, {
  async showItem(id) { await go('studio'); ui.showNote(id); },
});

store.addEventListener('change', () => { ui.render(); world?.syncItems(); });

// ---------------- nawigacja
const warp = {
  show() { $('#warp').classList.add('on'); },
  hide() { $('#warp').classList.remove('on'); },
};
let view = 'map', busy = null;
async function go(v) {
  if (v === 'admin') { admin.open(); return; }
  if (v === 'comic') { comic.open(); setNav('comic'); return; }
  comic.close();
  if (busy) await busy;
  if (v === view) { setNav(v); return; }
  busy = (async () => {
    document.body.dataset.view = 'transition';
    if (v === 'studio') { if (world) await world.enterStudio(warp); }
    else { ui.closeNote(); document.body.classList.remove('show-left', 'show-right'); if (world) await world.exitStudio(warp); }
    view = v; document.body.dataset.view = v; setNav(v);
    history.replaceState(null, '', v === 'map' ? location.pathname : '#' + v);
  })();
  await busy; busy = null;
}
function setNav(v) { document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('on', b.dataset.go === v)); }

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]'); if (!b) return;
  e.preventDefault(); go(b.dataset.go);
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && view === 'studio' && !document.body.classList.contains('modal-open')) ui.closeNote(); });

setNav('map');
document.body.classList.add('ready');
const h = location.hash.slice(1);
if (h === 'studio') go('studio');
else if (h === 'comic') go('comic');
else if (h === 'admin') go('admin');

window.equip = { store, world, ui, go };
