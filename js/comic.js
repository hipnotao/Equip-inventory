// Equip demo — subtelny, interaktywny komiks-reklama
const INK = '#1d2324';

// prosta postać: x, y = stopy; acc: headphones | glasses | badge | bag
function person(x, y, acc = '', s = 1) {
  const h = `<g class="ink-g" transform="translate(${x} ${y}) scale(${s})">
    <path class="ink" d="M-22 0 C-22 -38 -16 -52 0 -52 C16 -52 22 -38 22 0"/>
    <circle class="ink fillw" cx="0" cy="-68" r="15"/>
    <path class="ink" d="M-5 -66 h1 M5 -66 h1"/><path class="ink" d="M-4 -60 q4 3 8 0"/>
    ${acc === 'headphones' ? '<path class="ink" d="M-17 -68 a17 17 0 0 1 34 0"/><rect class="ink fillo" x="-21" y="-72" width="7" height="12" rx="3"/><rect class="ink fillo" x="14" y="-72" width="7" height="12" rx="3"/>' : ''}
    ${acc === 'glasses' ? '<circle class="ink" cx="-6" cy="-67" r="5"/><circle class="ink" cx="6" cy="-67" r="5"/><path class="ink" d="M-1 -67 h2"/>' : ''}
    ${acc === 'badge' ? '<rect class="ink fillv" x="4" y="-40" width="14" height="9" rx="2"/>' : ''}
    ${acc === 'bag' ? '<path class="ink" d="M-20 -44 L14 -10"/><rect class="ink fillr" x="8" y="-16" width="16" height="13" rx="3"/>' : ''}
  </g>`;
  return h;
}
const tag = (x, y, t, c = 'fillo') => `<g class="tagg"><rect class="ink ${c}" x="${x}" y="${y}" width="${t.length * 7.4 + 16}" height="20" rx="4"/><text x="${x + 8}" y="${y + 14}" class="tx mono">${t}</text></g>`;
const bubble = (x, y, w, t) => `<g class="bub"><path class="ink fillw" d="M${x} ${y} h${w} a6 6 0 0 1 6 6 v20 a6 6 0 0 1 -6 6 h${-(w - 30)} l-14 12 l2 -12 h-18 a6 6 0 0 1 -6 -6 v-20 a6 6 0 0 1 6 -6z"/><text x="${x + 6}" y="${y + 21}" class="tx">${t}</text></g>`;

const PANELS = [
  { role: 'Uczeń', cap: 'Wolne sale świecą na oliwkowo. Jeden klik i jesteś w środku.', svg: () => `
    ${tag(14, 14, 'UCZEŃ')}
    ${person(70, 200, 'bag')}
    <g class="phone"><rect class="ink fillw" x="150" y="40" width="110" height="160" rx="14"/>
      <rect class="ink fillo2" x="166" y="66" width="34" height="30"/><rect class="ink fillr2" x="204" y="66" width="40" height="30"/>
      <rect class="ink fillo2 target" x="166" y="100" width="34" height="40"/><rect class="ink fillg" x="204" y="100" width="40" height="40"/>
      <rect class="ink fillr2" x="166" y="144" width="34" height="30"/><rect class="ink fillo2" x="204" y="144" width="40" height="30"/>
      <text x="171" y="124" class="tx mono sm">STC</text></g>
    <circle class="tap" cx="183" cy="120" r="10"/>
    <path class="ink hand" d="M96 150 C120 140 150 130 176 122"/>` },
  { role: 'Uczeń', cap: 'Termin i mikrofon z magazynu — bez maili i telefonów.', svg: () => `
    ${tag(14, 14, 'UCZEŃ')}
    <g>${Array.from({ length: 21 }, (_, i) => `<rect class="ink ${i === 9 ? 'fillo2 pick' : i % 5 === 2 ? 'fillr2' : 'fillw'}" x="${24 + (i % 7) * 28}" y="${52 + Math.floor(i / 7) * 28}" width="24" height="24" rx="3"/>`).join('')}</g>
    <text x="24" y="150" class="tx mono sm">10:00–12:00 · Studio C</text>
    <g class="mic" transform="translate(250 70)"><rect class="ink fillw" x="-14" y="0" width="28" height="44" rx="14"/><path class="ink" d="M-20 34 a20 20 0 0 0 40 0 M0 54 v16 M-12 72 h24"/></g>
    <g class="plus"><circle class="ink fillo" cx="285" cy="64" r="13"/><text x="277" y="69" class="tx mono">+1</text></g>
    ${person(110, 214, '', .55)}` },
  { role: 'Słuchacz', cap: 'Plany się zmieniły? „Przełóż” — i po sprawie.', svg: () => `
    ${tag(14, 14, 'SŁUCHACZ')}
    ${person(80, 205, 'headphones')}
    ${bubble(120, 40, 118, 'Wysłane ✓')}
    <g class="env"><rect class="ink fillw" x="200" y="110" width="56" height="38" rx="4"/><path class="ink" d="M200 112 l28 20 l28 -20"/></g>
    <g class="btnp"><rect class="ink fillv" x="168" y="168" width="96" height="28" rx="8"/><text x="186" y="187" class="tx mono">Przełóż</text></g>` },
  { role: 'Nauczyciel', cap: 'Zajęcia blokują salę automatycznie. Studenci widzą to od razu.', svg: () => `
    ${tag(14, 14, 'NAUCZYCIEL', 'fillr')}
    ${person(64, 208, 'glasses')}
    <rect class="ink fillw" x="112" y="40" width="190" height="130" rx="6"/>
    ${Array.from({ length: 5 }, (_, i) => `<path class="ink thin" d="M${112 + i * 38} 40 v130"/>`).join('')}
    <text x="120" y="58" class="tx mono sm">Pn  Wt  Śr  Cz  Pt</text>
    <rect class="ink fillr2" x="116" y="70" width="30" height="34" rx="3"/><rect class="ink fillr2" x="192" y="110" width="30" height="34" rx="3"/>
    <rect class="ink fillr2 drag" x="230" y="70" width="30" height="34" rx="3"/>
    <text x="118" y="190" class="tx mono sm">Sound Design · Studio C</text>` },
  { role: 'Admin', cap: 'Stan magazynu i opisy sprzętu — edytowane na żywo.', svg: () => `
    ${tag(14, 14, 'ADMIN', 'fillv')}
    ${person(64, 208, 'badge')}
    <rect class="ink fillw" x="118" y="40" width="184" height="140" rx="8"/>
    ${['Orpheus', 'SM58', 'Gramofon', 'Pop filtr'].map((t, i) => `<text x="132" y="${70 + i * 28}" class="tx sm">${t}</text><path class="ink thin" d="M128 ${78 + i * 28} h160"/>`).join('')}
    <text x="266" y="70" class="tx mono sm">2</text>
    <g class="count"><text x="266" y="98" class="tx mono sm a">4</text><text x="266" y="98" class="tx mono sm b">5</text></g>
    <text x="266" y="126" class="tx mono sm">1</text><text x="266" y="154" class="tx mono sm">3</text>
    <path class="ink pen" d="M240 112 l18 -18 l6 6 l-18 18 l-8 2z"/>` },
  { role: 'Equip', cap: 'Sala, termin, sprzęt. Trzy kliknięcia.', final: true, svg: () => `
    <rect class="ink fillo2" x="98" y="58" width="22" height="22" rx="3"/>
    <text x="128" y="78" class="tx logo">equip</text>
    <text x="70" y="112" class="tx mono sm">rezerwacje sal · sprzęt · kalendarz</text>
    <path class="ink thin" d="M70 124 h180"/>
    <rect class="ink fillo2" x="70" y="138" width="40" height="18" rx="3"/><rect class="ink fillr2" x="116" y="138" width="40" height="18" rx="3"/><rect class="ink fillv" x="162" y="138" width="40" height="18" rx="3"/><rect class="ink fillw" x="208" y="138" width="40" height="18" rx="3"/>` },
];

export class Comic {
  constructor(go) {
    this.go = go; this.i = 0; this.el = document.querySelector('#comic');
    this.el.innerHTML = `<div class="comic-in">
      <header class="c-head"><div><p class="eyebrow">Reklama · Equip w praktyce</p><h2>Jak to działa — dla każdego</h2></div>
        <div class="c-nav"><button class="btn tiny ghost" data-prev aria-label="Poprzedni kadr">←</button><span class="dots">${PANELS.map((_, i) => `<i data-i="${i}"></i>`).join('')}</span><button class="btn tiny ghost" data-next aria-label="Następny kadr">→</button><button class="x" data-close aria-label="Zamknij">✕</button></div></header>
      <div class="page">${PANELS.map((p, i) => `<figure class="panel-c ${p.final ? 'final' : ''}" data-i="${i}">
        <svg viewBox="0 0 320 220" role="img" aria-label="${p.role}: ${p.cap}">${p.svg()}</svg>
        <figcaption><b>${p.role}</b> ${p.cap}</figcaption>
        ${p.final ? '<div class="cta"><button class="btn primary" data-go="studio">Wejdź do Studia C</button><button class="btn ghost" data-go="map">Mapa sal</button></div>' : ''}
      </figure>`).join('')}</div>
      <p class="hint c-hint">Kliknij kadr, żeby go odtworzyć · strzałki ← → przewijają</p></div>`;
    this.panels = [...this.el.querySelectorAll('.panel-c')];
    // przygotuj „rysowanie” konturów
    this.el.querySelectorAll('.ink').forEach((p) => { try { const L = Math.ceil(p.getTotalLength?.() || 300); p.style.setProperty('--len', L); } catch { p.style.setProperty('--len', 300); } });
    this.panels.forEach((p, i) => {
      p.addEventListener('click', (e) => { if (e.target.closest('button')) return; this.show(i, true); });
      p.addEventListener('pointermove', (e) => { const r = p.getBoundingClientRect(); p.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5) * -4 + 'deg'); p.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 4 + 'deg'); });
      p.addEventListener('pointerleave', () => { p.style.setProperty('--rx', '0deg'); p.style.setProperty('--ry', '0deg'); });
    });
    this.el.querySelector('[data-prev]').onclick = () => this.show(Math.max(0, this.i - 1), true);
    this.el.querySelector('[data-next]').onclick = () => this.show(Math.min(PANELS.length - 1, this.i + 1), true);
    this.el.querySelectorAll('.dots i').forEach((d) => d.onclick = () => this.show(+d.dataset.i, true));
    this.el.querySelector('[data-close]').onclick = () => this.close();
    addEventListener('keydown', (e) => {
      if (!this.el.classList.contains('open')) return;
      if (e.key === 'ArrowRight') this.show(Math.min(PANELS.length - 1, this.i + 1), true);
      if (e.key === 'ArrowLeft') this.show(Math.max(0, this.i - 1), true);
      if (e.key === 'Escape') this.close();
    });
  }
  open() {
    this.el.classList.add('open'); document.body.classList.add('comic-open');
    this.panels.forEach((p) => p.classList.remove('drawn', 'cur', 'play'));
    clearTimeout(this.auto); this.i = 0; this.userDriven = false;
    // kadry rysują się po kolei, potem pętla po bieżącym
    this.panels.forEach((p, i) => setTimeout(() => p.classList.add('drawn'), 250 + i * 380));
    setTimeout(() => this.show(0), 600);
  }
  close() { this.el.classList.remove('open'); document.body.classList.remove('comic-open'); clearTimeout(this.auto); }
  show(i, user = false) {
    if (user) this.userDriven = true;
    this.i = i;
    this.panels.forEach((p, k) => { p.classList.toggle('cur', k === i); p.classList.remove('play'); });
    const p = this.panels[i]; p.classList.add('drawn'); void p.offsetWidth; p.classList.add('play');
    this.el.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k === i));
    clearTimeout(this.auto);
    if (!this.userDriven && i < PANELS.length - 1) this.auto = setTimeout(() => this.show(i + 1), 3600);
  }
}
export { INK };
