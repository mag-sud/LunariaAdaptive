// LunariaModel: port klasy ProfilAdaptacyjny z C++ (src/ProfilAdaptacyjny.cpp).
// Nie ma tu zaszytych granic faz: wszystko jest liczone z historii cykli.
// ZASADA: żadnych stałych długości cyklu ani dni faz. Czego model nie nauczył się z jej danych, tego nie zgaduje:
// pole ma wartość null, a faza dla takich dni to 'unk' („granice jeszcze nieznane”).
const LunariaModel = (() => {
  'use strict';

  // parametry METODY (nie fizjologii)
  const P = {
    OKNO: 1,            // dzień cyklu +-1 przy wygładzaniu
    MIN_DNI: 3,         // minimum dni z wpisami, by szukać szczytu w cyklu
    MIN_POLSZ: 1.0,     // okno owulacji to środek +- max(to, rozrzut z jej cykli)
    MIN_PROBEK_STRESU: 2,
    Z_STRES: 0.5,       // stres >= norma + 0.5 odchylenia = podwyższony
    Z_SZCZYT: 1.0,
    Z_SPADEK: -0.5,
    PEW_SREDNIA: 3,
    PEW_WYSOKA: 6
  };

  // średnia ważona: nowsze cykle ważą więcej (wagi 1,2,3...)
  const wmean = v => { let s = 0, w = 0; v.forEach((x, i) => { s += x * (i + 1); w += i + 1; }); return w > 0 ? s / w : 0; };
  const sd = (v, m) => { if (v.length < 2) return 0; let s = 0; v.forEach(x => { s += (x - m) * (x - m); }); return Math.sqrt(s / v.length); };
  const mean = v => v.reduce((a, b) => a + b, 0) / v.length;
  const isMens = e => e.objawy === 'skurcze' || e.objawy === 'krwawienie';

  // jeden zakończony cykl: kiedy skończyła się menstruacja i kiedy był szczyt formy
  function analyzeCycle(entries) {
    const out = { koniecMenstr: -1, szczyt: -1 };
    if (!entries.length) return out;
    let otwarty = false, zamkniety = false, pierwszy = -1, ostatni = -1;
    for (const x of entries) {
      if (zamkniety) break;
      if (isMens(x)) { if (pierwszy === -1) pierwszy = x.d; ostatni = x.d; otwarty = true; }
      else if (otwarty) zamkniety = true;
    }
    // ciąg objawów musi zaczynać się od początku cyklu (skurcze w 25. dniu to PMS, nie menstruacja)
    if (pierwszy !== -1 && pierwszy === entries[0].d) out.koniecMenstr = ostatni;

    const od = out.koniecMenstr > 0 ? out.koniecMenstr + 1 : 1;
    const cand = [];
    for (const x of entries) {
      if (x.d < od) continue;
      let sum = 0, n = 0;
      for (const y of entries) if (Math.abs(y.d - x.d) <= P.OKNO) { sum += y.e - y.s; n++; }
      cand.push([x.d, sum / n]);
    }
    if (cand.length >= P.MIN_DNI) {
      const max = Math.max(...cand.map(c => c[1]));
      const plateau = cand.filter(c => c[1] >= max - 1e-9).map(c => c[0]);
      out.szczyt = plateau[Math.floor(plateau.length / 2)];
    }
    return out;
  }

  // cycles: [{ n, len (0 = trwa), entries: [{d, e, s, objawy}] }]
  function buildProfile(cycles) {
    const lens = [], ends = [], fromStart = [], fromEnd = [];
    let learned = 0;
    for (const c of cycles) {
      if (!(c.len > 0)) continue;
      learned++;
      lens.push(c.len);
      const a = analyzeCycle(c.entries);
      if (a.koniecMenstr > 0) ends.push(a.koniecMenstr);
      if (a.szczyt > 0) { fromStart.push(a.szczyt); fromEnd.push(c.len - a.szczyt); }
    }

    const pr = { learned, avgLen: null, sdLen: 0, lenLearned: lens.length > 0 };
    if (lens.length) { pr.avgLen = wmean(lens); pr.sdLen = sd(lens, pr.avgLen); }

    pr.endMens = ends.length ? wmean(ends) : null;
    pr.mensLearned = ends.length > 0;

    if (fromStart.length) {
      const mS = wmean(fromStart), sdS = sd(fromStart, mS);
      const mE = wmean(fromEnd), sdE = sd(fromEnd, mE);
      let centre, spread;
      if (fromStart.length >= 2 && sdE < sdS) { pr.anchor = 'end'; centre = pr.avgLen - mE; spread = sdE; }
      else { pr.anchor = 'start'; centre = mS; spread = sdS; }
      const half = Math.max(P.MIN_POLSZ, spread);
      pr.ovStart = pr.mensLearned ? Math.max(centre - half, pr.endMens + 1) : centre - half;
      pr.ovEnd = Math.max(centre + half, pr.ovStart);
      pr.ovCentre = centre; pr.ovHalf = half; pr.ovLearned = true;
    } else {
      pr.anchor = 'none';
      pr.ovStart = null; pr.ovEnd = null; pr.ovCentre = null; pr.ovHalf = 0; pr.ovLearned = false;
    }

    // jej norma stresu i wyniku (energia - stres) ze WSZYSTKICH wpisów, także z bieżącego cyklu
    const stresy = [], wyniki = [];
    for (const c of cycles) for (const w of c.entries) { stresy.push(w.s); wyniki.push(w.e - w.s); }
    pr.nEntries = stresy.length;
    pr.meanStress = 0; pr.sdStress = 0; pr.baseScore = 0; pr.sdScore = 0;
    if (stresy.length) {
      pr.meanStress = mean(stresy); pr.baseScore = mean(wyniki);
      pr.sdStress = sd(stresy, pr.meanStress); pr.sdScore = sd(wyniki, pr.baseScore);
    }
    pr.cycles = cycles;
    return pr;
  }

  // 'unk' = jej granice tej fazy jeszcze nie są znane (za mało własnych danych)
  function phaseByBounds(pr, day) {
    if (pr.mensLearned && day <= pr.endMens) return 'mens';
    if (!pr.ovLearned) return 'unk';
    if (day < pr.ovStart) return pr.mensLearned ? 'fol' : 'unk';
    if (day <= pr.ovEnd) return 'ovu';
    return 'lut';
  }

  // granice + korekta z dzisiejszego wpisu: zwraca { phase, reason }
  function phaseWithEntry(pr, day, entry) {
    const base = phaseByBounds(pr, day);
    if (!entry) return { phase: base, base, reason: null };
    // gdy granice nieznane, przestawia tylko krwawienie (skurcze mogą być PMS-em)
    if (isMens(entry) && (base === 'mens' || base === 'fol' || (base === 'unk' && entry.objawy === 'krwawienie'))) {
      return { phase: 'mens', base, reason: base === 'mens' ? null : 'objawy' };
    }
    if (pr.sdScore > 0) {
      const z = (entry.e - entry.s - pr.baseScore) / pr.sdScore;
      if (base === 'fol' && z >= P.Z_SZCZYT) return { phase: 'ovu', base, reason: 'szczyt' };
      if (base === 'ovu' && z <= P.Z_SPADEK) {
        const mid = (pr.ovStart + pr.ovEnd) / 2;
        return { phase: day < mid ? 'fol' : 'lut', base, reason: 'spadek' };
      }
    }
    return { phase: base, base, reason: null };
  }

  // stres: co działo się w okolicach tego dnia w jej poprzednich cyklach + jak jest dziś
  function stressAt(pr, day, entry) {
    const o = { avg: 0, z: 0, n: 0, histHigh: false, hasToday: false, zToday: 0, todayHigh: false };
    let sum = 0;
    for (const c of pr.cycles) for (const w of c.entries) {
      if (Math.abs(w.d - day) <= P.OKNO) { sum += w.s; o.n++; }
    }
    if (o.n > 0) o.avg = sum / o.n;
    if (pr.sdStress > 0 && o.n >= P.MIN_PROBEK_STRESU) {
      o.z = (o.avg - pr.meanStress) / pr.sdStress;
      o.histHigh = o.z >= P.Z_STRES;
    }
    if (entry) {
      o.hasToday = true;
      if (pr.sdStress > 0) { o.zToday = (entry.s - pr.meanStress) / pr.sdStress; o.todayHigh = o.zToday >= P.Z_STRES; }
    }
    o.raised = o.histHigh || o.todayHigh;
    return o;
  }

  // długość pierścienia i podział na fazy po dniach (jak w C++: dzień należy do fazy wg wyuczonych granic)
  // 0 = jeszcze nie znam długości jej cyklu, więc koło nie ma podziału na dni
  function ringLength(pr) { return pr.lenLearned ? Math.max(1, Math.round(pr.avgLen)) : 0; }
  function phaseRanges(pr) {
    const L = ringLength(pr), r = {};
    for (let d = 1; d <= L; d++) {
      const p = phaseByBounds(pr, d);
      if (!r[p]) r[p] = [d, d]; else r[p][1] = d;
    }
    return r;
  }

  function confidence(pr) {
    if (pr.learned === 0) return 'brak';
    if (pr.learned < P.PEW_SREDNIA) return 'niska';
    if (pr.learned < P.PEW_WYSOKA) return 'średnia';
    return 'wysoka';
  }

  return { P, buildProfile, phaseByBounds, phaseWithEntry, stressAt, ringLength, phaseRanges, confidence };
})();
if (typeof module !== 'undefined') module.exports = LunariaModel;
