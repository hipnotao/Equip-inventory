# Equip — demo systemu rezerwacji sal i sprzętu

Interaktywne demo dla szkoły muzycznej: obracana mapa 3D budynku (z rzutu na kartce w kratkę), wejście do **Studia C** z klikalnym sprzętem, kalendarz rezerwacji, wybór sprzętu z magazynu (EQ), panel admina i komiks-reklama.

## Uruchomienie

Strona statyczna — wystarczy dowolny serwer plików:

```bash
python3 -m http.server 8000
```

i otwórz http://localhost:8000. (Bezpośrednie otwarcie `index.html` z dysku nie zadziała, bo moduły JS wymagają serwera.)

## Co jest w środku

- **Mapa** — sale: oliwkowe = wolne, pomarańczowe = zajęte (STB, PM4, STD), kreskowane = sale wykładowe. Przerywana linia to droga od wejścia z kartki.
- **Studio C** — sprzęt wymodelowany na podstawie zdjęcia studia. Kliknięcie: notatka + obrót elementu.
- **Rezerwacje** — imię i e-mail na górze, kalendarz z zegarem po lewej, EQ po prawej, „Wyślij”, potem „Przełóż” / „Usuń”.
- **Admin** — edycja sprzętu Studia C, magazynu EQ i rezerwacji (tryb demo, bez logowania).
- **Jak to działa** — komiks dla ucznia, słuchacza, nauczyciela i admina.

Dane zapisują się w `localStorage` przeglądarki. „Przywróć dane demo” w panelu admina czyści zmiany.

## Pliki

- `js/data.js` — rzut budynku, sprzęt, magazyn, zapis stanu
- `js/world.js` — scena 3D (three.js), mapa, Studio C, przejścia
- `js/ui.js` — kalendarz, zegar, EQ, rezerwacje, notatki
- `js/admin.js`, `js/comic.js`, `js/main.js`
- `vendor/three` — three.js r187 (licencja MIT)
