// Dane DEMONSTRACYJNE do prototypu. Generator odwzorowuje dane demo z wersji C++ (main.cpp, dodajDniDemo).
// Model nie zna żadnej z tych liczb: dostaje wyłącznie wpisy z dziennika i uczy się z nich granic faz.
const LunariaScenarios = (() => {
  'use strict';

  function entriesFor(upTo, dc) {
    const out = [];
    for (let d = 1; d <= upTo; d++) {
      let e, s, objawy = 'brak';
      if (d <= dc.koniecMenstr) { e = 2; s = 2; objawy = d <= 2 ? 'krwawienie' : 'skurcze'; }
      else if (Math.abs(d - dc.szczyt) <= 1) { e = 5; s = 1; }
      else if (d < dc.szczyt) { e = d > dc.koniecMenstr + 3 ? 4 : 3; s = 2; }
      else if (dc.dlugosc - d <= 4) { e = 2; s = dc.dlugosc - d <= 2 ? 5 : 4; }
      else { e = 3; s = 3; }
      out.push({ d, e, s, objawy });
    }
    return out;
  }

  // dc = { dlugosc, koniecMenstr, szczyt }; current = ile dni ma już bieżący cykl
  function make(done, current) {
    const cycles = done.map((dc, i) => ({ n: i + 1, len: dc.dlugosc, entries: entriesFor(dc.dlugosc, dc) }));
    const last = done.length ? done[done.length - 1] : null;
    cycles.push({ n: done.length + 1, len: 0, entries: last ? entriesFor(current, last) : [] });
    return cycles;
  }

  const LIST = [
    { id: 'demo', label: 'Dane demo', note: '3 cykle: 33, 31 i 34 dni',
      cycles: make([{ dlugosc: 33, koniecMenstr: 5, szczyt: 19 }, { dlugosc: 31, koniecMenstr: 5, szczyt: 17 }, { dlugosc: 34, koniecMenstr: 6, szczyt: 20 }], 12) },
    { id: 'short', label: 'Krótkie cykle', note: '4 cykle: 24, 25, 24 i 26 dni',
      cycles: make([{ dlugosc: 24, koniecMenstr: 4, szczyt: 11 }, { dlugosc: 25, koniecMenstr: 4, szczyt: 12 }, { dlugosc: 24, koniecMenstr: 4, szczyt: 10 }, { dlugosc: 26, koniecMenstr: 5, szczyt: 13 }], 10) },
    { id: 'irreg', label: 'Nieregularne', note: '5 cykli: 26, 38, 29, 41 i 33 dni',
      cycles: make([{ dlugosc: 26, koniecMenstr: 4, szczyt: 13 }, { dlugosc: 38, koniecMenstr: 6, szczyt: 21 }, { dlugosc: 29, koniecMenstr: 5, szczyt: 18 }, { dlugosc: 41, koniecMenstr: 5, szczyt: 25 }, { dlugosc: 33, koniecMenstr: 5, szczyt: 17 }], 12) },
    { id: 'none', label: 'Brak danych', note: 'pierwsze uruchomienie, żadnych cykli',
      cycles: make([], 0) }
  ];

  return { LIST, entriesFor, make };
})();
if (typeof module !== 'undefined') module.exports = LunariaScenarios;
