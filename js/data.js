// Equip demo — dane i zapis stanu (localStorage)

export const SLOTS = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00'];
export const slotEnd = (s) => String(+s.slice(0, 2) + 2).padStart(2, '0') + ':00';

const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

// ---------------------------------------------------------------------------
// Rzut budynku przepisany z kartki w kratkę.
// Prostokąty w pikselach zdjęcia [x0, y0, x1, y1]; skala: 50 px = 1 jednostka.
// door / win: strona ściany (N, S, E, W) i pozycja wzdłuż niej (0–1).
// ---------------------------------------------------------------------------
const PX = 50, OX = 690, OZ = 610;
const rect = ([x0, y0, x1, y1]) => ({
  x: ((x0 + x1) / 2 - OX) / PX, z: ((y0 + y1) / 2 - OZ) / PX,
  w: (x1 - x0) / PX, d: (y1 - y0) / PX,
});

export const ROOMS = [
  { id: 'STB', name: 'Studio B', tag: 'STB', px: [295, 200, 430, 318], busy: true, door: ['E', .5] },
  { id: 'STA', name: 'Studio A', tag: 'STA', px: [537, 170, 683, 308], door: ['W', .45] },
  { id: 'LR', name: 'Live Room', tag: 'LR', px: [683, 165, 1078, 290], door: ['S', .3] },
  { id: 'ISO', name: 'Izolatka', tag: 'ISO', px: [860, 290, 1082, 368], door: ['W', .5] },
  { id: 'SK', name: 'Sala Komputerowa', tag: 'SK', px: [860, 368, 1085, 575], door: ['W', .4] },
  { id: 'STD', name: 'Studio D', tag: 'STD', px: [865, 575, 1060, 710], busy: true, door: ['W', .45] },
  { id: 'PM4', name: 'Pracownia 4', tag: 'PM4', px: [545, 425, 730, 500], busy: true, door: ['E', .5] },
  { id: 'STC', name: 'Studio C', tag: 'STC', px: [545, 500, 730, 625], demo: true, door: ['E', .55] },
  { id: 'PM3', name: 'Pracownia 3', tag: 'PM3', px: [545, 625, 735, 715], door: ['E', .5] },
  { id: 'PM1', name: 'Pracownia 1', tag: 'PM1', px: [545, 895, 735, 1005], door: ['E', .5], win: ['W', .5] },
  { id: 'PM2', name: 'Pracownia 2', tag: 'PM2', px: [875, 880, 1075, 1000], door: ['W', .5], win: ['E', .5] },
  { id: 'WYK1', name: 'Sala wykładowa', tag: 'WYK', px: [545, 715, 735, 895], lecture: true, door: ['E', .5] },
  { id: 'WYK2', name: 'Sala wykładowa', tag: 'WYK', px: [870, 710, 1060, 880], lecture: true, door: ['W', .5] },
  { id: 'ZAP', name: 'Zaplecze', tag: '', px: [537, 110, 690, 170], neutral: true, win: ['S', .5] },
].map((r) => ({ ...r, ...rect(r.px) }));

// Korytarze (posadzka) i okna korytarzy
export const CORRIDORS = [
  { px: [430, 190, 540, 435], win: ['S', .5] },      // hol przy STB / STA
  { px: [540, 308, 735, 425] },                      // korytarz poziomy
  { px: [735, 290, 860, 1000] },                     // korytarz główny
  { px: [735, 1000, 880, 1115], win: ['S', .5], entrance: true }, // wejście
].map((c) => ({ ...c, ...rect(c.px) }));

// Ścieżka strzałek z kartki: od wejścia do STB
export const ROUTE = [[808, 1100], [808, 380], [770, 365], [600, 365], [480, 365], [480, 260]]
  .map(([x, y]) => [(x - OX) / PX, (y - OZ) / PX]);

// ---------------------------------------------------------------------------
// Sprzęt na stałe w Studiu C (edytowalny przez admina)
// ---------------------------------------------------------------------------
const DEFAULT_ITEMS = [
  { id: 'imac', name: 'iMac', model: 'Apple iMac M1 · 32 GB · 2020', cat: 'Komputer', note: 'Główna stacja robocza Studia C. Logic Pro, Ableton Live i Reaper — gotowe do pracy po zalogowaniu.' },
  { id: 'eve', name: 'Monitory Eve Audio', model: 'Eve Audio SC307 (para)', cat: 'Odsłuch', note: 'Trójdrożne aktywne monitory bliskiego pola z tweeterem wstęgowym AMT. Głośność ustawiaj pokrętłem na froncie.' },
  { id: 'apollo', name: 'Interfejs audio', model: 'Universal Audio Apollo Quad', cat: 'Interfejs', note: 'Interfejs z preampami Unison i 4 rdzeniami DSP do wtyczek UAD w czasie rzeczywistym.' },
  { id: 'satellite', name: 'Akcelerator DSP', model: 'UAD-2 Satellite', cat: 'DSP', note: 'Dodatkowa moc obliczeniowa dla wtyczek UAD. Podłączony do iMaca.' },
  { id: 'focusrite', name: 'Interfejs (rozszerzenie)', model: 'Focusrite Scarlett 18i20', cat: 'Interfejs', note: '18 wejść / 20 wyjść, 8 przedwzmacniaczy. Rozszerza liczbę wejść przy nagraniach wielośladowych.' },
  { id: 'keylab', name: 'Klawiatura sterująca', model: 'Arturia KeyLab 49', cat: 'Kontroler MIDI', note: '49 klawiszy, pady, enkodery i suwaki. Mapuje się automatycznie w Logic i Ableton.' },
  { id: 'midisport', name: 'Interfejs MIDI', model: 'M-Audio MIDISPORT 4x4', cat: 'MIDI', note: '4 wejścia i 4 wyjścia MIDI przez USB — łączy syntezatory sprzętowe z komputerem.' },
  { id: 'matrixbrute', name: 'Syntezator analogowy', model: 'Arturia MatrixBrute', cat: 'Syntezator', note: 'Analogowy potwór z matrycą 64 przycisków do modulacji i sekwencera. Serce sound designu w Studiu C.' },
  { id: 'korg', name: 'Syntezator polifoniczny', model: 'Korg minilogue xd', cat: 'Syntezator', note: 'Czterogłosowy syntezator analogowy z cyfrowym oscylatorem multi-engine i sekwencerem.' },
  { id: 'bluemarvin', name: 'Blue Marvin', model: 'Blue Marvin', cat: 'Studio', note: 'Pozycja z listy wyposażenia Studia C. Opis uzupełnia administrator.' },
  { id: 'neutrik', name: 'Krosownica', model: 'Neutrik — patchbay 48 punktów', cat: 'Okablowanie', note: 'Wszystkie wejścia i wyjścia studia w jednym miejscu. Przepinasz z przodu, bez grzebania za sprzętem.' },
  { id: 'xdj', name: 'System DJ', model: 'Pioneer DJ XDJ-RX3', cat: 'DJ', note: 'Dwukanałowy system all-in-one z 10,1" ekranem dotykowym. Stoi na osobnym stole.' },
];

// Magazyn — sprzęt dobierany do rezerwacji (panel EQ)
const DEFAULT_WAREHOUSE = [
  { id: 'orpheus', name: 'Sontronics Orpheus', icon: 'condenser', stock: 2, note: 'Mikrofon pojemnościowy, wielkomembranowy' },
  { id: 'sm58', name: 'Shure SM58', icon: 'dynamic', stock: 4, note: 'Mikrofon dynamiczny — wokal, próby' },
  { id: 'turntable', name: 'Gramofon', icon: 'turntable', stock: 1, note: 'Gramofon z napędem bezpośrednim' },
  { id: 'guitar', name: 'Gitara elektryczna', icon: 'guitar', stock: 2, note: 'Z kablem i paskiem' },
  { id: 'popfilter', name: 'Pop filtr', icon: 'popfilter', stock: 3, note: 'Na gęsiej szyi, do statywu' },
];

export const ICONS = {
  condenser: '<svg viewBox="0 0 40 40"><rect x="13" y="4" width="14" height="20" rx="7"/><path d="M15 10h10M15 14h10M15 18h10"/><path d="M10 18a10 10 0 0 0 20 0M20 28v6M14 35h12"/></svg>',
  dynamic: '<svg viewBox="0 0 40 40"><circle cx="20" cy="11" r="7"/><path d="M15 15l3 19h4l3-19"/><path d="M15 9.5h10M15 12.5h10"/></svg>',
  turntable: '<svg viewBox="0 0 40 40"><rect x="4" y="8" width="32" height="24" rx="3"/><circle cx="17" cy="20" r="8"/><circle cx="17" cy="20" r="1.5"/><path d="M31 11v10l-6 5"/></svg>',
  guitar: '<svg viewBox="0 0 40 40"><path d="M23 17l9-9 3 3-9 9"/><path d="M33 7l2-2"/><path d="M21 15c-4-2-9 0-10 4-4 0-7 3-6 8s6 8 11 7 7-4 6-7c3-1 5-6 3-10z"/><circle cx="15" cy="25" r="2.5"/></svg>',
  popfilter: '<svg viewBox="0 0 40 40"><circle cx="16" cy="16" r="11"/><path d="M8 12h16M6 16h20M8 20h16M11 8h10M11 24h10"/><path d="M27 21c5 3 6 8 5 15"/></svg>',
  headphones: '<svg viewBox="0 0 40 40"><path d="M7 24v-4a13 13 0 0 1 26 0v4"/><rect x="5" y="23" width="7" height="11" rx="2"/><rect x="28" y="23" width="7" height="11" rx="2"/></svg>',
  cable: '<svg viewBox="0 0 40 40"><path d="M6 30c8 0 6-18 14-18s6 18 14 18"/><rect x="3" y="27" width="6" height="6" rx="1"/><rect x="31" y="27" width="6" height="6" rx="1"/></svg>',
  stand: '<svg viewBox="0 0 40 40"><path d="M20 6v22M20 28l-10 8M20 28l10 8M20 28v8M20 8l10-4"/></svg>',
  box: '<svg viewBox="0 0 40 40"><path d="M6 13l14-7 14 7v15l-14 7-14-7z"/><path d="M6 13l14 7 14-7M20 20v15"/></svg>',
};
export const ICON_LABELS = { condenser: 'Mikrofon pojemnościowy', dynamic: 'Mikrofon dynamiczny', turntable: 'Gramofon', guitar: 'Gitara', popfilter: 'Pop filtr', headphones: 'Słuchawki', cable: 'Kabel', stand: 'Statyw', box: 'Inne' };

function seedBookings() {
  const t = new Date();
  const day = (n) => { const d = new Date(t); d.setDate(d.getDate() + n); return iso(d); };
  return [
    { id: 'seed1', room: 'STC', name: 'Paweł P. — Sound Design', email: 'kadra@equip.demo', teacher: true, date: day(0), slots: ['10:00', '12:00'], items: {} },
    { id: 'seed2', room: 'STC', name: 'Ola', email: 'ola@przyklad.pl', date: day(0), slots: ['16:00'], items: { sm58: 2, popfilter: 1 } },
    { id: 'seed3', room: 'STC', name: 'Paweł L. — Muzyka w mediach', email: 'kadra@equip.demo', teacher: true, date: day(1), slots: ['12:00', '14:00'], items: {} },
    { id: 'seed4', room: 'STC', name: 'Kuba', email: 'kuba@przyklad.pl', date: day(2), slots: ['08:00'], items: { orpheus: 1 } },
    { id: 'seed5', room: 'STA', name: 'Zespół — nagranie', email: 'band@przyklad.pl', date: day(1), slots: ['16:00', '18:00'], items: { sm58: 3, orpheus: 1 } },
    { id: 'seed6', room: 'LR', name: 'Próba', email: 'proba@przyklad.pl', date: day(0), slots: ['18:00'], items: { guitar: 2, sm58: 1 } },
  ];
}

const KEY = 'equip-demo-v1';
const mem = {};
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return mem[k] ?? null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { mem[k] = v; } },
};
export const prefs = {
  get: (k, d = '') => ls.get('equip-pref-' + k) ?? d,
  set: (k, v) => ls.set('equip-pref-' + k, v),
};

export class Store extends EventTarget {
  constructor() { super(); this.load(); }
  load() {
    try {
      const s = JSON.parse(ls.get(KEY));
      if (s && s.v === 1) { this.items = s.items; this.warehouse = s.warehouse; this.bookings = s.bookings; return; }
    } catch { /* świeży start */ }
    this.reset(false);
  }
  reset(emit = true) {
    this.items = structuredClone(DEFAULT_ITEMS);
    this.warehouse = structuredClone(DEFAULT_WAREHOUSE);
    this.bookings = seedBookings();
    this.save(emit);
  }
  save(emit = true) {
    ls.set(KEY, JSON.stringify({ v: 1, items: this.items, warehouse: this.warehouse, bookings: this.bookings }));
    if (emit) this.dispatchEvent(new Event('change'));
  }
  uid(p = 'x') { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  item(id) { return this.items.find((i) => i.id === id); }
  ware(id) { return this.warehouse.find((w) => w.id === id); }

  // Kto zajmuje slot w danej sali
  slotOwner(room, date, slot, exceptId) {
    return this.bookings.find((b) => b.room === room && b.date === date && b.id !== exceptId && b.slots.includes(slot));
  }
  // Ile sztuk sprzętu z magazynu jest wolnych we wszystkich wybranych slotach (wszystkie sale)
  available(wid, date, slots, exceptId) {
    const w = this.ware(wid); if (!w) return 0;
    if (!date || !slots.length) return w.stock;
    let used = 0;
    for (const s of slots) {
      let u = 0;
      for (const b of this.bookings) if (b.id !== exceptId && b.date === date && b.slots.includes(s)) u += b.items?.[wid] || 0;
      used = Math.max(used, u);
    }
    return Math.max(0, w.stock - used);
  }
}
