// Equip demo — panel rezerwacji w Studiu C (kalendarz, zegar, EQ, moje rezerwacje, notatki sprzętu)
import { SLOTS, slotEnd, iso, fromIso, ICONS, prefs } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MONTHS = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
const fmtDay = (d) => d.toLocaleDateString('pl-PL', { weekday: 'short', day: 'numeric', month: 'long' });
const ROOM = 'STC';

export function ranges(slots) {
  const s = [...slots].sort(); const out = [];
  for (const x of s) { const last = out.at(-1); if (last && last[1] === x) last[1] = slotEnd(x); else out.push([x, slotEnd(x)]); }
  return out.map(([a, b]) => `${a}–${b}`).join(', ');
}
export const itemsText = (store, items) => Object.entries(items || {}).filter(([, q]) => q > 0).map(([id, q]) => `${q} × ${store.ware(id)?.name ?? id}`).join(', ');

export class StudioUI {
  constructor(store, world, toast) {
    this.store = store; this.world = world; this.toast = toast;
    const today = new Date(); this.today = iso(today);
    this.month = new Date(today.getFullYear(), today.getMonth(), 1);
    this.date = this.today; this.sel = new Set(); this.qty = {}; this.resched = null; this.noteId = null;
    this.name = $('#f-name'); this.email = $('#f-email');
    this.name.value = prefs.get('name'); this.email.value = prefs.get('email');
    this.name.addEventListener('input', () => { prefs.set('name', this.name.value); this.name.classList.remove('err'); });
    this.email.addEventListener('input', () => { prefs.set('email', this.email.value.trim()); this.email.classList.remove('err'); this.renderSlots(); this.renderMine(); });
    $('#cal-prev').onclick = () => { this.month.setMonth(this.month.getMonth() - 1); this.renderCal(); };
    $('#cal-next').onclick = () => { this.month.setMonth(this.month.getMonth() + 1); this.renderCal(); };
    $('#send').onclick = () => this.submit();
    $('#cancel-resched').onclick = () => this.cancelResched();
    document.querySelectorAll('[data-drawer]').forEach((b) => b.onclick = () => { const k = 'show-' + b.dataset.drawer; const on = !document.body.classList.contains(k); document.body.classList.remove('show-left', 'show-right'); if (on) document.body.classList.add(k); });
    this.tick(); setInterval(() => this.tick(), 1000);
    this.render();
  }

  tick() {
    const n = new Date();
    $('#clock-time').innerHTML = `${String(n.getHours()).padStart(2, '0')}<i>:</i>${String(n.getMinutes()).padStart(2, '0')}<small>${String(n.getSeconds()).padStart(2, '0')}</small>`;
    $('#clock-date').textContent = n.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const d = iso(n); if (d !== this.today) { this.today = d; this.render(); }
  }
  render() { this.renderCal(); this.renderSlots(); this.renderEq(); this.renderMine(); this.renderSummary(); if (this.noteId) this.showNote(this.noteId, false); }

  slotPast(date, s) { if (date < this.today) return true; if (date > this.today) return false; return +s.slice(0, 2) <= new Date().getHours() - 1; }

  renderCal() {
    const m = this.month; $('#cal-title').textContent = `${MONTHS[m.getMonth()]} ${m.getFullYear()}`;
    const first = (m.getDay() + 6) % 7; const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    let h = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'].map((d) => `<span class="dow">${d}</span>`).join('');
    for (let i = 0; i < first; i++) h += '<span></span>';
    for (let d = 1; d <= days; d++) {
      const ds = iso(new Date(m.getFullYear(), m.getMonth(), d));
      const taken = SLOTS.filter((s) => this.store.slotOwner(ROOM, ds, s, this.resched)).length;
      const cls = ['day', ds < this.today && 'past', ds === this.today && 'today', ds === this.date && 'sel', taken >= SLOTS.length && 'full'].filter(Boolean).join(' ');
      h += `<button class="${cls}" data-d="${ds}" ${ds < this.today ? 'disabled' : ''} aria-label="${ds}">${d}${taken ? `<i class="load" style="--l:${taken / SLOTS.length}"></i>` : ''}</button>`;
    }
    const g = $('#cal-grid'); g.innerHTML = h;
    g.querySelectorAll('.day:not([disabled])').forEach((b) => b.onclick = () => { this.date = b.dataset.d; this.sel.clear(); this.render(); });
  }

  renderSlots() {
    $('#slot-date').textContent = fmtDay(fromIso(this.date));
    const me = this.email.value.trim().toLowerCase();
    $('#slots').innerHTML = SLOTS.map((s) => {
      const own = this.store.slotOwner(ROOM, this.date, s, this.resched);
      const past = this.slotPast(this.date, s);
      let cls = 'slot', sub = 'wolne';
      if (own) { const mine = me && own.email.toLowerCase() === me; cls += mine ? ' mine' : ' busy'; sub = mine ? 'Twoja' : own.teacher ? 'zajęcia' : 'zajęte'; }
      else if (past) { cls += ' past'; sub = 'minęło'; }
      if (this.sel.has(s)) { cls += ' sel'; sub = 'wybrane'; }
      return `<button class="${cls}" data-s="${s}" ${own || past ? 'disabled' : ''}><b>${s.slice(0, 2)}–${slotEnd(s).slice(0, 2)}</b><small>${sub}</small></button>`;
    }).join('');
    $('#slots').querySelectorAll('.slot:not([disabled])').forEach((b) => b.onclick = () => { const s = b.dataset.s; this.sel.has(s) ? this.sel.delete(s) : this.sel.add(s); this.renderSlots(); this.renderEq(); this.renderSummary(); });
  }

  renderEq() {
    const slots = [...this.sel];
    $('#eq').innerHTML = this.store.warehouse.map((w) => {
      const av = this.store.available(w.id, this.date, slots, this.resched);
      const q = Math.min(this.qty[w.id] || 0, av); this.qty[w.id] = q;
      return `<div class="eq-item ${q ? 'on' : ''}">
        <span class="ico">${ICONS[w.icon] || ICONS.box}</span>
        <span class="eq-txt"><b>${esc(w.name)}</b><small>${esc(w.note)}</small><em class="${av ? '' : 'none'}">${slots.length ? `wolne: ${av} z ${w.stock}` : `w magazynie: ${w.stock}`}</em></span>
        <span class="step"><button data-w="${w.id}" data-k="-1" ${q ? '' : 'disabled'} aria-label="mniej">−</button><output>${q}</output><button data-w="${w.id}" data-k="1" ${q < av ? '' : 'disabled'} aria-label="więcej">+</button></span>
      </div>`;
    }).join('') || '<p class="hint">Magazyn jest pusty — dodaj sprzęt w panelu admina.</p>';
    $('#eq').querySelectorAll('.step button').forEach((b) => b.onclick = () => { const id = b.dataset.w; this.qty[id] = Math.max(0, (this.qty[id] || 0) + +b.dataset.k); this.renderEq(); this.renderSummary(); });
  }

  renderSummary() {
    const parts = [];
    parts.push(`<b>${fmtDay(fromIso(this.date))}</b>`);
    parts.push(this.sel.size ? ranges(this.sel) : '<span class="muted">wybierz godziny</span>');
    const it = itemsText(this.store, this.qty); if (it) parts.push(it);
    $('#summary').innerHTML = (this.resched ? '<span class="chip violet">przekładasz</span>' : '') + parts.join(' · ');
    $('#send').textContent = this.resched ? 'Zapisz nowy termin' : 'Wyślij rezerwację';
    $('#cancel-resched').hidden = !this.resched;
  }

  renderMine() {
    const me = this.email.value.trim().toLowerCase(); const box = $('#mine');
    if (!me) { box.innerHTML = '<p class="hint">Wpisz e-mail na górze, aby zobaczyć swoje rezerwacje.</p>'; return; }
    const list = this.store.bookings.filter((b) => b.email.toLowerCase() === me && b.date >= this.today).sort((a, b) => (a.date + a.slots[0]).localeCompare(b.date + b.slots[0]));
    if (!list.length) { box.innerHTML = '<p class="hint">Brak nadchodzących rezerwacji.</p>'; return; }
    box.innerHTML = list.map((b) => `<div class="bk ${b.id === this.resched ? 'resched' : ''}">
      <div><b>${fmtDay(fromIso(b.date))}</b> · ${ranges(b.slots)}<small>${b.room === ROOM ? 'Studio C' : b.room}${b.items && itemsText(this.store, b.items) ? ' · ' + esc(itemsText(this.store, b.items)) : ''}</small></div>
      <div class="bk-act">${b.room === ROOM ? `<button class="btn tiny" data-r="${b.id}">Przełóż</button>` : ''}<button class="btn tiny ghost" data-x="${b.id}">Usuń</button></div></div>`).join('');
    box.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => this.startResched(b.dataset.r));
    box.querySelectorAll('[data-x]').forEach((b) => b.onclick = () => {
      if (b.dataset.confirm) { this.store.bookings = this.store.bookings.filter((x) => x.id !== b.dataset.x); if (this.resched === b.dataset.x) this.cancelResched(false); this.store.save(); this.toast('Rezerwacja usunięta.'); return; }
      b.dataset.confirm = 1; b.textContent = 'Na pewno?'; b.classList.add('warn'); setTimeout(() => { if (b.isConnected) { delete b.dataset.confirm; b.textContent = 'Usuń'; b.classList.remove('warn'); } }, 3000);
    });
  }

  startResched(id) {
    const b = this.store.bookings.find((x) => x.id === id); if (!b) return;
    this.resched = id; this.date = b.date; const d = fromIso(b.date); this.month = new Date(d.getFullYear(), d.getMonth(), 1);
    this.sel = new Set(b.slots); this.qty = { ...b.items };
    this.render(); this.toast('Wybierz nowy dzień i godziny, potem „Zapisz nowy termin”.');
    document.body.classList.add('show-left');
  }
  cancelResched(r = true) { this.resched = null; this.sel.clear(); this.qty = {}; if (r) this.render(); }

  submit() {
    const name = this.name.value.trim(), email = this.email.value.trim();
    const bad = [];
    if (!name) { this.name.classList.add('err'); bad.push('imię'); }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { this.email.classList.add('err'); bad.push('poprawny e-mail'); }
    if (!this.sel.size) bad.push('godziny');
    if (bad.length) { this.toast(`Uzupełnij: ${bad.join(', ')}.`, 'warn'); return; }
    const slots = [...this.sel].sort();
    if (slots.some((s) => this.store.slotOwner(ROOM, this.date, s, this.resched))) { this.toast('Ktoś właśnie zajął ten termin. Wybierz inny.', 'warn'); this.render(); return; }
    const items = Object.fromEntries(Object.entries(this.qty).filter(([, q]) => q > 0));
    if (this.resched) {
      const b = this.store.bookings.find((x) => x.id === this.resched);
      Object.assign(b, { name, email, date: this.date, slots, items });
      this.toast(`Przełożono na ${fmtDay(fromIso(this.date))}, ${ranges(slots)}.`, 'ok');
      this.resched = null;
    } else {
      this.store.bookings.push({ id: this.store.uid('b'), room: ROOM, name, email, date: this.date, slots, items, created: Date.now() });
      this.toast(`Zarezerwowano Studio C · ${fmtDay(fromIso(this.date))}, ${ranges(slots)}. Potwierdzenie: ${email} (demo — nic nie jest wysyłane).`, 'ok');
    }
    this.sel.clear(); this.qty = {};
    this.store.save();
  }

  // ---------------- notatka sprzętu
  showNote(id, animate = true) {
    const it = this.store.item(id); const el = $('#note');
    if (!it) { this.noteId = id; this.closeNote(); return; }
    this.noteId = id;
    el.innerHTML = `<button class="x" aria-label="Zamknij">✕</button>
      <p class="eyebrow">${esc(it.cat)}</p><h2>${esc(it.name)}</h2><p class="model">${esc(it.model)}</p><p>${esc(it.note)}</p>
      <p class="note-foot"><span class="chip olive">na stałe w Studiu C</span></p>`;
    el.hidden = false; document.body.classList.add('note-open'); if (animate) { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
    $('.x', el).onclick = () => this.closeNote();
    if (animate) this.world.focusItem(id);
  }
  closeNote() { if (!this.noteId) return; this.noteId = null; $('#note').hidden = true; document.body.classList.remove('note-open'); this.world.unfocus(); }
}
