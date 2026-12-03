// Resmî kelime / kalıp listelerini içe aktarma (Oxford 3000/5000, Oxford Phrase List, Goethe-Zertifikat listeleri).
// Listeler telifli olduğu için uygulamaya gömülmez: kullanıcı kendi indirdiği listeyi yapıştırır ya da dosyadan seçer,
// liste yalnızca kendi hesabında saklanır.
const LV = /^(A1|A2|B1|B2|C1|C2)$/i;
// Oxford listelerindeki sözcük türü kısaltmaları
const POS = new Set(['n', 'v', 'adj', 'adv', 'prep', 'pron', 'conj', 'det', 'exclam', 'number', 'modal', 'auxiliary', 'article',
  'indefinite', 'definite', 'infinitive', 'marker', 'ordinal', 'linking', 'phr', 'pl', 'sing', 'abbr', 'n.', 'v.', 'adj.', 'adv.', 'prep.',
  'pron.', 'conj.', 'det.', 'exclam.', 'number.', 'modal v.', 'auxiliary v.', 'indefinite article', 'definite article', 'infinitive marker']);
const ARTICLE = /^(der|die|das|die\s*\(pl\.?\))\s+/i;

export const LIST_LINKS = {
  eng: [
    ['Oxford 3000 ve 5000 (seviyeli kelime listesi)', 'https://www.oxfordlearnersdictionaries.com/wordlists/oxford3000-5000'],
    ['Oxford Phrase List (kalıplar)', 'https://www.oxfordlearnersdictionaries.com/wordlists/oxford-phrase-list'],
  ],
  deu: [
    ['Goethe-Zertifikat A1 Wortliste', 'https://www.goethe.de/pro/relaunch/prf/de/A1_SD1_Wortliste_02.pdf'],
    ['Goethe-Zertifikat A2 Wortliste', 'https://www.goethe.de/pro/relaunch/prf/de/Goethe-Zertifikat_A2_Wortliste.pdf'],
    ['Goethe-Zertifikat B1 Wortliste', 'https://www.goethe.de/pro/relaunch/prf/de/Goethe-Zertifikat_B1_Wortliste.pdf'],
  ],
};

const cleanWord = (s, de) => {
  let w = String(s || '').replace(/[·•|*]/g, '').replace(/\(.*?\)/g, ' ').replace(/^[\s\d.)\-–]+/, '').trim();
  if (de) w = w.replace(ARTICLE, '').split(',')[0].trim();
  else w = w.split(',')[0].trim();
  w = w.replace(/[.:;!?]+$/, '').replace(/\d+$/, '').trim();
  return w;
};

// Metni satır satır oku. Desteklenen biçimler:
//   Oxford PDF kopyası:  "abandon v. B2  ability n. A2"   (bir satırda birden çok kayıt olabilir)
//   Seviye başlığı:      "A2" satırından sonra gelen her şey A2
//   Anlamlı:             "commute = işe gidip gelmek"  ya da  "commute; B1; işe gidip gelmek"  ya da sekmeyle
//   Goethe:              "der Abend, -e"  /  "ab·fahren, fährt ab, fuhr ab, ist abgefahren"
export function parseList(text, { lang = 'eng', kind = 'kelime', defLv = '' } = {}) {
  const de = lang === 'deu';
  const out = new Map();
  let cur = defLv;
  const put = (w, lv, m) => {
    const word = kind === 'kalip' ? String(w).trim().replace(/\s+/g, ' ') : cleanWord(w, de);
    if (!word || word.length > 60 || (word.length < 2 && !/^[aI]$/i.test(word))) return;
    if (kind === 'kelime' && word.split(/\s+/).length > 3) return; // örnek cümleler
    const key = kind === 'kalip' ? word : word.toLowerCase();
    const old = out.get(key);
    out.set(key, [key, (lv || (old && old[1]) || cur || '').toUpperCase(), (m || (old && old[2]) || '').trim()]);
  };
  for (const raw of String(text || '').replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (LV.test(line)) { cur = line.toUpperCase(); continue; }
    // Anlamlı satır
    const sep = line.match(/^(.+?)\s*(?:=|\t|;| — | – )\s*(.+)$/);
    if (sep) {
      const rest = sep[2].split(/\s*(?:;|\t)\s*/);
      let lv = '', m = '';
      for (const r of rest) { if (LV.test(r)) lv = r; else if (!m) m = r; }
      const lvIn = sep[1].match(/\s(A1|A2|B1|B2|C1|C2)\s*$/i);
      put(lvIn ? sep[1].slice(0, lvIn.index) : sep[1], lv || (lvIn && lvIn[1]), m);
      continue;
    }
    // Oxford biçimi: seviye kodlarına göre parçala
    const toks = line.split(/\s+/);
    if (toks.some((x) => LV.test(x.replace(/[,.]$/, '')))) {
      let seg = [];
      for (const tk of toks) {
        const tv = tk.replace(/[,.]$/, '');
        if (LV.test(tv)) {
          const words = [];
          for (const s of seg) { const b = s.replace(/,$/, ''); if (POS.has(b.toLowerCase()) || POS.has(b.toLowerCase() + '.')) break; words.push(s); }
          if (words.length) put(kind === 'kalip' ? words.join(' ') : words[0], tv, '');
          seg = [];
        } else seg.push(tk);
      }
      continue;
    }
    // Goethe ya da düz liste: satır başındaki sözcük (sondaki sözcük türü kısaltmaları atılır)
    const first = line.split(/\s{2,}/)[0].split(/\s+/);
    while (first.length > 1 && POS.has(first[first.length - 1].replace(/,$/, '').toLowerCase())) first.pop();
    put(kind === 'kalip' ? line : first.join(' '), '', '');
  }
  return [...out.values()];
}
