// Testy modelu adaptacyjnego. Uruchom z folderu web/:  node tests/model.test.js
// Wartości wzorcowe pochodzą z modelu opracowanego razem z wersją webową. Uwaga: src/ (C++ z zajęć) liczy część rzeczy inaczej
// (stałe proporcje faz), więc te wyniki nie muszą się z nim pokrywać, patrz docs/ZASADY.md.
const assert = require('assert');
const M = require('../model.js'), S = require('../scenarios.js');
const get = id => M.buildProfile(S.LIST.find(s => s.id === id).cycles);

// 1) cykle 33/31/34: granice faz liczone z danych, nigdzie 28 dni
const demo = get('demo');
assert.deepStrictEqual(M.phaseRanges(demo), { mens: [1, 5], fol: [6, 17], ovu: [18, 19], lut: [20, 33] });
assert.strictEqual(M.ringLength(demo), 33);

// 2) brak danych: model niczego nie zgaduje (zasada projektu, docs/ZASADY.md)
const none = M.buildProfile([]);
assert.strictEqual(none.avgLen, null);
assert.strictEqual(M.ringLength(none), 0);
assert.strictEqual(M.phaseByBounds(none, 1), 'unk');
assert.strictEqual(M.phaseByBounds(none, 20), 'unk');
assert.deepStrictEqual(M.phaseRanges(none), {});

// 3) krótkie i nieregularne cykle dają inne granice niż demo, bez żadnej stałej
const short = get('short'), irreg = get('irreg');
assert.notStrictEqual(M.ringLength(short), M.ringLength(demo));
assert.ok(irreg.sdLen > demo.sdLen, 'nieregularne cykle mają większy rozrzut');

// 4) każdy dzień koła ma fazę, a fazy układają się w kolejności
for (const p of [demo, short, irreg]) {
  const L = M.ringLength(p), order = ['mens', 'fol', 'ovu', 'lut'];
  let last = -1;
  for (let d = 1; d <= L; d++) {
    const i = order.indexOf(M.phaseByBounds(p, d));
    assert.ok(i >= 0 && i >= last, `dzień ${d}: faza poza kolejnością`);
    last = i;
  }
}
console.log('Wszystkie testy modelu przeszły.');
