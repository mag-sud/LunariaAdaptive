# Lunaria Adaptive: aplikacja internetowa (PWA)

Pliki są statyczne: wystarczy je udostępnić pod adresem https. Nie ma serwera ani bazy danych.

## Uruchomienie lokalne

```
cd web
python -m http.server 8000
```

Otwórz `http://localhost:8000`. Tryb offline i instalacja na ekranie głównym działają przez https albo `localhost`.

## Testy

```
node tests/model.test.js
```

## Publikacja za darmo na GitHub Pages

1. Wypchnij repozytorium na GitHuba.
2. Ustawienia repozytorium, zakładka Pages: źródło „GitHub Actions” (albo gałąź z folderem `web`, jeśli wolisz prościej, przez skopiowanie `web/` do `docs/`).
3. Aplikacja będzie pod adresem `https://<login>.github.io/LunariaAdaptive/`.

## Aktualizacje

Po zmianie któregokolwiek pliku aplikacji podbij `VERSION` w `sw.js` (np. `lunaria-v2`), inaczej telefony zostaną przy starej wersji z pamięci podręcznej.

## Ikona na ekranie głównym

- iPhone (Safari): Udostępnij, potem „Do ekranu początkowego”.
- Android (Chrome): menu, potem „Zainstaluj aplikację” albo „Dodaj do ekranu głównego”.

## Pliki

| Plik | Rola |
|---|---|
| `model.js` | model adaptacyjny (port `ProfilAdaptacyjny` z C++) |
| `data.js` | dane użytkowniczki zapisane na urządzeniu, kopia zapasowa |
| `scenarios.js` | dane demonstracyjne |
| `app.js`, `index.html` | interfejs: koło, lodówka, Moje dane |
| `sw.js`, `manifest.webmanifest` | tryb offline i instalacja |
| `fonts/` | czcionki Figtree i Syne (licencja OFL) |
