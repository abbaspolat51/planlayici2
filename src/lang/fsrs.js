// FSRS-5 aralıklı tekrar algoritması (gün çözünürlüğünde). React'e bağımlı değil.
// Kaynak: open-spaced-repetition/fsrs4anki — varsayılan ağırlıklar, hedef hatırlama oranı %90.
// Kart durumu (kısa olsun diye dizi): [S kararlılık (gün), D zorluk (1–10), sonraki tekrar günü, son tekrar günü, tekrar sayısı, unutma sayısı]
// S = 0 → kart yeni (henüz hiç değerlendirilmedi).
import { addDays, diffDays, today } from '../logic';

const W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
const DECAY = -0.5;
const FACTOR = 19 / 81;
export const RETENTION = 0.9;
export const MAX_IVL = 3650;
export const GRADES = [[1, 'Bilemedim'], [2, 'Zor'], [3, 'İyi'], [4, 'Kolay']];

const clampD = (d) => Math.min(10, Math.max(1, d));
const r2 = (x) => Math.round(x * 100) / 100;
const initS = (g) => Math.max(0.1, W[g - 1]);
const initD = (g) => clampD(W[4] - Math.exp(W[5] * (g - 1)) + 1);

// t gün sonra hatırlama olasılığı
export const retrievability = (t, S) => (S > 0 ? Math.pow(1 + FACTOR * (t / S), DECAY) : 0);
const ivlOf = (S) => Math.min(MAX_IVL, Math.max(1, Math.round((S / FACTOR) * (Math.pow(RETENTION, 1 / DECAY) - 1))));

function nextD(D, g) {
  const d1 = D - W[6] * (g - 3) * ((10 - D) / 9);
  return clampD(W[7] * initD(4) + (1 - W[7]) * d1);
}
function recallS(D, S, R, g) {
  const hard = g === 2 ? W[15] : 1, easy = g === 4 ? W[16] : 1;
  return S * (1 + Math.exp(W[8]) * (11 - D) * Math.pow(S, -W[9]) * (Math.exp(W[10] * (1 - R)) - 1) * hard * easy);
}
function forgetS(D, S, R) {
  return Math.min(S, W[11] * Math.pow(D, -W[12]) * (Math.pow(S + 1, W[13]) - 1) * Math.exp(W[14] * (1 - R)));
}
const sameDayS = (S, g) => S * Math.exp(W[17] * (g - 3 + W[18]));

export const newCard = (due = today()) => [0, 0, due, '', 0, 0];
export const isNew = (c) => !c || !(c[0] > 0);

// Bir karta g (1–4) notu verildiğinde yeni durum ve aralık (gün)
export function schedule(c, g, td = today()) {
  let S, D;
  const reps = (c && c[4]) || 0, lapses = (c && c[5]) || 0;
  if (isNew(c)) {
    S = initS(g); D = initD(g);
  } else {
    const t = c[3] ? Math.max(0, diffDays(c[3], td)) : 0;
    const R = retrievability(t, c[0]);
    D = nextD(c[1], g);
    if (t === 0) S = sameDayS(c[0], g);
    else S = g === 1 ? forgetS(c[1], c[0], R) : recallS(c[1], c[0], R, g);
  }
  S = Math.max(0.1, S);
  // Bilemedim → bugün oturumda tekrar gelir, yarın yeniden sorulur
  let ivl = g === 1 ? 1 : ivlOf(S);
  return { card: [r2(S), r2(D), addDays(td, ivl), td, reps + 1, lapses + (g === 1 && !isNew(c) ? 1 : 0)], ivl };
}

// Düğmelerin altında görünecek aralıklar: Zor ≤ İyi < Kolay olacak şekilde düzeltilir
export function previews(c, td = today()) {
  const out = {};
  for (const [g] of GRADES) out[g] = schedule(c, g, td).ivl;
  out[3] = Math.max(out[3], out[2]);
  out[4] = Math.max(out[4], out[3] + 1);
  return out;
}
export function gradeFixed(c, g, td = today()) {
  const r = schedule(c, g, td);
  const p = previews(c, td);
  if (g > 1 && p[g] !== r.ivl) { r.ivl = p[g]; r.card[2] = addDays(td, p[g]); }
  return r;
}

export const ivlText = (n) => (n < 1 ? 'bugün' : n === 1 ? '1 gün' : n < 30 ? n + ' gün' : n < 365 ? Math.round(n / 30) + ' ay' : (Math.round(n / 36.5) / 10).toString().replace('.', ',') + ' yıl');

// Eski kutu sisteminden ([kutu, tekrar günü]) FSRS durumuna
const OLD_IVL = [0, 1, 2, 4, 8, 16, 32];
export function migrateCard(c) {
  if (!Array.isArray(c)) return null;
  if (c.length >= 6) return c;
  const box = Math.max(0, Math.min(6, +c[0] || 0));
  const due = String(c[1] || today());
  if (!box) return newCard(due);
  const S = Math.max(1, OLD_IVL[box]);
  return [S, 5, due, addDays(due, -OLD_IVL[box]), box, 0];
}
