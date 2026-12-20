# Zasady projektu Lunaria Adaptive

## Zasada nadrzędna: adaptacyjność

Z tego pomysłu narodziła się cała aplikacja. Każdy organizm jest inny, więc:

- **Żadnych stałych długości cyklu** (np. 28 dni).
- **Żadnych stałych dni faz** (np. owulacja w dniach 10–14 albo 14–16).
- **Żadnych „uniwersalnych” norm** stresu, energii czy proporcji faz.

Długość cyklu, koniec menstruacji, okno owulacji i norma stresu są **zawsze liczone z historii konkretnej użytkowniczki**: z dat początków cykli i z jej dziennika.

### Co robimy, gdy danych jest za mało

Model **nie zgaduje**. Pole, którego nie umie jeszcze wyliczyć, ma wartość „nieznane”:

- Bez żadnych danych koło jest neutralne i mówi „uczę się Twojego rytmu”.
- Fazy pojawiają się dopiero, gdy wynikają z jej wpisów (np. menstruacja z krwawienia).
- Pełne granice faz pojawiają się po pierwszym zakończonym cyklu z wpisami.

### Dotyczy to też wszystkiego dookoła

- **Widok lodówki** dla domowników opisuje fazę, ale pokazuje „prawdopodobnie…” tam, gdzie model nie jest pewny, i nie podaje wymyślonych dni.
- **Wydrukowane magnesy i grafiki** nie mogą mieć stałych 28 dni. Mogą powstać dopiero z jej własnych średnich i trzeba je przeliczać, gdy zmieni się jej rytm.
- **Teksty i wyjaśnienia** używają słów „zwykle” i „u wielu kobiet”, bo to nie diagnoza.

## Prywatność

- Dane o cyklu to dane zdrowotne. Domyślnie zostają **tylko na urządzeniu** użytkowniczki.
- Nic nie jest widoczne dla innych, dopóki sama tego nie włączy, i może to w każdej chwili cofnąć.
- Domownicy widzą nazwę fazy i opis, który sama napisała lub zatwierdziła. Nigdy objawy, notatki z dziennika ani wartości stresu.
- Aplikacja nie ładuje niczego z zewnętrznych serwerów (czcionki są hostowane lokalnie).
- W repozytorium nie trzymamy żadnych danych użytkowniczek, także własnych kopii zapasowych.

## Zakres

Lunaria to narzędzie wellness. Niczego nie diagnozuje, nie jest metodą antykoncepcji ani planowania ciąży i nie zastępuje porady lekarza.

## Stan wdrożenia zasady

| Miejsce | Stan |
|---|---|
| `web/` (aplikacja) | zasada wdrożona, pilnują jej testy w `web/tests/` |
| `src/` (C++ z zajęć) | **do poprawienia**: `ProfilAdaptacyjny.cpp` używa stałych proporcji (koniec menstruacji = 14% długości cyklu, okno owulacji 45–62% bez danych o szczycie) i domyślnych 28 dni, gdy brak historii |
