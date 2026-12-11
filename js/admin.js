// Equip demo — panel administratora (Studio C, magazyn EQ, rezerwacje)
import { ICONS, ICON_LABELS, fromIso } from './data.js';
import { ranges, itemsText } from './ui.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export class Admin {
  constructor(store, toast, hooks) {
    this.store = store; this.toast = toast; this.hooks = hooks; this.tab = 'studio';
    this.el = document.querySelector('#admin');
    this.el.addEventListener('click', (e) => { if (e.target === this.el) this.close(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.el.classList.contains('open')) this.close(); });
  }
  open(tab) { if (tab) this.tab = tab; this.render(); this.el.classList.add('open'); document.body.classList.add('modal-open'); }
  close() { this.el.classList.remove('open'); document.body.classList.remove('modal-open'); }

  render() {
    const t = this.tab;
    this.el.innerHTML = `<div class="modal-box card" role="dialog" aria-label="Panel administratora">
      <header class="m-head"><div><p class="eyebrow">Panel administratora · tryb demo, bez logowania</p><h2>Equip · Admin</h2></div><button class="x" data-close aria-label="Zamknij">✕</button></header>
      <nav class="tabs">
        <button data-tab="studio" class="${t === 'studio' ? 'on' : ''}">Studio C <small>${this.store.items.length}</small></button>
        <button data-tab="ware" class="${t === 'ware' ? 'on' : ''}">Magazyn EQ <small>${this.store.warehouse.length}</small></button>
        <button data-tab="book" class="${t === 'book' ? 'on' : ''}">Rezerwacje <small>${this.store.bookings.length}</small></button>
      </nav>
      <div class="m-body">${t === 'studio' ? this.studio() : t === 'ware' ? this.ware() : this.book()}</div>
      <footer class="m-foot"><span class="hint">Zmiany zapisują się od razu w tej przeglądarce.</span><button class="btn ghost tiny" data-reset>Przywróć dane demo</button></footer>
    </div>`;
    const $$ = (s) => this.el.querySelectorAll(s);
    this.el.querySelector('[data-close]').onclick = () => this.close();
    $$('[data-tab]').forEach((b) => b.onclick = () => { this.tab = b.dataset.tab; this.render(); });
    this.el.querySelector('[data-reset]').onclick = (e) => this.confirm(e.currentTarget, () => { this.store.reset(); this.render(); this.toast('Przywrócono dane demo.'); });

    // pola edycji — zapis przy każdej zmianie
    $$('[data-f]').forEach((inp) => inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => {
      const [kind, id, field] = inp.dataset.f.split(':');
      const list = kind === 'i' ? this.store.items : this.store.warehouse;
      const obj = list.find((x) => x.id === id); if (!obj) return;
      obj[field] = field === 'stock' ? Math.max(0, parseInt(inp.value || '0', 10)) : inp.value;
      if (field === 'icon') inp.closest('.row').querySelector('.ico').innerHTML = ICONS[inp.value];
      clearTimeout(this.saveT); this.saveT = setTimeout(() => this.store.save(), 250);
    }));
    $$('[data-del]').forEach((b) => b.onclick = () => this.confirm(b, () => {
      const [kind, id] = b.dataset.del.split(':');
      if (kind === 'i') this.store.items = this.store.items.filter((x) => x.id !== id);
      if (kind === 'w') this.store.warehouse = this.store.warehouse.filter((x) => x.id !== id);
      if (kind === 'b') this.store.bookings = this.store.bookings.filter((x) => x.id !== id);
      this.store.save(); this.render();
    }));
    $$('[data-show]').forEach((b) => b.onclick = () => { this.close(); this.hooks.showItem(b.dataset.show); });
    this.el.querySelector('[data-add]')?.addEventListener('click', () => {
      if (this.tab === 'studio') this.store.items.push({ id: this.store.uid('i'), name: 'Nowy sprzęt', model: '', cat: 'Inne', note: '' });
      else this.store.warehouse.push({ id: this.store.uid('w'), name: 'Nowa pozycja', icon: 'box', stock: 1, note: '' });
      this.store.save(); this.render();
      const rows = this.el.querySelectorAll('.row'); rows[rows.length - 1]?.querySelector('input')?.select();
    });
  }
  confirm(btn, fn) {
    if (btn.dataset.sure) { fn(); return; }
    const t = btn.textContent; btn.dataset.sure = 1; btn.textContent = 'Na pewno?'; btn.classList.add('warn');
    setTimeout(() => { if (btn.isConnected) { delete btn.dataset.sure; btn.textContent = t; btn.classList.remove('warn'); } }, 3000);
  }

  studio() {
    return `<p class="hint">Sprzęt na stałe w Studiu C. Nazwa, model i notatka pojawiają się po kliknięciu sprzętu w 3D. Nowe pozycje trafiają na półkę przy lewej ścianie.</p>
      <div class="rows">${this.store.items.map((i) => `<div class="row">
        <label><span>Nazwa</span><input data-f="i:${i.id}:name" value="${esc(i.name)}"></label>
        <label><span>Model</span><input data-f="i:${i.id}:model" value="${esc(i.model)}"></label>
        <label class="narrow"><span>Kategoria</span><input data-f="i:${i.id}:cat" value="${esc(i.cat)}"></label>
        <label class="wide"><span>Notatka</span><textarea rows="2" data-f="i:${i.id}:note">${esc(i.note)}</textarea></label>
        <div class="row-act"><button class="btn tiny" data-show="${i.id}">Pokaż w 3D</button><button class="btn tiny ghost" data-del="i:${i.id}">Usuń</button></div>
      </div>`).join('')}</div>
      <button class="btn primary" data-add>+ Dodaj sprzęt do Studia C</button>`;
  }
  ware() {
    const opts = (cur) => Object.keys(ICONS).map((k) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${ICON_LABELS[k]}</option>`).join('');
    return `<p class="hint">Sprzęt wydawany do rezerwacji (panel EQ po prawej). Stan magazynu ogranicza, ile sztuk można zarezerwować w tych samych godzinach.</p>
      <div class="rows">${this.store.warehouse.map((w) => `<div class="row ware">
        <span class="ico">${ICONS[w.icon] || ICONS.box}</span>
        <label class="narrow"><span>Ikona</span><select data-f="w:${w.id}:icon">${opts(w.icon)}</select></label>
        <label><span>Nazwa</span><input data-f="w:${w.id}:name" value="${esc(w.name)}"></label>
        <label class="num"><span>Stan</span><input type="number" min="0" data-f="w:${w.id}:stock" value="${w.stock}"></label>
        <label class="wide"><span>Opis</span><input data-f="w:${w.id}:note" value="${esc(w.note)}"></label>
        <div class="row-act"><button class="btn tiny ghost" data-del="w:${w.id}">Usuń</button></div>
      </div>`).join('')}</div>
      <button class="btn primary" data-add>+ Dodaj pozycję do magazynu</button>`;
  }
  book() {
    const list = [...this.store.bookings].sort((a, b) => (a.date + a.slots[0]).localeCompare(b.date + b.slots[0]));
    if (!list.length) return '<p class="hint">Brak rezerwacji.</p>';
    return `<div class="rows">${list.map((b) => `<div class="row book">
      <div><b>${fromIso(b.date).toLocaleDateString('pl-PL', { weekday: 'short', day: 'numeric', month: 'short' })}</b> · ${ranges(b.slots)} · <span class="chip ${b.room === 'STC' ? 'olive' : ''}">${b.room === 'STC' ? 'Studio C' : b.room}</span>${b.teacher ? ' <span class="chip orange">zajęcia</span>' : ''}
        <small>${esc(b.name)} · ${esc(b.email)}${itemsText(this.store, b.items) ? ' · ' + esc(itemsText(this.store, b.items)) : ''}</small></div>
      <div class="row-act"><button class="btn tiny ghost" data-del="b:${b.id}">Usuń</button></div></div>`).join('')}</div>`;
  }
}
