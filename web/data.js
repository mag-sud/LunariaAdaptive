// Dane użytkowniczki zapisane NA URZĄDZENIU (localStorage). Nic nie jest nigdzie wysyłane.
// Przechowujemy tylko to, co wpisała: daty początków cykli i dzienne wpisy. Numer dnia i długość cyklu zawsze się LICZY z dat.
const LunariaData = (() => {
  'use strict';
  const KEY = 'lunaria-data-v1';
  const dn = iso => { const [y, m, d] = iso.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
  const todayIso = () => new Date().toLocaleDateString('sv-SE'); // RRRR-MM-DD, czas lokalny
  const fmtDate = iso => { const [y, m, d] = iso.split('-'); return `${d}.${m}.${y}`; };
  const okIso = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(dn(s));
  const okScale = x => Number.isInteger(x) && x >= 1 && x <= 5;
  const OBJ = ['brak', 'skurcze', 'krwawienie'];

  let mem = { starts: [], entries: {} }; // gdy zapis w przeglądarce jest niedostępny, działa przynajmniej do zamknięcia karty
  let persisted = true;
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) mem = normalize(JSON.parse(raw)) || mem;
    } catch (e) { persisted = false; }
    return mem;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(mem)); persisted = true; } catch (e) { persisted = false; }
  }
  function normalize(o) {
    if (!o || !Array.isArray(o.starts) || typeof o.entries !== 'object' || !o.entries) return null;
    const starts = [...new Set(o.starts.filter(okIso))].sort();
    const entries = {};
    for (const [k, v] of Object.entries(o.entries)) {
      if (okIso(k) && v && okScale(v.e) && okScale(v.s) && OBJ.includes(v.o)) entries[k] = { e: v.e, s: v.s, o: v.o };
    }
    return { starts, entries };
  }

  const get = () => mem;
  const isPersisted = () => persisted;
  const lastStart = (iso = '9999-12-31') => { let r = null; for (const s of mem.starts) if (s <= iso) r = s; return r; };
  // który dzień cyklu ma podany dzień (null, gdy nie ma jeszcze żadnego początku cyklu)
  const dayOf = iso => { const s = lastStart(iso); return s ? dn(iso) - dn(s) + 1 : null; };

  function addStart(iso) {
    if (!okIso(iso)) return 'Wybierz datę.';
    if (iso > todayIso()) return 'Początek cyklu nie może być w przyszłości.';
    if (mem.starts.includes(iso)) return 'Ta data jest już zapisana.';
    mem.starts.push(iso); mem.starts.sort(); save(); return null;
  }
  function removeStart(iso) { mem.starts = mem.starts.filter(s => s !== iso); save(); }
  function setEntry(iso, v) {
    if (!okIso(iso)) return 'Wybierz datę.';
    if (iso > todayIso()) return 'Wpis nie może być z przyszłości.';
    if (!lastStart(iso)) return 'Ta data jest przed pierwszym zapisanym cyklem. Najpierw dodaj wcześniejszy początek cyklu.';
    mem.entries[iso] = { e: v.e, s: v.s, o: v.o }; save(); return null;
  }
  function removeEntry(iso) { delete mem.entries[iso]; save(); }
  function wipe() { mem = { starts: [], entries: {} }; save(); }

  // cykle w formacie, który zna model: [{ n, len (0 = trwa), entries: [{d, e, s, objawy}] }]
  // exclude: data wpisu, który model dostaje osobno (dzisiejszy), żeby nie liczył go podwójnie
  function buildCycles(exclude) {
    const st = mem.starts;
    const cycles = st.map((s, i) => ({ n: i + 1, len: i < st.length - 1 ? dn(st[i + 1]) - dn(s) : 0, entries: [] }));
    for (const [iso, v] of Object.entries(mem.entries)) {
      if (iso === exclude) continue;
      let idx = -1; for (let i = 0; i < st.length; i++) if (st[i] <= iso) idx = i;
      if (idx >= 0) cycles[idx].entries.push({ d: dn(iso) - dn(st[idx]) + 1, e: v.e, s: v.s, objawy: v.o });
    }
    cycles.forEach(c => c.entries.sort((a, b) => a.d - b.d));
    return cycles;
  }
  const entryAsModel = iso => { const v = mem.entries[iso], d = dayOf(iso); return v && d ? { d, e: v.e, s: v.s, objawy: v.o } : null; };

  const exportJson = () => JSON.stringify({ v: 1, starts: mem.starts, entries: mem.entries });
  function importJson(text) {
    let o; try { o = JSON.parse(text); } catch (e) { return 'To nie wygląda na kopię zapasową Lunarii.'; }
    const n = normalize(o); if (!n) return 'To nie wygląda na kopię zapasową Lunarii.';
    mem = n; save(); return null;
  }

  return { load, get, isPersisted, todayIso, fmtDate, dn, lastStart, dayOf, addStart, removeStart, setEntry, removeEntry, wipe, buildCycles, entryAsModel, exportJson, importJson, OBJ };
})();
if (typeof module !== 'undefined') module.exports = LunariaData;
