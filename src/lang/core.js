// Dil dersleri (İngilizce, Almanca): ders ilerleyişi, FSRS tekrar kartları, kelime arama,
// metin kapsama yüzdesi, seviye testi. React'e bağımlı değil.
import { today, addDays, diffDays } from '../logic';
import { newCard, isNew, gradeFixed, retrievability } from './fsrs';

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
export const LEVEL_TR = { A1: 'Başlangıç', A2: 'Temel', B1: 'Orta', B2: 'Orta üstü', C1: 'İleri', C2: 'Ustalık' };
export const LEVEL_DESC = {
  A1: 'Hiç bilmiyorum ya da çok az biliyorum',
  A2: 'Basit cümleler kurabiliyorum',
  B1: 'Günlük konuları anlıyorum, kendimi ifade edebiliyorum',
  B2: 'Haberleri, makaleleri büyük ölçüde anlıyorum',
  C1: 'Akademik ve iş metinlerini rahat okuyorum',
  C2: 'Neredeyse ana dil gibi',
};
// Bir kelime "yerleşti" sayılır: kararlılığı (S) en az bu kadar gün
export const MATURE = 21;
// Okuma için ideal bilinen kelime oranı (Hu ve Nation)
export const READ_MIN = 95, READ_MAX = 98;

const L_ = 'A-Za-zÀ-ÖØ-öø-ÿĞğİıŞşÇçÜüÖöÄäß';
const WORD_RE = new RegExp('[' + L_ + ']+(?:[-\'’][' + L_ + ']+)*', 'g');
// Kısa anlam (sınav seçenekleri için): ilk ";" öncesi, parantezsiz
export const shortTr = (tr) => String(tr || '').split(';')[0].replace(/\s*\(.*?\)\s*/g, ' ').trim() || String(tr || '');

// Metni dokunulabilir parçalara böl: [{ pre, word, post, at (metindeki konumu) }]
export function segments(text) {
  const out = [];
  let last = 0;
  let m;
  WORD_RE.lastIndex = 0;
  while ((m = WORD_RE.exec(text))) {
    const between = text.slice(last, m.index);
    if (out.length) out[out.length - 1].post += between;
    out.push({ pre: out.length ? '' : between, word: m[0], post: '', at: m.index });
    last = m.index + m[0].length;
  }
  if (out.length) out[out.length - 1].post += text.slice(last);
  return out;
}
// Cümle aralıkları: [{ s, e, text }]
export function sentences(text) {
  const out = [];
  const re = /[^.!?…\n]+[.!?…]*["”’)]*\s*/g;
  let m;
  while ((m = re.exec(text))) {
    if (m[0].trim()) out.push({ s: m.index, e: m.index + m[0].length, text: m[0].trim() });
  }
  return out;
}

const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const dayPick = (arr, seed) => arr[hashStr(String(seed)) % arr.length];
export const monthKey = (d = today()) => d.slice(0, 7);

// cfg: { key, sys, name, short, flag, color, tts, routineName, stripS, data: { LESSONS, DICT, DISP, FORMS, NAMES } }
export function makeLang(cfg) {
  const { LESSONS, DICT, FORMS, NAMES } = cfg.data;
  const DISP = cfg.data.DISP || {};
  // Tekrar metinleri: { id, lv, n, after (ders sırası), title, tr, text, words } — after dersi bitince açılır
  const REVIEWS = cfg.data.REVIEWS || [];
  const NAME_SET = new Set(NAMES);
  const clean = (w) => {
    let s = String(w).toLowerCase().replace(/’/g, "'");
    if (cfg.stripS) s = s.replace(/'s$/, '').replace(/s'$/, 's');
    return s;
  };
  const isName = (raw) => /^[A-ZÇĞİÖŞÜÄ]/.test(raw) && NAME_SET.has(String(raw).replace(cfg.stripS ? /['’]s$/ : /$^/, '').toLowerCase());
  const disp = (lm) => DISP[lm] || lm;

  // Bir kelimenin anlamı: { lm (kök), tr (anlam), form (metindeki biçim), disp } ya da { name: true }
  function lookup(raw) {
    if (isName(raw)) return { name: true, word: raw.replace(/['’]s$/, '') };
    const w = clean(raw);
    const lm = DICT[w] ? w : FORMS[w];
    if (lm && DICT[lm]) return { lm, tr: DICT[lm], form: w !== lm ? w : null, disp: disp(lm) };
    if (w.includes('-')) {
      const parts = w.split('-').filter(Boolean).map((p) => {
        const l = DICT[p] ? p : FORMS[p];
        return l && DICT[l] ? { lm: l, tr: DICT[l] } : null;
      }).filter(Boolean);
      if (parts.length) return { lm: w, tr: parts.map((p) => disp(p.lm) + ': ' + p.tr).join(' · '), parts, disp: w };
    }
    return null;
  }

  const firstOf = (lv) => LESSONS.findIndex((x) => x.lv === lv);
  const levelIds = (lv) => LESSONS.map((x, i) => (x.lv === lv ? i : -1)).filter((i) => i >= 0);
  function levelProgress(cur) {
    const i = Math.min(cur, LESSONS.length - 1);
    const L = LESSONS[i];
    return { lv: L.lv, n: L.n, of: LESSONS.filter((x) => x.lv === L.lv).length };
  }
  const doneToday = (E, td = today()) => E.day === td;
  const currentIndex = (E) => Math.min(E.cur || 0, LESSONS.length);
  const finishedAll = (E) => (E.cur || 0) >= LESSONS.length;
  const levelDone = (E, lv) => levelIds(lv).every((i) => E.done && E.done[i]);

  // ---------- istatistik ----------
  // stats[gün] = [tekrar, doğru, yeni ders, dakika]
  function bump(d, i, n = 1, td = today()) {
    d.stats = d.stats || {};
    const s = d.stats[td] || (d.stats[td] = [0, 0, 0, 0]);
    while (s.length < 4) s.push(0);
    s[i] += n;
  }
  function statsBetween(E, a, b) {
    const o = [0, 0, 0, 0];
    for (const [d, s] of Object.entries(E.stats || {})) if (d >= a && d <= b) s.forEach((v, i) => { o[i] += +v || 0; });
    return o;
  }

  // ---------- kartlar ----------
  const baseId = (id) => String(id).replace(/\|r$/, '');
  const isRev = (id) => /\|r$/.test(id);
  const isWordId = (id) => !isRev(id) && !String(id).startsWith('c:');

  // Ders bitti: ilerle, yeni kelimeleri "İyi" olarak değerlendirilmiş kart yap (yarın ilk tekrar)
  function completeLesson(d, idx, td = today()) {
    const L = LESSONS[idx];
    if (!L) return d;
    d.done = d.done || {};
    d.cards = d.cards || {};
    if (!d.done[idx]) { d.done[idx] = td; bump(d, 2, 1, td); }
    d.cur = Math.max(d.cur || 0, idx + 1);
    d.day = td;
    d.picked = true;
    for (const w of L.words) {
      if (d.cards[w] && !isNew(d.cards[w])) continue;
      const c = gradeFixed(null, 3, td).card;
      c[2] = addDays(td, 1);
      d.cards[w] = c;
    }
    return d;
  }
  // Seviye seç: sıradaki ders o seviyenin ilk dersi olur (bugünkü ders kilidi açılır)
  function pickLevel(d, lv) {
    const i = firstOf(lv);
    if (i < 0) return d;
    d.cur = i;
    d.day = '';
    d.picked = true;
    return d;
  }

  // Kartın yüzleri. Ön yüz soru, arka yüz cevap.
  function cardFace(E, id) {
    const rev = isRev(id), b = baseId(id);
    if (b.startsWith('c:')) {
      const c = (E.custom || {})[b];
      if (!c) return null;
      return rev
        ? { rev, custom: c, q: c.b, a: c.f, ex: blankOut(c.x, c.f), say: c.f, sayQ: false, src: c.src }
        : { rev, custom: c, q: c.f, a: c.b, ex: c.x, say: c.f, sayQ: true, src: c.src };
    }
    if (!DICT[b]) return null;
    const ex = (E.ctx || {})[b] || exampleOf(b);
    return rev
      ? { rev, lm: b, q: DICT[b], a: disp(b), ex: blankWord(ex, b), say: disp(b), sayQ: false }
      : { rev, lm: b, q: disp(b), a: DICT[b], ex, say: disp(b), sayQ: true };
  }
  // Cümlede kelimeyi (her çekimiyle) boşluğa çevir: ters kartta cevabı ele vermesin
  function blankWord(s, lm) {
    if (!s) return '';
    return segments(s).map((x) => { const k = lookup(x.word); return x.pre + (k && k.lm === lm ? '_____' : x.word) + x.post; }).join('');
  }
  function blankOut(s, f) {
    if (!s || !f) return s || '';
    const parts = String(f).toLowerCase().split(/\s+/).filter((p) => p.length > 2);
    return segments(s).map((x) => x.pre + (parts.includes(x.word.toLowerCase()) ? '_____' : x.word) + x.post).join('');
  }

  // Bir karta not ver (1 Bilemedim, 2 Zor, 3 İyi, 4 Kolay)
  function gradeCard(d, id, g, td = today()) {
    d.cards = d.cards || {};
    const r = gradeFixed(d.cards[id], g, td);
    d.cards[id] = r.card;
    bump(d, 0, 1, td);
    if (g > 1) bump(d, 1, 1, td);
    // İlk başarılı tekrardan sonra ters yön kartı açılır (anlam → kelime)
    const rid = id + '|r';
    if (g >= 3 && !isRev(id) && (!d.opt || d.opt.rev !== false) && !d.cards[rid]) d.cards[rid] = newCard(addDays(td, 1));
    return r;
  }
  function dueCards(E, td = today()) {
    const C = E.cards || {};
    const ids = Object.keys(C).filter((id) => C[id][2] <= td && (E.opt && E.opt.rev === false ? !isRev(id) : true) && cardFace(E, id));
    const score = (id) => {
      const c = C[id];
      if (isNew(c)) return 2;
      return retrievability(Math.max(0, diffDays(c[3] || td, td)), c[0]);
    };
    return ids.sort((a, b) => score(a) - score(b));
  }
  // Destedeki kelimeler (metinde "biliyorum" sayılanlar)
  function knownSet(E) {
    const s = new Set();
    for (const id of Object.keys(E.cards || {})) if (isWordId(id)) s.add(id);
    return s;
  }
  const learnedCount = (E) => Object.keys(E.cards || {}).filter(isWordId).length;
  const masteredCount = (E) => Object.entries(E.cards || {}).filter(([id, c]) => isWordId(id) && c[0] >= MATURE).length;
  function retention(E, days = 30, td = today()) {
    const s = statsBetween(E, addDays(td, -days + 1), td);
    return s[0] ? Math.round((s[1] / s[0]) * 100) : null;
  }

  // Metinden "Desteye ekle": kelime, geçtiği cümleyle kart olur
  function addWord(d, lm, sentence, td = today()) {
    d.cards = d.cards || {};
    d.ctx = d.ctx || {};
    if (sentence) d.ctx[lm] = String(sentence).slice(0, 220);
    if (d.cards[lm]) return 'var';
    d.cards[lm] = newCard(td);
    return 'ok';
  }
  // Kendi kartın (Cambly kelimesi, kalıp): ön yüz, arka yüz, örnek
  function addCustom(d, f, b, x, src, td = today()) {
    const front = String(f || '').trim(), back = String(b || '').trim();
    if (!front || !back) return 'bos';
    const id = 'c:' + front.toLowerCase().slice(0, 80);
    d.custom = d.custom || {};
    d.cards = d.cards || {};
    const had = !!d.custom[id];
    d.custom[id] = { f: front, b: back, x: String(x || '').slice(0, 220), src: src || 'kendi', d: (d.custom[id] && d.custom[id].d) || td };
    if (!d.cards[id]) d.cards[id] = newCard(td);
    return had ? 'var' : 'ok';
  }

  let FIRST = null;
  function firstLesson(w) {
    if (!FIRST) {
      FIRST = {};
      LESSONS.forEach((L, i) => L.words.forEach((x) => { if (FIRST[x] === undefined) FIRST[x] = i; }));
    }
    return FIRST[w];
  }
  function exampleOf(w) {
    const i = firstLesson(w);
    return i === undefined ? '' : (LESSONS[i].ex || {})[w] || '';
  }
  // Kelimenin seviyesi: içe aktarılan resmî listede (Oxford / Goethe) varsa oradan, yoksa ilk geçtiği dersin seviyesi
  const wordLevel = (lm, lw) => {
    if (lw && lw[lm] && lw[lm][0]) return lw[lm][0];
    const i = firstLesson(lm);
    return i === undefined ? null : LESSONS[i].lv;
  };

  // ---------- metin kapsama ----------
  const TOK = {};
  function textTokens(text) {
    const out = [];
    for (const s of segments(text)) {
      const k = lookup(s.word);
      if (k && k.name) continue;
      if (k && k.parts) { out.push(...k.parts.map((p) => p.lm)); continue; }
      out.push(k ? k.lm : null);
    }
    return out;
  }
  // idx: ders sırası ya da "r…" tekrar metni kimliği
  function lessonTokens(idx) {
    if (!TOK[idx]) TOK[idx] = textTokens(typeof idx === 'string' ? (REVIEWS.find((r) => r.id === idx) || {}).text || '' : LESSONS[idx].text);
    return TOK[idx];
  }
  // Tekrar metinleri: hangileri açık (bağlı olduğu ders bitti ya da geçildi)
  const reviewOpen = (E, R) => !!(E.done && E.done[R.after]) || (E.cur || 0) > R.after;
  const openReviews = (E) => REVIEWS.filter((R) => reviewOpen(E, R));
  const unreadReviews = (E) => openReviews(E).filter((R) => !(E.rdone || {})[R.id]);
  function readReview(d, id, td = today()) {
    d.rdone = d.rdone || {};
    if (!d.rdone[id]) bump(d, 2, 0, td);
    d.rdone[id] = td;
    return d;
  }
  // Bu metindeki kelimelerin yüzde kaçını biliyorsun (destedeki kelimelere göre)
  function coverage(known, idx) {
    const toks = lessonTokens(idx);
    if (!toks.length) return 100;
    let k = 0;
    for (const lm of toks) if (lm && known.has(lm)) k++;
    return (k / toks.length) * 100;
  }
  // Okuma önerisi: açık derslerden bilinen kelime oranı %95–98 aralığına en yakın olanı
  function suggestReading(E, known = knownSet(E)) {
    const cur = currentIndex(E);
    let best = null;
    for (let i = 0; i <= Math.min(cur, LESSONS.length - 1); i++) {
      const p = coverage(known, i);
      const inRange = p >= READ_MIN && p <= READ_MAX;
      const dist = inRange ? 0 : Math.min(Math.abs(p - READ_MIN), Math.abs(p - READ_MAX));
      const score = dist + (E.done && E.done[i] ? 0.5 : 0); // okunmamış olan öne
      if (p > 99.5) continue;
      if (!best || score < best.score) best = { i, p, score, inRange };
    }
    // Okunmamış tekrar metinleri de aday (kelimelerin hepsi bilindiği için genelde %95+ olur)
    for (const R of unreadReviews(E)) {
      const p = coverage(known, R.id);
      const inRange = p >= READ_MIN && p <= READ_MAX;
      const score = (inRange ? 0 : Math.min(Math.abs(p - READ_MIN), Math.abs(p - READ_MAX))) - 0.25;
      if (!best || score < best.score) best = { i: R.id, review: R, p, score, inRange };
    }
    return best;
  }

  // ---------- içe aktarılan resmî listeler (Oxford 3000/5000, Oxford Phrase List, Goethe) ----------
  // Liste kelimesinin uygulamadaki karşılığı: sözlükte varsa kök
  function listLemma(w) {
    const k = lookup(String(w).split(/\s+/)[0]);
    return k && k.lm && !k.parts && !k.name && !/\s/.test(w) ? k.lm : null;
  }
  // Seviye başına: listede kaç kelime, kaçı destede, kaçının anlamı uygulamada var
  function listCoverage(E) {
    const out = {};
    const C = E.cards || {};
    for (const [w, v] of Object.entries(E.lw || {})) {
      const lv = v[0] || '?';
      const o = out[lv] || (out[lv] = { n: 0, deck: 0, known: 0 });
      o.n++;
      const lm = listLemma(w);
      if ((lm && C[lm]) || C['c:' + w]) o.deck++;
      if (lm || v[1]) o.known++;
    }
    return out;
  }
  // Listeden desteye: o seviyedeki, destede olmayan ilk n kelime (anlamı olanlar)
  function addFromList(d, lv, n, td = today()) {
    let k = 0;
    for (const [w, v] of Object.entries(d.lw || {})) {
      if (k >= n) break;
      if (lv && v[0] !== lv) continue;
      const lm = listLemma(w);
      if (lm) { if (!d.cards[lm]) { d.cards[lm] = newCard(td); k++; } continue; }
      if (v[1] && !(d.custom || {})['c:' + w]) { addCustom(d, w, v[1], '', 'liste', td); k++; }
    }
    return k;
  }

  // ---------- sınav ----------
  const shuffle = (a, rnd = Math.random) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Her kelime için 4 seçenek (yakın derslerden çeldiriciler)
  function quizFor(idx, rnd = Math.random) {
    const L = LESSONS[idx];
    const pool = [];
    for (let i = Math.max(0, idx - 12); i < Math.min(LESSONS.length, idx + 12); i++) pool.push(...LESSONS[i].words);
    return L.words.map((w) => meaningQ(w, pool, rnd));
  }
  function meaningQ(w, pool, rnd = Math.random) {
    const right = shortTr(DICT[w]);
    const opts = [right];
    for (const o of shuffle(pool.slice(), rnd)) {
      if (opts.length >= 4) break;
      const s = shortTr(DICT[o]);
      if (o !== w && s && !opts.includes(s)) opts.push(s);
    }
    return { kind: 'anlam', w, right, opts: shuffle(opts, rnd) };
  }
  // Boşluk doldurma: kelimenin ders cümlesindeki biçimi boşluğa
  function clozeQ(w, others, rnd = Math.random) {
    const s = exampleOf(w);
    if (!s) return null;
    let form = null;
    const text = segments(s).map((x) => { const k = lookup(x.word); if (!form && k && k.lm === w) { form = x.word; return x.pre + '_____' + x.post; } return x.pre + x.word + x.post; }).join('');
    if (!form || segments(s).length < 4) return null;
    const opts = [form];
    for (const o of shuffle(others.slice(), rnd)) {
      if (opts.length >= 4) break;
      const os = exampleOf(o);
      const seg = os && segments(os).find((x) => { const k = lookup(x.word); return k && k.lm === o; });
      const f = seg ? seg.word : disp(o);
      if (o !== w && f && !opts.map((x) => x.toLowerCase()).includes(f.toLowerCase())) opts.push(f);
    }
    if (opts.length < 4) return null;
    return { kind: 'bosluk', w, text, right: form, opts: shuffle(opts, rnd) };
  }
  // Seviye testi: bir seviyeden 3 anlam + 2 boşluk doldurma sorusu
  function placementSet(lv, rnd = Math.random) {
    const words = [];
    for (const i of levelIds(lv)) for (const w of LESSONS[i].words) if (firstLesson(w) === i && w.length >= 4 && DICT[w]) words.push(w);
    const pick = shuffle(words.slice(), rnd);
    const qs = [];
    for (const w of pick) { if (qs.length >= 3) break; qs.push(meaningQ(w, words, rnd)); }
    for (const w of pick.slice(3)) {
      if (qs.length >= 5) break;
      const q = clozeQ(w, words, rnd);
      if (q) qs.push(q);
    }
    return qs.map((q) => ({ ...q, lv }));
  }

  // Rutin zinciri: aç → rutini (eski zinciriyle) ekle; kapat → zinciri sakla, rutini kaldır
  const findRoutine = (routines) => (routines.items || []).find((r) => r.sys === cfg.sys);
  function setOn(update, st, on, rid) {
    const E = st[cfg.key] || {};
    const r = findRoutine(st.routines);
    if (on) {
      update(cfg.key, (d) => { d.on = true; });
      if (!r) {
        update('routines', (d) => {
          d.items.push({ id: rid(), sys: cfg.sys, name: cfg.routineName, done: (E.chain || []).slice(), color: cfg.color, rTime: E.time || '' });
        });
      }
    } else {
      update(cfg.key, (d) => { d.on = false; if (r) d.chain = (r.done || []).slice(-1000); });
      if (r) update('routines', (d) => { d.items = d.items.filter((x) => x.sys !== cfg.sys); });
    }
  }
  function markRoutine(update, td = today()) {
    update('routines', (d) => {
      const r = d.items.find((x) => x.sys === cfg.sys);
      if (r && !r.done.includes(td)) r.done.push(td);
    });
  }

  return {
    ...cfg, LESSONS, DICT, DISP, LEVELS, LEVEL_TR, clean, isName, disp, lookup, segments, firstOf, levelIds, levelProgress, doneToday,
    currentIndex, finishedAll, levelDone, completeLesson, pickLevel, gradeCard, dueCards, cardFace, knownSet, learnedCount,
    masteredCount, retention, statsBetween, bump, addWord, addCustom, firstLesson, exampleOf, wordLevel, lessonTokens, coverage,
    suggestReading, quizFor, placementSet, findRoutine, setOn, markRoutine, isRev, baseId, isWordId,
    REVIEWS, textTokens, reviewOpen, openReviews, unreadReviews, readReview, listLemma, listCoverage, addFromList,
  };
}
