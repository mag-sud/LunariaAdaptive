// Koło cyklu: rysowanie i interakcje. Cała logika faz jest w model.js (port ProfilAdaptacyjny z C++).
(() => {
  'use strict';
  const M = LunariaModel, S = LunariaScenarios, D = LunariaData;
  D.load();
  const MINE = S.LIST.length; // indeks „Moje dane”: profil liczony z jej własnych dat i wpisów

  const NAME = { mens: 'Menstruacja', fol: 'Faza folikularna', ovu: 'Okno owulacji', lut: 'Faza lutealna', unk: 'Granice jeszcze nieznane' };
  const ORDER = ['mens', 'fol', 'ovu', 'lut'];
  // teksty wyciszające jak w wersji C++ (getWsparcieWyciszajace)
  const CALM = {
    mens: 'Ciepły napar z melisy lub rumianku wieczorem, termofor na podbrzusze, kilka spokojnych oddechów z wydłużonym wydechem. Odłóż zadania, które nie są pilne.',
    fol: 'Po południu zamień pobudzającą zieloną herbatę na napar z melisy lub lawendy, zaplanuj przerwy między zadaniami i krótki spacer bez telefonu.',
    ovu: 'Napar z melisy lub lawendy zamiast pobudzających napojów, mniej spotkań i bodźców, a wieczorem kilka minut ćwiczenia oddechowego (wdech 4, wydech 6).',
    lut: 'Napary z melisy, rumianku lub liści malin, ciepły prysznic lub kąpiel stóp wieczorem, mniej kofeiny po południu i wcześniejszy sen.'
  };
  const REASON = {
    objawy: 'Krwawienie lub skurcze we wpisie oznaczają menstruację, więc Lunaria ustawia dziś tę fazę.',
    szczyt: 'Energia minus stres jest dziś wyraźnie ponad Twoją normą, więc okno owulacji zaczyna się wcześniej, niż przewidywały granice.',
    spadek: 'Energia minus stres jest dziś wyraźnie poniżej Twojej normy, więc okno owulacji kończy się wcześniej.'
  };

  // Propozycje tekstów na lodówkę. Jeden wspólny tekst dla wszystkich domowników, pisany po ludzku.
  // Każda faza ma kilka WARIANTÓW (co może się dziać + co warto zrobić), żeby lodówka nie powtarzała w kółko tego samego.
  // Który wariant widać dziś, wybiera się z numeru cyklu i dnia, więc w kolejnym cyklu ten sam dzień dostaje inny.
  // Użytkowniczka edytuje, dodaje i usuwa warianty sama; wyjaśnienia „dlaczego” też są jej do zmiany lub wyłączenia.
  const V = (may, dO) => ({ may, do: dO });
  const DEFAULTS = {
    variants: {
      mens: [
        V('mniej sił, ból brzucha albo pleców, większe zmęczenie.', 'ugotować coś sycącego z żelazem (stek, soczewica, szpinak) i zdjąć jej z głowy domowe sprawy.'),
        V('ochota na ciepło, spokój i leżenie pod kocem.', 'zrobić termofor i herbatę oraz wziąć na siebie wieczorne obowiązki.'),
        V('gorszy sen i mniej cierpliwości do hałasu.', 'ściszyć dom, nie planować na ten czas nic ważnego i zapytać, czego potrzebuje.'),
        V('większa potrzeba odpoczynku niż zwykle.', 'przejąć zakupy i gotowanie, a na obiad zrobić coś z czerwonym mięsem albo roślinami strączkowymi.')
      ],
      fol: [
        V('więcej energii, lepszy humor i chęć do działania.', 'zaplanować coś wspólnego albo wyciągnąć ją na spacer.'),
        V('lekkość i ciekawość nowych rzeczy.', 'zaproponować nowy pomysł, wycieczkę albo wspólne gotowanie.'),
        V('łatwiej jej się skupić i brać się za trudniejsze sprawy.', 'nie przeszkadzać, kiedy się czymś zajmuje, i docenić efekty.')
      ],
      ovu: [
        V('dużo energii, ochota na rozmowy i spotkania.', 'wybrać się razem gdzieś, pogadać, spędzić czas razem.'),
        V('towarzyskość i dobry nastrój.', 'zaprosić znajomych albo zaplanować wspólny wieczór.'),
        V('pewność siebie i chęć na ruch.', 'zaproponować rower, spacer albo taniec w kuchni.')
      ],
      lut: [
        V('zmęczenie, szybsze irytowanie się i większa wrażliwość. To nie jest nic osobistego.', 'być wyrozumiałym, nie dokładać jej zadań, zrobić ciepłą herbatę i zadbać o spokojny wieczór.'),
        V('ochota na słodkie i słone oraz gorszy sen.', 'mieć w domu jej ulubione przekąski, nie komentować jedzenia i pozwolić jej wcześniej iść spać.'),
        V('mniej cierpliwości do bałaganu i hałasu.', 'posprzątać bez przypominania i dać jej chwilę ciszy.'),
        V('mniejsza ochota na tłum i spotkania.', 'nie naciskać na wyjścia, zaproponować spokojny film i ciepłą kolację.')
      ],
      unk: [V('', 'Lunaria dopiero uczy się jej rytmu, więc na razie nic nie podpowiada.')]
    },
    // krótkie wyjaśnienia; zawsze ostrożnie („zwykle”, „u wielu kobiet”), bo to nie diagnoza
    why: {
      mens: 'Na początku cyklu poziom hormonów jest niski, a organizm traci krew i żelazo. Stąd zmęczenie, a skurcze macicy dają ból.',
      fol: 'Rośnie poziom estrogenów, a razem z nim zwykle energia, nastrój i chęć do działania.',
      ovu: 'Estrogeny są wtedy najwyżej, więc u wielu kobiet rośnie energia i ochota na ludzi.',
      lut: 'Po owulacji rośnie progesteron, a pod koniec cyklu hormony szybko spadają. To może męczyć, pogarszać sen i nastrój.',
      unk: ''
    }
  };
  const FR_ORDER = ['mens', 'fol', 'ovu', 'lut', 'unk'];
  const STORE_KEY = 'lunaria-fridge-v3', NOTE_KEY = 'lunaria-fridge-note';
  const clone = o => JSON.parse(JSON.stringify(o));
  let cfg = clone(DEFAULTS);
  cfg.showWhy = true;
  try { const sv = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); if (sv) cfg = Object.assign(cfg, sv); } catch (e) { /* bez zapisu też działa */ }
  const saveCfg = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(cfg)); } catch (e) { /* zapis opcjonalny */ } };
  // notatka od niej: wazna do końca dnia, w którym ją napisała
  const todayKey = () => new Date().toLocaleDateString('sv-SE');
  let note = { text: '', date: '' };
  try { const sv = JSON.parse(localStorage.getItem(NOTE_KEY) || 'null'); if (sv) note = sv; } catch (e) { /* j.w. */ }
  const saveNote = () => { try { localStorage.setItem(NOTE_KEY, JSON.stringify(note)); } catch (e) { /* j.w. */ } };
  // który wariant dziś: kolejne dni różne, a w nowym cyklu przesunięcie zależne od numeru cyklu
  function pickVariant(list, cycleNo, day) {
    if (list.length < 2) return list[0];
    const base = (Math.imul(cycleNo + 1, 2654435761) >>> 0) % list.length;
    return list[(base + day) % list.length];
  }
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const $ = id => document.getElementById(id);
  const fmt = (x, d = 1) => x.toLocaleString('pl-PL', { minimumFractionDigits: d, maximumFractionDigits: d });
  const profiles = S.LIST.map(sc => M.buildProfile(sc.cycles));
  // profil: dla „Moich danych” liczony na bieżąco, bez dzisiejszego wpisu (ten model dostaje osobno)
  const profileOf = sc => sc === MINE ? M.buildProfile(D.buildCycles(D.todayIso())) : profiles[sc];
  const defaultDay = pr => pr.ovLearned ? Math.max(1, Math.round(pr.ovCentre)) : 1;
  const DEMO_SLIDER_MAX = 60; // tylko suwak w prototypie, gdy nie znam jeszcze długości jej cyklu
  let st;

  // ---------- geometria koła ----------
  const C = 170, R0 = 104, R1 = 140, GAP = 2.2;
  const pt = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
  const f = n => n.toFixed(2);
  function sector(r0, r1, a0, a1) {
    const [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
    const large = (a1 - a0) > 180 ? 1 : 0;
    return `M${f(x0)} ${f(y0)}A${r1} ${r1} 0 ${large} 1 ${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}A${r0} ${r0} 0 ${large} 0 ${f(x3)} ${f(y3)}Z`;
  }

  function wheelSVG(pr, L, day, phases, flags, opt = {}) {
    if (L === 0) return `<circle class="blank" cx="${C}" cy="${C}" r="122"/>`;
    const step = 360 / L;
    let s = '<defs><pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line class="hatch-line" x1="0" y1="0" x2="0" y2="4"/></pattern></defs>';
    for (let d = 1; d <= L; d++) {
      if (opt.fridge || !flags[d]) continue;
      s += `<path class="stress" d="${sector(150, 157, (d - 1) * step + GAP / 2, d * step - GAP / 2)}"/>`;
    }
    for (let d = 1; d <= L; d++) {
      const p = phases[d], big = p === 'ovu';
      const r0 = (big ? 100 : 104) + 1.5, r1 = (big ? 146 : 140) - 1.5;
      s += `<path class="seg p-${p}" data-day="${d}" d="${sector(r0, r1, (d - 1) * step + GAP / 2, d * step - GAP / 2)}"/>`;
    }
    const td = Math.min(day, L), tp = phases[td];
    s += `<path class="seg today p-${tp}" d="${sector(R0 - 3, R1 + 7, (td - 1) * step + 0.4, td * step - 0.4)}"/>`;
    if (day > L) s += `<circle class="over" cx="${C}" cy="${C}" r="165"/>`;

    // numery dni: 1, co 5 i ostatni
    const marks = [1];
    for (let d = 5; d <= L; d += 5) marks.push(d);
    if (L - marks[marks.length - 1] >= 2) marks.push(L);
    for (const d of (opt.fridge ? [] : marks)) {
      const [x, y] = pt(94, (d - 0.5) * step);
      s += `<text class="dlbl${d === td ? ' now' : ''}" x="${f(x)}" y="${f(y)}" text-anchor="middle" dominant-baseline="central">${d}</text>`;
    }
    return s;
  }

  // ---------- render ----------
  function render() {
    const mine = st.sc === MINE, today = D.todayIso();
    if (mine) st.day = D.dayOf(today) || 1;
    const sc = mine ? { note: 'Twoje własne dane, zapisane tylko w tej przeglądarce' } : S.LIST[st.sc], pr = profileOf(st.sc);
    const L = M.ringLength(pr), maxDay = L > 0 ? L + 8 : DEMO_SLIDER_MAX;
    st.day = Math.min(Math.max(1, st.day), maxDay);
    const day = st.day, cold = pr.learned === 0;

    const phases = [null], flags = [null];
    for (let d = 1; d <= L; d++) {
      phases[d] = M.phaseByBounds(pr, d);
      flags[d] = M.stressAt(pr, d, null).histHigh;
    }
    const ranges = M.phaseRanges(pr);
    const entry = mine ? D.entryAsModel(today) : (st.on ? { d: day, e: st.e, s: st.s, objawy: st.o } : null);
    const eff = M.phaseWithEntry(pr, day, entry);
    const stress = M.stressAt(pr, day, entry);

    // chipy scenariuszy
    document.querySelectorAll('[data-sc]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.sc === st.sc)));
    $('sc-note').textContent = mine ? `${sc.note}.` : `Dane demonstracyjne: ${sc.note}.`;
    $('ctrl').hidden = mine; $('sim-card').hidden = mine; $('mine').hidden = !mine;
    document.querySelector('.fr-demo').hidden = mine;

    // koło
    $('wheel').innerHTML = wheelSVG(pr, L, day, phases, flags);

    // środek koła
    const rg = ranges[eff.phase];
    $('hub-n').textContent = mine && !D.dayOf(today) ? '–' : day;
    $('hub-p').innerHTML = eff.phase === 'unk' ? 'Rytm nieznany' : `<i class="dot p-${eff.phase}-bg"></i>${NAME[eff.phase]}`;
    let sub = rg && eff.phase !== 'unk' ? (rg[0] === rg[1] ? `dzień ${rg[0]}` : `dni ${rg[0]}–${rg[1]}`) : '';
    if (eff.phase === 'unk') sub = cold ? 'uczę się Twojego rytmu' : 'za mało danych o tej fazie';
    if (eff.reason) sub = 'wg dzisiejszego wpisu';
    if (L > 0 && day > L) sub = `dłużej niż zwykle (+${day - L})`;
    $('hub-s').textContent = sub;
    $('sr-sum').textContent = `Dzień ${day} cyklu: ${NAME[eff.phase]}. ${sub}.`;

    // suwak
    const sl = $('day');
    sl.max = String(maxDay); sl.value = String(day);
    $('day-out').textContent = day;

    // komunikaty pod kołem
    const notes = [];
    if (cold) {
      notes.push('Nie znam jeszcze długości Twojego cyklu, więc nie dzielę koła na dni ani fazy. Po pierwszym zakończonym cyklu pokażę granice wyliczone z Twoich wpisów.');
    } else if (day > L) {
      notes.push('Cykl trwa dłużej niż Twoja średnia. Lunaria nie zakłada, że się skończył, i czeka, aż zaznaczysz początek nowego.');
    } else {
      const left = L - day + 1;
      const pm = pr.lenLearned && pr.sdLen >= 0.5 ? ` (zwykle ±${Math.max(1, Math.round(pr.sdLen))})` : '';
      notes.push(`Kolejny cykl zacznie się prawdopodobnie za ok. ${left} ${left === 1 ? 'dzień' : 'dni'}${pm}. To szacunek z Twoich cykli.`);
    }
    if (eff.reason) notes.push(`<strong>Korekta z dzisiejszego wpisu:</strong> prognoza mówiła „${NAME[eff.base]}”, wpis przesuwa na „${NAME[eff.phase]}”. ${REASON[eff.reason]}`);
    $('notes').innerHTML = notes.map(n => `<p>${n}</p>`).join('');

    // legenda faz
    $('legend').innerHTML = ORDER.concat(ranges.unk ? ['unk'] : []).map(p => {
      const r = ranges[p];
      const text = r ? (r[0] === r[1] ? `dzień ${r[0]}` : `dni ${r[0]}–${r[1]}`) : (cold ? 'jeszcze nie znam' : 'brak dni');
      const len = r ? r[1] - r[0] + 1 : 0;
      const here = L > 0 && p === phases[Math.min(day, L)] && day <= L;
      return `<button class="lg${here ? ' here' : ''}" data-jump="${r ? r[0] : ''}" ${r ? '' : 'disabled'}>
        <i class="dot p-${p}-bg"></i><span class="lg-n">${NAME[p]}</span>
        <span class="lg-d">${text}${r ? ` · ${len} ${len === 1 ? 'dzień' : 'dni'}` : ''}</span></button>`;
    }).join('') + `<div class="lg lg-stress"><i class="sw-hatch"></i><span class="lg-n">Podwyższony stres</span><span class="lg-d">${flags.filter(Boolean).length ? 'zewnętrzny pierścień' : 'brak takich dni'}</span></div>`;
    $('legend-note').textContent = cold
      ? 'Żadna granica nie jest jeszcze znana. Lunaria nie zakłada niczego z góry: po pierwszym zakończonym cyklu pokaże fazy wyliczone z Twoich wpisów.'
      : 'Granice faz wyliczone z Twoich cykli. Dotknij fazy, żeby przejść do jej pierwszego dnia.';

    // karta stresu
    let sh = `<h2>Stres tego dnia</h2>`;
    if (stress.raised) {
      sh += '<ul class="why">';
      if (stress.histHigh) sh += `<li>W Twojej historii w okolicach tego dnia stres wynosi średnio <b>${fmt(stress.avg)}/5</b> (Twoja norma: ${fmt(pr.meanStress)}/5, ${stress.n} pomiarów).</li>`;
      if (stress.todayHigh) sh += `<li>Dzisiejszy wpis jest wyraźnie powyżej Twojej normy.</li>`;
      sh += `</ul><p class="calm"><span class="tag">Wsparcie wyciszające</span>${CALM[eff.phase]}</p>`;
    } else if (stress.n < M.P.MIN_PROBEK_STRESU) {
      sh += '<p class="muted">Za mało danych o stresie w tym okresie cyklu. Lunaria jeszcze się uczy.</p>';
    } else {
      sh += `<p class="muted">Stres w tym okresie cyklu mieści się w Twojej normie (${fmt(stress.avg)}/5 przy normie ${fmt(pr.meanStress)}/5). Bez dodatkowej korekty.</p>`;
    }
    $('stress').innerHTML = sh;

    // wpis
    $('entry-on').checked = st.on;
    document.querySelectorAll('[data-e]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.e === st.e)));
    document.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.s === st.s)));
    document.querySelectorAll('[data-o]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.o === st.o)));
    $('entry-fields').classList.toggle('off', !st.on);

    // czego nauczył się model
    const src = ok => ok ? '<span class="src own">z Twoich danych</span>' : '';
    const unknown = '<span class="muted">jeszcze nie znam</span>';
    const a = pr.anchor === 'end' ? 'liczone od końca cyklu (u Ciebie to stabilniejsze niż od początku)'
      : pr.anchor === 'start' ? 'liczone od początku cyklu (u Ciebie to stabilniejsze niż od końca)'
      : 'jeszcze nie znam, bo brakuje danych o Twoim szczycie formy';
    const ow = ranges.ovu && pr.ovLearned ? (ranges.ovu[0] === ranges.ovu[1] ? `dzień ${ranges.ovu[0]}` : `dni ${ranges.ovu[0]}–${ranges.ovu[1]}`) : 'brak';
    const wide = pr.ovLearned && pr.ovHalf > 1.5 ? ' Okno jest szersze, bo Twój rytm jest zmienny.' : '';
    $('model').innerHTML = `
      <div class="row"><dt>Zakończone cykle</dt><dd>${pr.learned} · pewność: ${M.confidence(pr)}</dd></div>
      <div class="row"><dt>Długość cyklu</dt><dd>${pr.lenLearned ? `${fmt(pr.avgLen)} dnia${pr.learned >= 2 ? ` (±${fmt(pr.sdLen)})` : ''} ${src(true)}` : unknown}</dd></div>
      <div class="row"><dt>Koniec menstruacji</dt><dd>${pr.mensLearned ? `ok. dnia ${Math.floor(pr.endMens)} ${src(true)}` : unknown}</dd></div>
      <div class="row"><dt>Okno owulacji</dt><dd>${pr.ovLearned ? `${ow} ${src(true)}` : unknown}<small>${pr.ovLearned ? `${a}.${wide}` : a}</small></dd></div>
      <div class="row"><dt>Norma stresu</dt><dd>${pr.sdStress > 0 ? `${fmt(pr.meanStress)}/5 (±${fmt(pr.sdStress)}) ${src(true)}` : unknown}</dd></div>`;
    if (mine) drawMine(pr, today);
    renderFridge(pr, L, day, phases, entry, eff);
  }

  // ---------- widok lodówki: tylko faza i zdanie napisane przez nią ----------
  function renderFridge(pr, L, day, phases, entry, eff) {
    const fr = $('fridge');
    document.body.style.overflow = st.view === 'fridge' ? 'hidden' : '';
    fr.hidden = st.view !== 'fridge';
    if (fr.hidden) return;
    const p = eff.phase, conf = M.confidence(pr);
    // niepewność mówimy wprost: okno owulacji zawsze jako „prawdopodobnie”, reszta przy małej liczbie cykli
    const maybe = p !== 'unk' && (p === 'ovu' || (L > 0 && day > L) || conf === 'niska');
    $('fr-svg').innerHTML = wheelSVG(pr, L, day, phases, [], { fridge: true });
    $('fr-hub-p').textContent = p === 'unk' ? 'uczę się rytmu' : NAME[p];
    $('fr-phase').innerHTML = `${p === 'unk' ? '' : `<i class="dot p-${p}-bg"></i>`}<span>${maybe ? 'Prawdopodobnie: ' + NAME[p].toLowerCase() : NAME[p]}</span>`;
    const list = cfg.variants[p].filter(v => v.may || v.do);
    const tx = list.length ? pickVariant(list, pr.cycles.length, day) : { may: '', do: '' };
    $('fr-help').innerHTML = (tx.may ? `<span class="fr-k">Teraz może być</span>${esc(tx.may)}` : '') + (tx.do ? `<span class="fr-k">${p === 'unk' ? '' : 'Warto'}</span>${esc(tx.do)}` : '');
    const why = cfg.showWhy ? (cfg.why[p] || '') : '';
    $('fr-why').hidden = !why;
    $('fr-why').innerHTML = why ? `<b>Dlaczego?</b> ${esc(why)}` : '';
    const nt = note.date === todayKey() ? note.text.trim() : '';
    $('fr-note').hidden = !nt;
    $('fr-note').innerHTML = nt ? `<span class="fr-k">Od niej</span>${esc(nt)}` : '';
    $('fr-why-btn').setAttribute('aria-pressed', String(cfg.showWhy));
    $('fr-note-btn').setAttribute('aria-pressed', String(st.noteOpen));
    const nb = $('fr-notebox');
    nb.hidden = !st.noteOpen;
    if (st.noteOpen && !nb.dataset.built) {
      nb.dataset.built = '1';
      nb.innerHTML = `<label for="note-in" class="fld-l">Notatka dla domowników</label><textarea id="note-in" placeholder="Np. Dziś marzę o zupie i spokojnym wieczorze."></textarea><div class="hint">Widać ją tylko w widoku lodówki i znika sama po dzisiejszym dniu.</div><button class="chip" id="note-clear">Wyczyść notatkę</button>`;
      $('note-in').value = note.date === todayKey() ? note.text : '';
    }
    const unc = [];
    if (p !== 'unk' && L > 0 && day > L) unc.push('Cykl trwa dłużej niż zwykle, więc Lunaria nie jest pewna, która faza jest dziś.');
    else if (p !== 'unk' && pr.lenLearned && (pr.sdLen >= 3 || pr.ovHalf > 1.5)) unc.push('Jej rytm jest zmienny, więc fazy są szacowane szerzej niż zwykle.');
    else if (p !== 'unk' && conf === 'niska') unc.push('Lunaria zna dopiero kilka jej cykli, więc to wstępny szacunek.');
    $('fr-unc').textContent = unc.join(' ');
    $('fr-day').textContent = day;
    $('fr-edit').setAttribute('aria-pressed', String(st.edit));
    const ed = $('fr-editor');
    ed.hidden = !st.edit;
    if (st.edit && !ed.dataset.built) {
      ed.dataset.built = '1';
      ed.innerHTML = `<h2>Twoje teksty na lodówkę</h2><p class="hint">To zobaczą domownicy. Każda faza ma kilka wariantów, które się zmieniają z dnia na dzień i z cyklu na cykl. Dodawaj, usuwaj i pisz po swojemu; zapisuje się od razu na tym urządzeniu.</p>` +
        FR_ORDER.map(k => `<div class="ed-row"><label><i class="dot p-${k}-bg"></i>${NAME[k]}</label>` +
          cfg.variants[k].map((v, i) => `<div class="ed-var"><div class="ed-var-h"><span>Wariant ${i + 1}</span>${cfg.variants[k].length > 1 ? `<button class="mini" data-del="${k}:${i}" aria-label="Usuń wariant ${i + 1} fazy ${NAME[k]}">Usuń</button>` : ''}</div>` +
            (k === 'unk' ? '' : `<div class="fld-l">Teraz może być</div><textarea data-k="${k}" data-i="${i}" data-f="may">${esc(v.may)}</textarea>`) +
            `<div class="fld-l">${k === 'unk' ? 'Komunikat' : 'Warto'}</div><textarea data-k="${k}" data-i="${i}" data-f="do">${esc(v.do)}</textarea></div>`).join('') +
          (k === 'unk' ? '' : `<button class="chip" data-add="${k}">+ Dodaj wariant</button><div class="fld-l" style="margin-top:10px">Dlaczego tak bywa (wyjaśnienie)</div><textarea data-k="${k}" data-f="why">${esc(cfg.why[k])}</textarea>`) + '</div>').join('') +
        '<div class="ed-row"><button class="chip" id="ed-reset">Przywróć propozycje</button></div>';
    }
  }


  // ---------- „Moje dane”: data początku cyklu + codzienny wpis ----------
  const OBJ_LABEL = { brak: 'brak', skurcze: 'skurcze', krwawienie: 'krwawienie' };
  const entryForm = iso => { const v = D.get().entries[iso]; return v ? { date: iso, e: v.e, s: v.s, o: v.o } : { date: iso, e: 4, s: 2, o: 'brak' }; };
  function drawMine(pr, today) {
    const data = D.get(), f = st.form = st.form || entryForm(today);
    const cd = D.dayOf(today), cur = D.lastStart(today);
    const opts = (k, vals, cur) => vals.map(v => `<button class="opt" data-m${k}="${v}" aria-pressed="${String(cur === v)}">${v}</button>`).join('');
    let h = '';
    if (!data.starts.length) {
      h += `<h2>Zacznijmy od jednej daty</h2>
        <p class="hint">Kiedy zaczął się Twój obecny cykl, czyli pierwszy dzień miesiączki? Resztę policzy Lunaria: nie musisz znać numeru dnia ani długości cyklu.</p>
        <div class="row2"><label class="sr" for="m-start">Początek obecnego cyklu</label><input type="date" id="m-start" max="${today}" value="${today}"><button class="btn" data-act="add-start" data-from="m-start">Zapisz</button></div>`;
    } else {
      h += `<div class="mine-h"><div class="mine-day">Dziś jest ${cd}. dzień cyklu</div><span class="muted">od ${D.fmtDate(cur)}</span></div>
        <div class="row2"><button class="btn ghost" data-act="new-today"${cur === today ? ' disabled' : ''}>Dziś zaczął się nowy cykl</button></div>`;
    }
    h += `<div class="blk"><h2>Wpis z dnia</h2>
      <div class="row2"><label class="sr" for="m-date">Data wpisu</label><input type="date" id="m-date" max="${today}" value="${f.date}"></div>
      <div class="fld-l" style="margin-top:12px">Energia (1 niska, 5 wysoka)</div><div class="seg5">${opts('e', [1, 2, 3, 4, 5], f.e)}</div>
      <div class="fld-l" style="margin-top:12px">Stres (1 niski, 5 wysoki)</div><div class="seg5">${opts('s', [1, 2, 3, 4, 5], f.s)}</div>
      <div class="fld-l" style="margin-top:12px">Objawy</div><div class="seg5">${D.OBJ.map(v => `<button class="opt" data-mo="${v}" aria-pressed="${String(f.o === v)}">${OBJ_LABEL[v]}</button>`).join('')}</div>
      <div class="row2"><button class="btn" data-act="save-entry">${data.entries[f.date] ? 'Zaktualizuj wpis' : 'Zapisz wpis'}</button>${data.entries[f.date] ? '<button class="btn ghost" data-act="del-entry">Usuń wpis</button>' : ''}</div>
      <p class="hint">Najwięcej uczą krótkie wpisy w pierwszych dniach cyklu i wokół środka. Lunaria sama znajdzie, kiedy kończy się menstruacja i kiedy masz szczyt formy.</p></div>`;
    if (data.starts.length) {
      const rev = data.starts.slice().reverse();
      h += `<div class="blk"><h2>Twoje cykle</h2>` + rev.map((s, i) => {
        const next = rev[i - 1]; // następny początek (starsze są dalej na liście)
        const len = next ? D.dn(next) - D.dn(s) : null;
        return `<div class="cyc"><span>${D.fmtDate(s)} · ${len ? len + ' dni' : 'trwa'}</span><button data-act="del-start" data-iso="${s}" aria-label="Usuń początek cyklu ${D.fmtDate(s)}">Usuń</button></div>`;
      }).join('') + `<p class="hint">Pomyłka w dacie? Usuń ją i dodaj poprawną, bo od niej zależy długość cyklu.</p>
        <div class="fld-l" style="margin-top:10px">Dodaj wcześniejszy cykl</div>
        <div class="row2"><label class="sr" for="m-prev">Początek wcześniejszego cyklu</label><input type="date" id="m-prev" max="${today}"><button class="btn ghost" data-act="add-start" data-from="m-prev">Dodaj</button></div></div>`;
    }
    h += `<div class="blk"><details${st.detOpen ? ' open' : ''}><summary>Kopia zapasowa i usuwanie danych</summary>
      <p class="hint">Dane są tylko w tej przeglądarce. Jeśli wyczyścisz dane przeglądarki albo zmienisz telefon, znikną, więc od czasu do czasu zrób kopię.${D.isPersisted() ? '' : ' <b>Ta przeglądarka nie pozwala teraz na zapis, więc dane przetrwają tylko do zamknięcia karty.</b>'}</p>
      <div class="row2"><button class="btn ghost" data-act="export">Pokaż kopię do skopiowania</button></div>
      <textarea id="m-backup" aria-label="Kopia zapasowa. Skopiuj albo wklej tutaj." placeholder="Tu pojawi się kopia. Żeby wczytać swoją, wklej ją tutaj."></textarea>
      <div class="row2"><button class="btn ghost" data-act="import">Wczytaj wklejoną kopię</button><button class="btn ${st.wipe ? 'warn' : 'ghost'}" data-act="wipe">${st.wipe ? 'Na pewno? Kliknij jeszcze raz' : 'Usuń wszystkie moje dane'}</button></div></details></div>`;
    h = `<p class="msg" id="m-msg" role="status" aria-live="polite"${st.msg ? '' : ' hidden'}>${st.msg || ''}</p>` + h;
    $('mine').innerHTML = h;
    if (st.msg && st.msgFresh) { st.msgFresh = false; $('m-msg').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }
  function mineClick(e) {
    const t = e.target.closest('button'); if (!t) return;
    const today = D.todayIso(); let msg = null, handled = true;
    st.msg = '';
    if (t.dataset.me) st.form.e = +t.dataset.me;
    else if (t.dataset.ms) st.form.s = +t.dataset.ms;
    else if (t.dataset.mo) st.form.o = t.dataset.mo;
    else switch (t.dataset.act) {
      case 'add-start': { const v = $(t.dataset.from).value; msg = D.addStart(v); st.msg = msg || `Zapisano początek cyklu: ${D.fmtDate(v)}.`; break; }
      case 'new-today': msg = D.addStart(today); st.msg = msg || 'Zapisano: dziś zaczął się nowy cykl.'; st.form = null; break;
      case 'del-start': D.removeStart(t.dataset.iso); st.msg = `Usunięto początek cyklu ${D.fmtDate(t.dataset.iso)}.`; st.form = null; break;
      case 'save-entry': msg = D.setEntry(st.form.date, st.form); st.msg = msg || `Zapisano wpis z dnia ${D.fmtDate(st.form.date)}.`; break;
      case 'del-entry': D.removeEntry(st.form.date); st.msg = 'Usunięto wpis.'; st.form = entryForm(st.form.date); break;
      case 'export': st.msg = ''; st.detOpen = true; render(); $('m-backup').value = D.exportJson(); $('m-backup').select(); return;
      case 'import': { const txt = $('m-backup').value; msg = D.importJson(txt); st.msg = msg || 'Wczytano kopię zapasową.'; st.form = null; break; }
      case 'wipe': if (!st.wipe) { st.wipe = true; } else { D.wipe(); st.wipe = false; st.form = null; st.msg = 'Usunięto wszystkie Twoje dane z tej przeglądarki.'; } break;
      default: handled = false;
    }
    if (t.dataset.act !== 'wipe') st.wipe = false;
    if (msg) st.msg = msg;
    st.msgFresh = !!st.msg;
    if (handled) render();
  }
  function bindMine() {
    $('mine').addEventListener('click', mineClick);
    $('mine').addEventListener('toggle', e => { if (e.target.tagName === 'DETAILS') st.detOpen = e.target.open; }, true);
    $('mine').addEventListener('change', e => {
      if (e.target.id === 'm-date' && e.target.value) { st.form = entryForm(e.target.value); st.msg = ''; render(); }
    });
  }

  // ---------- zdarzenia ----------
  function bind() {
    bindMine();
    document.querySelectorAll('[data-sc]').forEach(b => b.addEventListener('click', () => {
      st.sc = +b.dataset.sc; st.day = defaultDay(profileOf(st.sc)); render();
    }));
    $('day').addEventListener('input', e => { st.day = +e.target.value; render(); });
    $('day-minus').addEventListener('click', () => { st.day--; render(); });
    $('day-plus').addEventListener('click', () => { st.day++; render(); });
    $('wheel').addEventListener('click', e => {
      const t = e.target.closest('[data-day]'); if (t && st.sc !== MINE) { st.day = +t.dataset.day; render(); }
    });
    $('legend').addEventListener('click', e => {
      const b = e.target.closest('[data-jump]'); if (b && b.dataset.jump && st.sc !== MINE) { st.day = +b.dataset.jump; render(); }
    });
    $('open-fridge').addEventListener('click', () => { st.view = 'fridge'; render(); $('fr-close').focus(); });
    $('fr-close').addEventListener('click', () => { st.view = 'wheel'; render(); $('open-fridge').focus(); });
    $('fr-edit').addEventListener('click', () => { st.edit = !st.edit; render(); });
    $('fr-minus').addEventListener('click', () => { st.day--; render(); });
    $('fr-plus').addEventListener('click', () => { st.day++; render(); });
    $('fr-why-btn').addEventListener('click', () => { cfg.showWhy = !cfg.showWhy; saveCfg(); render(); });
    $('fr-note-btn').addEventListener('click', () => { st.noteOpen = !st.noteOpen; render(); });
    $('fr-notebox').addEventListener('input', e => {
      if (e.target.id !== 'note-in') return;
      note = { text: e.target.value, date: todayKey() }; saveNote(); render();
    });
    $('fr-notebox').addEventListener('click', e => {
      if (e.target.id !== 'note-clear') return;
      note = { text: '', date: '' }; saveNote(); $('note-in').value = ''; render();
    });
    $('fr-editor').addEventListener('input', e => {
      const k = e.target.dataset.k; if (!k) return;
      if (e.target.dataset.f === 'why') cfg.why[k] = e.target.value;
      else cfg.variants[k][+e.target.dataset.i][e.target.dataset.f] = e.target.value;
      saveCfg(); render();
    });
    $('fr-editor').addEventListener('click', e => {
      const rebuild = () => { saveCfg(); delete $('fr-editor').dataset.built; render(); };
      if (e.target.dataset.add) { cfg.variants[e.target.dataset.add].push(V('', '')); rebuild(); }
      else if (e.target.dataset.del) { const [k, i] = e.target.dataset.del.split(':'); cfg.variants[k].splice(+i, 1); rebuild(); }
      else if (e.target.id === 'ed-reset') { cfg = Object.assign(clone(DEFAULTS), { showWhy: cfg.showWhy }); rebuild(); }
    });
    $('entry-on').addEventListener('change', e => { st.on = e.target.checked; render(); });
    document.querySelectorAll('[data-e]').forEach(b => b.addEventListener('click', () => { st.e = +b.dataset.e; st.on = true; render(); }));
    document.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => { st.s = +b.dataset.s; st.on = true; render(); }));
    document.querySelectorAll('[data-o]').forEach(b => b.addEventListener('click', () => { st.o = b.dataset.o; st.on = true; render(); }));
  }

  function start(saved) {
    st = Object.assign({ sc: 0, day: null, on: false, e: 4, s: 2, o: 'brak', view: 'wheel', edit: false, noteOpen: false, form: null, msg: '', wipe: false, detOpen: false }, saved || {});
    if (!(st.sc >= 0 && st.sc <= MINE)) st.sc = 0;
    if (st.day == null) st.day = defaultDay(profileOf(st.sc));
    bind();
    render();
    window.claude?.hot?.snapshot(() => st);
  }
  if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
})();
