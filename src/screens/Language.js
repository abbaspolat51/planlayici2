// Dil dersleri ekranı (İngilizce, Almanca): her gün bir ders (A1 → C2).
// Bugünkü plan: 1) FSRS kelime tekrarı  2) yeni ders (kelimeler → metin → kartlar → sınav)  3) 1 dakikalık konuşma.
// Metinde kelimeye dokununca anlam + "Desteye ekle"; metin sesli okunurken cümle cümle vurgulanır.
// Araçlar: kelime defteri, dersler (%X biliyorsun), seviye testi, Cambly kelimeleri, konuşma kayıtları, aylık değerlendirme,
// seviye sonu görevi, öğrenme planı (dil bölümünde geçen süre hedef pilini doldurur).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, BackHandler, Platform, AppState, TextInput, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { useStore } from '../store';
import { useTheme, alpha } from '../theme';
import { T, Mute, H2, H3, Card, Btn, Chip, Row, Field, TimeField, Bar, Empty, ListRow, IconBtn, Switch, SectionHead, Grid, Battery, Check, Seg, useUI } from '../ui';
import { useGo, useScrollTop } from '../components';
import { today, rid, isTime, streak, fmtD, addDays, AY, goalProgress, fmtAmount, tmState, hm } from '../logic';
import { LEVELS, LEVEL_TR, LEVEL_DESC, MATURE, READ_MIN, READ_MAX, sentences, monthKey } from '../lang/core';
import { GRADES, previews, ivlText, isNew } from '../lang/fsrs';
import { LANGS } from '../lang';
import { TalkScreen, ExitTask } from './LangTalk';
import { LIST_LINKS, parseList } from '../lang/lists';
import { progOn, progSteps, progMonth, phaseOf, rangeMins } from '../lang/program';
import { ProgramCard, ProgramScreen, GrammarScreen, SkillScreen, WriteScreen, SpeakScreen, RunBanner } from './LangProgram';

const LV_COLORS = ['#1E9460', '#2E8B57', '#2F63D9', '#4A55C8', '#7A4FE0', '#C8326E'];
const LV_COLORS_DARK = ['#5FD49A', '#7BD69B', '#8CB0FF', '#A3ABFF', '#BDA2FF', '#FF8AB8'];
const lvColor = (t, lv) => (t.dark ? LV_COLORS_DARK : LV_COLORS)[LEVELS.indexOf(lv)] || (t.dark ? '#8CB0FF' : '#2F63D9');
const accentOf = (G, t) => (t.dark ? G.colorDark : G.color);
// Hedef için tahmini toplam çalışma saati (sıfırdan; Cambridge "guided learning hours" yaklaşık değerleri)
const LV_HOURS = { A2: 200, B1: 400, B2: 600, C1: 800, C2: 1100 };

// ---------- sesli okuma ----------
export function speak(text, lang) {
  try {
    Speech.stop();
    Speech.speak(String(text), { language: lang, rate: Platform.OS === 'web' ? 0.9 : 0.85 });
  } catch (e) { /* ses yoksa sessiz geç */ }
}
const stopSpeech = () => { try { Speech.stop(); } catch (e) { /* yok */ } };
function SpeakBtn({ G, text, size = 20, label = 'Sesli oku' }) {
  const t = useTheme();
  return <IconBtn name="volume-high-outline" size={size} color={t.accT} label={label} onPress={() => speak(text, G.tts)} />;
}

// Metni cümle cümle okur; okunan cümle (ve destekleyen cihazlarda okunan kelime) vurgulanır
function useKaraoke(G, text) {
  const [cur, setCur] = useState(null); // { s, e, w }
  const token = useRef(0);
  const sents = useMemo(() => sentences(text), [text]);
  const stop = () => { token.current++; stopSpeech(); setCur(null); };
  const play = (from = 0) => {
    const my = ++token.current;
    stopSpeech();
    const step = (i) => {
      if (token.current !== my) return;
      if (i >= sents.length) { setCur(null); return; }
      const x = sents[i];
      setCur({ s: x.s, e: x.e, w: -1, i });
      try {
        Speech.speak(x.text, {
          language: G.tts, rate: Platform.OS === 'web' ? 0.9 : 0.85,
          onBoundary: (ev) => { if (token.current === my && ev && ev.charIndex !== undefined) setCur({ s: x.s, e: x.e, w: x.s + (text.slice(x.s).length - text.slice(x.s).trimStart().length) + ev.charIndex, i }); },
          onDone: () => step(i + 1),
          onError: () => step(i + 1),
        });
      } catch (e) { setCur(null); }
    };
    step(from);
  };
  useEffect(() => () => { token.current++; stopSpeech(); }, []);
  return { cur, play, stop, playing: !!cur, sents };
}

// Koyu kart üzerindeki düğme
function HeroBtn({ title, icon, onPress, solid, color }) {
  const t = useTheme();
  const fg = solid ? color || t.hero : '#fff';
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 16, borderRadius: t.rb, flexDirection: 'row', alignItems: 'center', gap: 6,
        backgroundColor: solid ? '#fff' : 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: solid ? '#fff' : 'rgba(255,255,255,0.4)', opacity: pressed ? 0.8 : 1 })}>
      <Ionicons name={icon} size={18} color={fg} />
      <Text style={{ color: fg, fontWeight: '800', fontSize: 15 }}>{title}</Text>
    </Pressable>
  );
}

function LvBadge({ lv, big }) {
  const t = useTheme();
  const c = LV_COLORS[LEVELS.indexOf(lv)] || '#2F63D9';
  return (
    <View style={{ backgroundColor: alpha(c, t.dark ? 0.28 : 0.14), borderRadius: 999, paddingHorizontal: big ? 12 : 9, paddingVertical: big ? 5 : 3 }}>
      <Text style={{ color: t.dark ? '#fff' : c, fontWeight: '800', fontSize: big ? 15 : 12.5 }}>{lv}</Text>
    </View>
  );
}

// "%X biliyorsun" rozeti: %95–98 yeşil (okumaya ideal), altı sarı, üstü gri (kolay)
function CovBadge({ p, sm }) {
  const t = useTheme();
  const ok = p >= READ_MIN && p <= READ_MAX, low = p < READ_MIN;
  const c = ok ? t.grn : low ? (t.yelT || t.yel) : t.mute;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: alpha(ok ? t.grn : low ? t.yel : t.mute, 0.15), borderRadius: 999, paddingHorizontal: sm ? 7 : 10, paddingVertical: sm ? 2 : 4 }}>
      <Ionicons name={ok ? 'book' : low ? 'alert-circle-outline' : 'checkmark-done'} size={sm ? 12 : 14} color={c} />
      <Text style={{ fontSize: sm ? 11.5 : 13, fontWeight: '800', color: c }}>{'%' + Math.floor(p)}</Text>
    </View>
  );
}

// ---------- dil bölümünde geçen süre → çalışma kaydı (hedef pilleri) ----------
// Ekran açık ve son 2 dakikada dokunulmuşsa her dakika "İngilizce" / "Almanca" dersine yazılır. Pomodoro çalışıyorsa sayılmaz (çift sayım olmasın).
function useLangClock(G, active) {
  const { st, update } = useStore();
  const touch = useRef(Date.now());
  const acc = useRef(0);
  const stRef = useRef(st);
  stRef.current = st;
  useEffect(() => {
    if (!active) return undefined;
    touch.current = Date.now();
    // Bilgisayarda fare ve klavye de "etkinlik" sayılır
    const poke = () => { touch.current = Date.now(); };
    const web = Platform.OS === 'web' && typeof window !== 'undefined';
    if (web) { window.addEventListener('pointerdown', poke); window.addEventListener('keydown', poke); window.addEventListener('wheel', poke); }
    const i = setInterval(() => {
      if (AppState.currentState && AppState.currentState !== 'active') return;
      if (Date.now() - touch.current > 120000) return;
      if (tmState(stRef.current.study).run) return;
      // Okuma / dinleme sayacı çalışıyorsa süre zaten oradan yazılacak
      if (['eng', 'deu'].some((k) => ((stRef.current[k] || {}).prog || {}).run)) return;
      acc.current += 15;
      if (acc.current >= 60) {
        acc.current -= 60;
        const d = today();
        update('study', (S) => {
          const L = S.log[d] || (S.log[d] = { m: 0, n: 0, by: {} });
          L.by = L.by || {};
          L.m += 1;
          L.by[G.name] = (L.by[G.name] || 0) + 1;
        });
        update(G.key, (x) => G.bump(x, 3, 1, d));
      }
    }, 15000);
    return () => {
      clearInterval(i);
      if (web) { window.removeEventListener('pointerdown', poke); window.removeEventListener('keydown', poke); window.removeEventListener('wheel', poke); }
    };
  }, [active]);
  return () => { touch.current = Date.now(); };
}

// ---------- dokununca anlamı açılan metin ----------
// highlight: yeni kelimeler · colors: CEFR seviye renkleri · karaoke: { s, e, w } okunan cümle/kelime
export function TapText({ G, text, highlight, size = 18, colors, karaoke }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { toast } = useUI();
  const [sel, setSel] = useState(null);
  const E = st[G.key];
  const paras = useMemo(() => {
    let base = 0;
    const sents = sentences(text);
    return text.split('\n').map((p) => {
      const segs = G.segments(p).map((s) => {
        const at = base + s.at;
        const k = G.lookup(s.word);
        const lm = k && !k.name && !k.parts ? k.lm : null;
        const sent = sents.find((x) => at >= x.s && at < x.e);
        return { ...s, at, k, lm, lv: lm ? G.wordLevel(lm, E.lw) : null, sent: sent ? sent.text : '' };
      });
      base += p.length + 1;
      return segs;
    });
  }, [text, E.lw]);
  const lh = Math.round(size * 1.65);
  const add = (s) => {
    const had = !!(E.cards && E.cards[s.lm]);
    update(G.key, (d) => { G.addWord(d, s.lm, s.sent); });
    toast(had ?G.disp(s.lm) + ' zaten destende; cümlesi güncellendi' : G.disp(s.lm) + ' desteye eklendi · bugün tekrarda');
  };
  return (
    <View style={{ gap: 12 }}>
      {paras.map((segs, pi) => (
        <View key={pi} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' }}>
          {segs.map((s, i) => {
            const key = pi + ':' + i;
            const on = sel === key;
            const info = on ? s.k : null;
            const hit = highlight && s.lm && highlight.has(s.lm);
            const inSent = karaoke && s.at >= karaoke.s && s.at < karaoke.e;
            const isWord = karaoke && karaoke.w >= s.at && karaoke.w < s.at + s.word.length;
            const col = colors && s.lv ? lvColor(t, s.lv) : t.ink;
            const inDeck = s.lm && E.cards && E.cards[s.lm];
            return (
              <View key={key} style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                {s.pre ? <Text style={{ fontSize: size, lineHeight: lh, color: t.ink, backgroundColor: inSent ? alpha(t.gold || t.yel, 0.22) : 'transparent' }}>{s.pre}</Text> : null}
                <View style={{ alignItems: 'flex-start' }}>
                  <Pressable onPress={() => setSel(on ? null : key)} hitSlop={2} accessibilityRole="button" accessibilityLabel={s.word + ': anlamını göster'}>
                    <Text style={{
                      fontSize: size, lineHeight: lh, color: on ? t.accI : isWord ? '#2A1D00' : col, fontWeight: hit || isWord ? '700' : colors && s.lv ? '600' : '400',
                      backgroundColor: on ? t.acc : isWord ? (t.gold || t.yel) : inSent ? alpha(t.gold || t.yel, 0.22) : hit ? alpha(t.acc, t.dark ? 0.22 : 0.1) : 'transparent',
                      borderRadius: 6, textDecorationLine: hit && !on ? 'underline' : 'none', textDecorationColor: t.acc,
                    }}>{s.word}</Text>
                  </Pressable>
                  {on ? (
                    <View style={{ marginTop: 2, marginBottom: 6, maxWidth: 260, minWidth: 150, backgroundColor: t.card2, borderWidth: 1, borderColor: t.acc, borderRadius: t.rs, paddingHorizontal: 10, paddingVertical: 7, gap: 4 }}>
                      {info && info.name ? (
                        <Text style={{ fontSize: 14, color: t.ink }}><Text style={{ fontWeight: '800' }}>{info.word}</Text>{' · özel ad'}</Text>
                      ) : info ? (
                        <>
                          <Row wrap={false} style={{ gap: 6 }}>
                            <Text style={{ flex: 1, fontSize: 14, fontWeight: '800', color: t.accT }}>{info.form ? s.word + ' → ' + info.disp : info.disp}</Text>
                            {s.lv ? <LvBadge lv={s.lv} /> : null}
                          </Row>
                          <Text style={{ fontSize: 14.5, color: t.ink }}>{info.tr}</Text>
                          <Row wrap={false} style={{ gap: 6, marginTop: 2 }}>
                            <Pressable onPress={() => speak(info.lm ? (info.form || info.lm) : s.word, G.tts)} hitSlop={6} accessibilityLabel="Okunuşunu dinle"
                              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 999, backgroundColor: alpha(t.acc, 0.12) }}>
                              <Ionicons name="volume-medium" size={15} color={t.accT} />
                              <Text style={{ fontSize: 12.5, fontWeight: '800', color: t.accT }}>Dinle</Text>
                            </Pressable>
                            {s.lm ? (
                              <Pressable onPress={() => add(s)} hitSlop={6} accessibilityLabel="Desteye ekle"
                                style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 999, backgroundColor: inDeck ? alpha(t.grn, 0.15) : t.acc }}>
                                <Ionicons name={inDeck ? 'checkmark' : 'add'} size={15} color={inDeck ? t.grn : t.accI} />
                                <Text style={{ fontSize: 12.5, fontWeight: '800', color: inDeck ? t.grn : t.accI }}>{inDeck ? 'Destede' : 'Desteye ekle'}</Text>
                              </Pressable>
                            ) : null}
                          </Row>
                        </>
                      ) : <Text style={{ fontSize: 14, color: t.mute }}>Anlam bulunamadı</Text>}
                    </View>
                  ) : null}
                </View>
                {s.post ? <Text style={{ fontSize: size, lineHeight: lh, color: t.ink, backgroundColor: inSent ? alpha(t.gold || t.yel, 0.22) : 'transparent' }}>{s.post}</Text> : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

// Okuyucu: Dinle (karaoke) + seviye renkleri + metin
function Reader({ G, text, highlight }) {
  const t = useTheme();
  const { st, update } = useStore();
  const E = st[G.key];
  const k = useKaraoke(G, text);
  const colors = !!(E.opt && E.opt.colors);
  return (
    <View style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row style={{ gap: 6 }}>
          <Btn sm kind={k.playing ? 'danger' : 'pri'} icon={k.playing ? 'stop' : 'volume-high'} title={k.playing ? 'Durdur' : 'Dinle'} onPress={() => (k.playing ? k.stop() : k.play(0))} />
          {k.playing ? <Mute s={13}>{'Cümle ' + (k.cur.i + 1) + ' / ' + k.sents.length}</Mute> : null}
        </Row>
        <Pressable onPress={() => update(G.key, (d) => { d.opt = { ...(d.opt || {}), colors: !colors }; })} accessibilityRole="switch" accessibilityState={{ checked: colors }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, backgroundColor: colors ? alpha(t.acc, 0.15) : t.card2 }}>
          <Ionicons name="color-palette-outline" size={16} color={colors ? t.accT : t.mute} />
          <Text style={{ fontSize: 13, fontWeight: '700', color: colors ? t.accT : t.mute }}>Seviye renkleri</Text>
        </Pressable>
      </Row>
      {colors ? (
        <Row style={{ gap: 6 }}>
          {LEVELS.map((lv) => <Text key={lv} style={{ fontSize: 12.5, fontWeight: '800', color: lvColor(t, lv) }}>{'● ' + lv}</Text>)}
        </Row>
      ) : null}
      <Mute s={13}>Kelimeye dokun: anlamı, okunuşu ve “Desteye ekle” açılır. Dinlerken okunan cümle sarıyla vurgulanır.</Mute>
      <TapText G={G} text={text} highlight={highlight} colors={colors} karaoke={k.cur} />
    </View>
  );
}

// ---------- kelime kartları ----------
// mode 'learn': ders içi alıştırma (Bilemedim / Bildim) · 'review': FSRS (Bilemedim / Zor / İyi / Kolay)
function FlashDeck({ G, ids, mode, onDone, forms }) {
  const t = useTheme();
  const { st, update } = useStore();
  const [queue, setQueue] = useState(ids);
  const [show, setShow] = useState(false);
  const [doneN, setDoneN] = useState(0);
  const [tally, setTally] = useState({ ok: 0, all: 0 });
  const seen = useRef(new Set());
  const E = st[G.key];
  const total = ids.length;
  const id = queue[0];
  const ac = accentOf(G, t);
  useEffect(() => { setShow(false); }, [id, queue.length]);
  useEffect(() => {
    if (!id) return undefined;
    // Bilgisayarda klavye: boşluk = göster, 1–4 = not
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const h = (e) => {
      if (e.target && /input|textarea/i.test(e.target.tagName)) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setShow(true); }
      else if (show && mode === 'review' && /^[1-4]$/.test(e.key)) answer(+e.key);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });
  if (!id) {
    const pct = tally.all ? Math.round((tally.ok / tally.all) * 100) : 100;
    return (
      <Card bg={alpha(t.grn, 0.12)} border={alpha(t.grn, 0.4)}>
        <Row><Ionicons name="checkmark-circle" size={26} color={t.grn} /><H3>{mode === 'review' ? 'Tekrar bitti' : 'Kartlar bitti'}</H3></Row>
        <Mute>{mode === 'review' ? total + ' kart · ilk denemede %' + pct + ' hatırladın. Kartlar, hafızana göre hesaplanan günde yeniden gelecek.' : total + ' kelimenin hepsini bildin.'}</Mute>
        <Row><Btn kind="pri" title="Devam" icon="arrow-forward" onPress={onDone} /></Row>
      </Card>
    );
  }
  const face = G.cardFace(E, id) || { q: id, a: '' };
  const card = (E.cards || {})[id];
  const pv = mode === 'review' ? previews(card) : null;
  const answer = (g) => {
    if (mode === 'review') update(G.key, (d) => { G.gradeCard(d, id, g); });
    const first = !seen.current.has(id);
    seen.current.add(id);
    if (first) setTally((x) => ({ ok: x.ok + (g > 1 ? 1 : 0), all: x.all + 1 }));
    if (g > 1) { setDoneN((k) => k + 1); setQueue((q) => q.slice(1)); } else setQueue((q) => q.slice(1).concat([id]));
  };
  const form = forms && face.lm && forms[face.lm];
  const kind = face.custom ? (face.src === 'cambly' ? 'Cambly kartı' : face.src === 'kalip' ? 'Kalıp kartı' : 'Kendi kartın') : face.rev ? 'Türkçe → ' + G.name : G.name + ' → Türkçe';
  const gc = { 1: t.red, 2: t.yelT || t.yel, 3: t.grn, 4: t.accT };
  return (
    <View style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Mute>{'Kart ' + Math.min(total, doneN + 1) + ' / ' + total + (queue.length > total - doneN ? ' · tekrar' : '')}</Mute>
        <View style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: alpha(G.color, t.dark ? 0.25 : 0.1) }}>
          <Text style={{ fontSize: 12, fontWeight: '800', color: ac }}>{(face.rev ? '⇄ ' : '') + kind}</Text>
        </View>
      </Row>
      <Bar pct={(doneN / Math.max(1, total)) * 100} color={G.color} h={8} />
      <Pressable onPress={() => setShow(true)} disabled={show} accessibilityRole="button" accessibilityLabel={show ? face.a : 'Cevabı göster'}
        style={{ minHeight: 240, borderRadius: t.r, padding: 20, gap: 12, justifyContent: 'center', alignItems: 'center',
          backgroundColor: t.card, borderWidth: 2, borderColor: show ? ac : t.line }}>
        <Mute s={13}>{face.rev ? 'Bunu ' + G.name + ' nasıl söylersin? Önce sesli söyle.' : 'Anlamını hatırlamaya çalış'}</Mute>
        <Text style={{ fontSize: face.rev ? 24 : 34, fontWeight: '800', color: t.ink, textAlign: 'center' }}>{face.q}</Text>
        {form && !face.rev ? <Mute>{'metinde: ' + form}</Mute> : null}
        {face.ex ? <Text style={{ fontSize: 15, color: t.mute, textAlign: 'center', fontStyle: 'italic' }}>{'“' + face.ex + '”'}</Text> : null}
        {face.sayQ ? <SpeakBtn G={G} text={face.say} size={26} /> : null}
        {show ? (
          <View style={{ alignSelf: 'stretch', alignItems: 'center', gap: 8, paddingTop: 12, borderTopWidth: 1, borderColor: t.line }}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: ac, textAlign: 'center' }}>{face.a}</Text>
            {!face.sayQ ? <SpeakBtn G={G} text={face.say} size={24} /> : null}
            {face.rev && face.lm ? <Mute s={13} style={{ textAlign: 'center' }}>{'“' + (G.cardFace(E, face.lm) || {}).ex + '”'}</Mute> : null}
          </View>
        ) : null}
      </Pressable>
      {!show ? (
        <Btn kind="pri" icon="eye" title="Cevabı göster" onPress={() => setShow(true)} style={{ minHeight: 52 }} />
      ) : mode === 'review' ? (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {GRADES.map(([g, l]) => (
            <Pressable key={g} onPress={() => answer(g)} accessibilityRole="button" accessibilityLabel={l + ', sonraki tekrar ' + ivlText(pv[g])}
              style={({ pressed }) => ({ flex: 1, minHeight: 58, borderRadius: t.rm, alignItems: 'center', justifyContent: 'center', gap: 2,
                backgroundColor: alpha(gc[g], pressed ? 0.3 : t.dark ? 0.2 : 0.12), borderWidth: 1.5, borderColor: alpha(gc[g], 0.55) })}>
              <Text style={{ fontWeight: '800', fontSize: 14, color: gc[g] }}>{l}</Text>
              <Text style={{ fontSize: 11.5, fontWeight: '600', color: t.mute }}>{g === 1 ? 'tekrar' : ivlText(pv[g])}</Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <Row wrap={false}>
          <Btn title="Bilemedim" icon="refresh" onPress={() => answer(1)} style={{ flex: 1 }} />
          <Btn kind="pri" title="Bildim" icon="checkmark" onPress={() => answer(3)} style={{ flex: 1 }} />
        </Row>
      )}
      {Platform.OS === 'web' && mode === 'review' ? <Mute s={12}>Klavye: Boşluk = göster · 1 Bilemedim · 2 Zor · 3 İyi · 4 Kolay</Mute> : null}
    </View>
  );
}

// ---------- sınav (ders sonu) ----------
function Quiz({ G, idx, onDone }) {
  const t = useTheme();
  const qs0 = useMemo(() => G.quizFor(idx), [idx]);
  const [queue, setQueue] = useState(qs0);
  const [pick, setPick] = useState(null);
  const [right, setRight] = useState(0);
  const [wrong, setWrong] = useState(0);
  const q = queue[0];
  if (!q) {
    return (
      <Card bg={alpha(t.grn, 0.12)} border={alpha(t.grn, 0.4)}>
        <Row><Ionicons name="trophy" size={26} color={t.gold || t.yel} /><H3>Sınav tamam!</H3></Row>
        <Mute>{qs0.length + ' sorunun hepsini doğru bildin' + (wrong ? ' (' + wrong + ' yanlıştan sonra tekrar ederek).' : ', hiç yanlış yapmadan!')}</Mute>
        <Row><Btn kind="pri" title="Dersi bitir" icon="flag" onPress={onDone} /></Row>
      </Card>
    );
  }
  const ok = pick !== null && q.opts[pick] === q.right;
  const next = () => {
    if (ok) { setRight((r) => r + 1); setQueue((x) => x.slice(1)); } else setQueue((x) => x.slice(1).concat([q]));
    setPick(null);
  };
  return (
    <View style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Mute>{'Soru ' + Math.min(qs0.length, right + 1) + ' / ' + qs0.length}</Mute>
        {wrong ? <Mute>{wrong + ' yanlış · yanlışlar sona eklenir'}</Mute> : null}
      </Row>
      <Bar pct={(right / Math.max(1, qs0.length)) * 100} color={G.color} h={8} />
      <Card>
        <Mute>Bu kelimenin anlamı ne?</Mute>
        <Row style={{ justifyContent: 'space-between' }} wrap={false}>
          <Text style={{ fontSize: 28, fontWeight: '800', color: t.ink, flex: 1 }}>{G.disp(q.w)}</Text>
          <SpeakBtn G={G} text={G.disp(q.w)} />
        </Row>
        <Options q={q} pick={pick} onPick={(i) => { setPick(i); if (q.opts[i] !== q.right) setWrong((x) => x + 1); }} />
        {pick !== null ? (
          <View style={{ gap: 6 }}>
            <T w="700" c={ok ? t.grn : t.red}>{ok ? 'Doğru!' : 'Yanlış. Doğrusu: ' + q.right}</T>
            {!ok ? <Mute>{G.disp(q.w) + ' = ' + G.DICT[q.w]}</Mute> : null}
            <Row><Btn kind="pri" title="Sonraki" icon="arrow-forward" onPress={next} /></Row>
          </View>
        ) : null}
      </Card>
    </View>
  );
}
function Options({ q, pick, onPick, extra }) {
  const t = useTheme();
  const show = pick !== null;
  return (
    <View style={{ gap: 8 }}>
      {q.opts.concat(extra ? [extra] : []).map((o, i) => {
        const isRight = o === q.right;
        const bg = show && isRight ? alpha(t.grn, 0.18) : show && pick === i ? alpha(t.red, 0.15) : t.card2;
        const bd = show && isRight ? t.grn : show && pick === i ? t.red : t.line;
        return (
          <Pressable key={i} disabled={show} onPress={() => onPick(i)}
            style={({ pressed }) => ({ minHeight: 50, borderRadius: t.rm, borderWidth: 1.5, borderColor: bd, backgroundColor: bg, paddingHorizontal: 14, paddingVertical: 10, justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
            <Row wrap={false}>
              <Text style={{ flex: 1, fontSize: 16, color: i === q.opts.length ? t.mute : t.ink, fontWeight: show && isRight ? '800' : '500', fontStyle: i === q.opts.length ? 'italic' : 'normal' }}>{o}</Text>
              {show && isRight ? <Ionicons name="checkmark-circle" size={22} color={t.grn} /> : show && pick === i ? <Ionicons name="close-circle" size={22} color={t.red} /> : null}
            </Row>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------- ders ----------
const STEPS = [['kelime', 'Kelimeler', 'list'], ['metin', 'Metin', 'document-text'], ['kart', 'Kartlar', 'albums'], ['sinav', 'Sınav', 'help-circle']];

function Lesson({ G, idx, fresh, onExit }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { toast } = useUI();
  const top = useScrollTop();
  const L = G.LESSONS[idx];
  const [step, setStep] = useState(fresh ? 0 : 1);
  const [finished, setFinished] = useState(false);
  const hl = useMemo(() => new Set(L.words), [L]);
  const ac = accentOf(G, t);
  const E = st[G.key];
  const cov = useMemo(() => G.coverage(G.knownSet(E), idx), [idx]);
  useEffect(() => { top(); stopSpeech(); }, [step, finished]);
  const finish = () => {
    if (fresh) {
      update(G.key, (d) => G.completeLesson(d, idx));
      if (st[G.key].on) G.markRoutine(update);
    }
    setFinished(true);
    toast(fresh ? 'Ders tamamlandı, ' + L.words.length + ' kelime desteye eklendi' : 'Tekrar tamamlandı');
  };
  const addNote = (n) => {
    const m = String(n).match(/^(.+?)\s*=\s*([^(]+?)\s*(?:\((.*)\))?\s*$/);
    if (!m) return toast('Bu not karta çevrilemedi');
    let r;
    update(G.key, (d) => { r = G.addCustom(d, m[1], m[2], m[3] || '', 'kalip'); });
    toast(r === 'var' ? 'Bu kalıp zaten destende' : 'Kalıp kartı eklendi: ' + m[1]);
  };
  const lp = G.levelProgress(idx);
  return (
    <View style={{ gap: 14 }}>
      <Row wrap={false}>
        <IconBtn name="arrow-back" label={G.name + ' ana sayfasına dön'} onPress={onExit} />
        <View style={{ flex: 1 }}>
          <Row style={{ gap: 6 }}><LvBadge lv={L.lv} /><Mute s={13}>{G.name + ' · Ders ' + L.n + ' / ' + lp.of + ' · ' + LEVEL_TR[L.lv]}</Mute></Row>
          <T s={20} w="800">{L.title}</T>
          <Row style={{ gap: 6 }}><Mute s={13.5}>{L.tr}</Mute><CovBadge p={cov} sm /></Row>
        </View>
      </Row>
      {!finished && fresh ? (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {STEPS.map(([k, l, ic], i) => {
            const on = i === step, past = i < step;
            return (
              <Pressable key={k} onPress={() => setStep(i)} accessibilityRole="tab" accessibilityState={{ selected: on }}
                style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: 8, borderRadius: t.rs, backgroundColor: on ? G.color : past ? alpha(G.color, 0.15) : t.card2 }}>
                <Ionicons name={past ? 'checkmark' : ic} size={17} color={on ? '#fff' : past ? ac : t.mute} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: on ? '#fff' : t.ink }} numberOfLines={1}>{(i + 1) + '. ' + l}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {finished ? (
        <Card bg={alpha(t.grn, 0.12)} border={alpha(t.grn, 0.45)}>
          <Row><Ionicons name="ribbon" size={30} color={t.grn} /><H2>Tebrikler!</H2></Row>
          <T>{fresh ? '“' + L.title + '” dersini bitirdin. ' + L.words.length + ' yeni kelime desteye eklendi; FSRS her birini hafızana göre hesaplanan günde karşına çıkaracak.' : 'Bu metni yeniden okudun.'}</T>
          {fresh && st[G.key].on ? <Mute>{'Bugünkü ' + G.name + ' görevin işaretlendi, zincirin devam ediyor.'}</Mute> : null}
          <Row><Btn kind="pri" title={G.name + ' ana sayfası'} icon="home" onPress={onExit} /></Row>
        </Card>
      ) : step === 0 ? (
        <Card>
          <SectionHead icon="list" color={ac} title={'Bu metindeki yeni kelimeler (' + L.words.length + ')'} sub="Önce bunlara göz at; metinde kalın ve altı çizili görünecekler." />
          {L.words.map((w, i) => (
            <ListRow key={w} last={i === L.words.length - 1 && !(L.notes && L.notes.length)}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: t.ink }}>{G.disp(w)}{L.fm && L.fm[w] ? <Text style={{ fontSize: 13, fontWeight: '600', color: t.mute }}>{'  (metinde: ' + L.fm[w] + ')'}</Text> : null}</Text>
                <Text style={{ fontSize: 15, color: t.ink }}>{G.DICT[w]}</Text>
              </View>
              <SpeakBtn G={G} text={G.disp(w)} />
            </ListRow>
          ))}
          {L.notes && L.notes.length ? (
            <View style={{ gap: 6, marginTop: 4, padding: 12, borderRadius: t.rm, backgroundColor: alpha(G.color, t.dark ? 0.18 : 0.08) }}>
              <T w="800">Kalıplar ve ayrılabilir fiiller</T>
              {L.notes.map((n, i) => (
                <Row key={i} wrap={false}>
                  <Text style={{ flex: 1, fontSize: 14.5, color: t.ink }}>{'• ' + n}</Text>
                  <IconBtn name="add-circle-outline" size={22} color={ac} label="Kalıp kartı olarak desteye ekle" onPress={() => addNote(n)} />
                </Row>
              ))}
            </View>
          ) : null}
          <Row><Btn kind="pri" title="Metne geç" icon="arrow-forward" onPress={() => setStep(1)} /></Row>
        </Card>
      ) : step === 1 ? (
        <Card>
          <Reader G={G} text={L.text} highlight={fresh ? hl : null} />
          <Row>
            {fresh ? <Btn kind="pri" title="Kartlara geç" icon="arrow-forward" onPress={() => setStep(2)} />
              : <Btn kind="pri" title="Okudum" icon="checkmark" onPress={finish} />}
          </Row>
        </Card>
      ) : step === 2 ? (
        <FlashDeck G={G} ids={L.words} mode="learn" forms={L.fm} onDone={() => setStep(3)} />
      ) : (
        <Quiz G={G} idx={idx} onDone={finish} />
      )}
    </View>
  );
}

// ---------- tekrar ----------
function Review({ G, onExit }) {
  const { st } = useStore();
  const top = useScrollTop();
  const [ids] = useState(() => G.dueCards(st[G.key]).slice(0, 60));
  useEffect(() => { top(); }, []);
  return (
    <View style={{ gap: 14 }}>
      <Row wrap={false}>
        <IconBtn name="arrow-back" label="Geri" onPress={onExit} />
        <View style={{ flex: 1 }}><T s={20} w="800">{G.name + ' kelime tekrarı'}</T><Mute s={13.5}>Önce hatırlamaya çalış, sonra cevabı aç ve dürüstçe not ver. Sonraki tekrar günü buna göre hesaplanır.</Mute></View>
      </Row>
      {ids.length ? <FlashDeck G={G} ids={ids} mode="review" onDone={onExit} /> : <Card><Empty text="Bugün tekrar edilecek kart yok." /></Card>}
    </View>
  );
}

// ---------- kelime defteri ----------
function WordBook({ G, onExit }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { confirm } = useUI();
  const top = useScrollTop();
  const [q, setQ] = useState('');
  const [lv, setLv] = useState('');
  const [open, setOpen] = useState(null);
  useEffect(() => { top(); }, []);
  const E = st[G.key];
  const C = E.cards || {};
  const td = today();
  const all = useMemo(() => Object.keys(C).filter((id) => !G.isRev(id) && G.cardFace(E, id))
    .sort((a, b) => ((G.firstLesson(a) ?? 1e6) - (G.firstLesson(b) ?? 1e6)) || a.localeCompare(b)), [C, E.custom]);
  const f = q.trim().toLocaleLowerCase('tr');
  const list = all.filter((id) => {
    const face = G.cardFace(E, id);
    const wl = face.custom ? 'kendi' : G.wordLevel(id, E.lw);
    if (lv && wl !== lv) return false;
    return !f || String(face.q).toLocaleLowerCase('tr').includes(f) || String(face.a).toLocaleLowerCase('tr').includes(f);
  });
  return (
    <View style={{ gap: 14 }}>
      <Row wrap={false}>
        <IconBtn name="arrow-back" label="Geri" onPress={onExit} />
        <View style={{ flex: 1 }}><T s={20} w="800">{G.name + ' kelime defterim'}</T><Mute s={13.5}>{G.learnedCount(E) + ' kelime destende · ' + G.masteredCount(E) + ' tanesi yerleşti (' + MATURE + '+ gün hafıza)'}</Mute></View>
      </Row>
      <Field value={q} onChangeText={setQ} placeholder={'Ara (' + G.name + ' ya da Türkçe)'} autoCapitalize="none" />
      <Row>
        <Chip label="Hepsi" on={!lv} onPress={() => setLv('')} />
        {LEVELS.map((x) => <Chip key={x} label={x} on={lv === x} onPress={() => setLv(lv === x ? '' : x)} />)}
        <Chip label="Kendi kartlarım" on={lv === 'kendi'} onPress={() => setLv(lv === 'kendi' ? '' : 'kendi')} />
      </Row>
      <Card>
        {list.length ? list.slice(0, 300).map((id, i) => {
          const c = C[id], face = G.cardFace(E, id), rc = C[id + '|r'];
          const on = open === id;
          const S = c[0] || 0;
          const wl = face.custom ? null : G.wordLevel(id, E.lw);
          return (
            <Pressable key={id} onPress={() => setOpen(on ? null : id)} style={{ paddingVertical: 8, borderBottomWidth: i === Math.min(list.length, 300) - 1 ? 0 : 1, borderColor: t.line, gap: 4 }}>
              <Row wrap={false}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: t.ink }}>{face.q}</Text>
                  <Text style={{ fontSize: 14.5, color: t.ink }} numberOfLines={on ? undefined : 1}>{face.a}</Text>
                </View>
                <View style={{ width: 54, gap: 3, alignItems: 'flex-end' }} accessibilityLabel={'Hafıza ' + Math.round(S) + ' gün'}>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: S >= MATURE ? t.grn : t.mute }}>{isNew(c) ? 'yeni' : ivlText(Math.round(S))}</Text>
                  <View style={{ width: 54, height: 5, borderRadius: 3, backgroundColor: t.card2, overflow: 'hidden' }}>
                    <View style={{ width: Math.min(100, (S / MATURE) * 100) + '%', height: '100%', backgroundColor: S >= MATURE ? t.grn : G.color }} />
                  </View>
                </View>
                {wl ? <LvBadge lv={wl} /> : <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: t.card2 }}><Text style={{ fontSize: 11.5, fontWeight: '800', color: t.mute }}>{face.src === 'cambly' ? 'Cambly' : face.src === 'kalip' ? 'Kalıp' : face.src === 'liste' ? 'Liste' : face.src === 'okuma' ? 'Okuma' : 'Kendi'}</Text></View>}
              </Row>
              {on ? (
                <View style={{ gap: 4 }}>
                  {face.ex ? <Text style={{ fontSize: 14, color: t.mute, fontStyle: 'italic' }}>{'“' + face.ex + '”'}</Text> : null}
                  <Mute s={13}>{'Sonraki tekrar: ' + (c[2] <= td ? 'bugün' : fmtD(c[2])) + ' · ' + (c[4] || 0) + ' tekrar · ' + (c[5] || 0) + ' unutma · zorluk ' + (Math.round((c[1] || 0) * 10) / 10)}</Mute>
                  {rc ? <Mute s={13}>{'Ters yön (Türkçe → ' + G.name + '): ' + (rc[2] <= td ? 'bugün' : fmtD(rc[2]))}</Mute> : null}
                  <Row>
                    <SpeakBtn G={G} text={face.say} size={18} />
                    <Btn sm kind="danger" icon="trash-outline" title="Desteden çıkar" onPress={() => confirm(face.q + ' desteden çıkarılsın mı?', () => update(G.key, (d) => {
                      delete d.cards[id]; delete d.cards[id + '|r'];
                      if (d.custom && d.custom[id]) delete d.custom[id];
                    }), 'Çıkar')} />
                  </Row>
                </View>
              ) : null}
            </Pressable>
          );
        }) : <Empty text={all.length ? 'Aramana uyan kart yok.' : 'Ders bitirdikçe ya da metinden “Desteye ekle” dedikçe kelimeler buraya gelir.'} />}
        {list.length > 300 ? <Mute>İlk 300 kart gösteriliyor; aramayı daralt.</Mute> : null}
      </Card>
    </View>
  );
}

// ---------- ders listesi ----------
function Archive({ G, onOpen, onReview, onExit }) {
  const t = useTheme();
  const { st } = useStore();
  const top = useScrollTop();
  const E = st[G.key];
  const cur = G.currentIndex(E);
  const [lv, setLv] = useState(G.LESSONS[Math.min(cur, G.LESSONS.length - 1)].lv);
  useEffect(() => { top(); }, []);
  const known = useMemo(() => G.knownSet(E), [E.cards]);
  const lessons = G.LESSONS.map((L, i) => ({ L, i })).filter((x) => x.L.lv === lv);
  // Tekrar metinleri bağlı oldukları dersin hemen arkasında
  const list = [];
  for (const x of lessons) {
    list.push(x);
    for (const R of G.REVIEWS) if (R.after === x.i) list.push({ R });
  }
  return (
    <View style={{ gap: 14 }}>
      <Row wrap={false}>
        <IconBtn name="arrow-back" label="Geri" onPress={onExit} />
        <View style={{ flex: 1 }}><T s={20} w="800">{G.name + ' dersleri'}</T><Mute s={13.5}>{'Yüzde, metindeki kelimelerin kaçını bildiğini gösterir. %' + READ_MIN + '–' + READ_MAX + ' (yeşil) okumak için en verimli aralık.'}</Mute></View>
      </Row>
      <Row>{LEVELS.map((x) => <Chip key={x} label={x} on={lv === x} onPress={() => setLv(x)} />)}</Row>
      <Card>
        {list.map(({ L, i, R }, k) => {
          if (R) {
            const open = G.reviewOpen(E, R), read = (E.rdone || {})[R.id];
            const p = open ? G.coverage(known, R.id) : null;
            return (
              <Pressable key={R.id} disabled={!open} onPress={() => onReview(R.id)} accessibilityRole="button" accessibilityLabel={'Tekrar metni: ' + R.title}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingLeft: 10, borderBottomWidth: k === list.length - 1 ? 0 : 1, borderColor: t.line, opacity: open ? 1 : 0.45, backgroundColor: alpha(G.color, t.dark ? 0.1 : 0.05) }}>
                <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: read ? alpha(t.grn, 0.18) : alpha(G.color, 0.18) }}>
                  <Ionicons name={read ? 'checkmark' : open ? 'repeat' : 'lock-closed'} size={read ? 17 : 14} color={read ? t.grn : open ? accentOf(G, t) : t.mute} />
                </View>
                <View style={{ flex: 1 }}>
                  <T w="700">{R.title.replace(/^(Review|Wiederholung):\s*/, '')}</T>
                  <Mute s={13}>{'Tekrar metni · ' + (read ? 'okundu ' + fmtD(read) : open ? 'önceki derslerin kelimeleri' : R.lv + ' ' + R.n + '. dersten sonra açılır')}</Mute>
                </View>
                {p !== null ? <CovBadge p={p} sm /> : null}
              </Pressable>
            );
          }
          const done = !!E.done[i], skipped = !done && i < cur, open = done || skipped || i === cur;
          const p = open ? G.coverage(known, i) : null;
          return (
            <Pressable key={i} disabled={!open} onPress={() => onOpen(i, i === cur && !done)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderBottomWidth: k === list.length - 1 ? 0 : 1, borderColor: t.line, opacity: open ? 1 : 0.45 }}>
              <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? alpha(t.grn, 0.18) : i === cur ? G.color : t.card2 }}>
                {done ? <Ionicons name="checkmark" size={17} color={t.grn} /> : i === cur ? <Ionicons name="play" size={14} color="#fff" /> : skipped ? <Ionicons name="play-skip-forward" size={13} color={t.mute} /> : <Ionicons name="lock-closed" size={13} color={t.mute} />}
              </View>
              <View style={{ flex: 1 }}>
                <T w="700">{L.n + '. ' + L.title}</T>
                <Mute s={13}>{L.tr + ' · ' + L.words.length + ' kelime' + (done ? ' · ' + fmtD(E.done[i]) : skipped ? ' · atlandı' : '')}</Mute>
              </View>
              {p !== null ? <CovBadge p={p} sm /> : null}
            </Pressable>
          );
        })}
      </Card>
    </View>
  );
}

// ---------- tekrar metni: önceki derslerin kelimelerini yeni bir bağlamda yeniden görmek ----------
function ReviewText({ G, id, onExit }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { toast } = useUI();
  const top = useScrollTop();
  useEffect(() => { top(); }, [id]);
  const E = st[G.key];
  const R = G.REVIEWS.find((x) => x.id === id);
  const known = useMemo(() => G.knownSet(E), [E.cards]);
  if (!R) return <Empty text="Metin bulunamadı." />;
  const read = (E.rdone || {})[R.id];
  const p = G.coverage(known, R.id);
  const next = G.unreadReviews(E).find((x) => x.id !== R.id);
  const finish = () => {
    update(G.key, (d) => { G.readReview(d, R.id); });
    toast('Tekrar metni okundu 👏');
  };
  return (
    <View style={{ gap: 14 }}>
      <Row wrap={false}>
        <IconBtn name="arrow-back" label="Geri" onPress={onExit} />
        <View style={{ flex: 1 }}>
          <T s={20} w="800">{R.title.replace(/^(Review|Wiederholung):\s*/, '')}</T>
          <Mute s={13.5}>{R.tr + ' · ' + R.lv + ' tekrar metni'}</Mute>
        </View>
        <CovBadge p={p} />
      </Row>
      <Card bg={alpha(G.color, t.dark ? 0.14 : 0.06)} border={alpha(G.color, 0.3)}>
        <Row wrap={false} style={{ gap: 10 }}>
          <Ionicons name="repeat" size={20} color={accentOf(G, t)} />
          <Mute s={13.5} style={{ flex: 1 }}>{'Bu metinde yeni kelime yok: önceki derslerde yalnızca bir kez gördüğün kelimeler yeni bir hikâyede tekrar geçiyor. Kelimeyi farklı metinlerde görmek, aklında kalmasını kolaylaştırır.'}</Mute>
        </Row>
      </Card>
      <Card>
        <Reader G={G} text={R.text} />
        {R.notes && R.notes.length ? R.notes.map((n, i) => <Text key={i} style={{ fontSize: 14.5, color: t.ink }}>{'• ' + n}</Text>) : null}
      </Card>
      {read ? (
        <Card bg={alpha(t.grn, 0.1)} border={alpha(t.grn, 0.4)}>
          <Row wrap={false}>
            <Ionicons name="checkmark-circle" size={22} color={t.grn} />
            <T w="700" style={{ flex: 1 }}>{fmtD(read) + ' tarihinde okundu'}</T>
            {next ? <Btn sm kind="pri" icon="arrow-forward" title="Sıradaki" onPress={() => onExit(next.id)} /> : <Btn sm title="Bitti" onPress={() => onExit()} />}
          </Row>
        </Card>
      ) : <Btn kind="pri" icon="checkmark" title="Okudum" onPress={finish} />}
    </View>
  );
}

// ---------- resmî listeler: Oxford 3000/5000, Oxford Phrase List, Goethe ----------
function ListImport({ G, onExit }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { toast, confirm } = useUI();
  const top = useScrollTop();
  useEffect(() => { top(); }, []);
  const E = st[G.key];
  const [kind, setKind] = useState('kelime');
  const [defLv, setDefLv] = useState('');
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [plv, setPlv] = useState('');
  const [mean, setMean] = useState({});
  const parsed = useMemo(() => (text.trim() ? parseList(text, { lang: G.key, kind, defLv }) : []), [text, kind, defLv]);
  const noLv = parsed.filter((x) => !x[1]).length;
  const cov = useMemo(() => G.listCoverage(E), [E.lw, E.cards]);
  const lists = Object.entries(E.lists || {});
  const nWords = Object.keys(E.lw || {}).length;
  const phrases = (E.lp || []).filter((x) => !plv || x[1] === plv);
  const pid = (f) => 'c:' + String(f).toLowerCase().slice(0, 80);
  const phrasesTodo = phrases.filter((x) => !(E.custom || {})[pid(x[0])]);

  const save = () => {
    if (!parsed.length) return toast('Listede kelime bulunamadı');
    const id = rid();
    const nm = name.trim() || (kind === 'kalip' ? 'Kalıp listesi' : 'Kelime listesi') + (defLv ? ' ' + defLv : '');
    update(G.key, (d) => {
      d.lists = d.lists || {};
      d.lists[id] = { name: nm, kind, d: today(), n: parsed.length };
      if (kind === 'kalip') {
        const have = new Set((d.lp || []).map((x) => x[0]));
        d.lp = [...(d.lp || []), ...parsed.filter((x) => !have.has(x[0])).map(([w, lv, m]) => [w, lv, m, id])].slice(0, 3000);
      } else {
        d.lw = d.lw || {};
        for (const [w, lv, m] of parsed) {
          const old = d.lw[w];
          d.lw[w] = [lv || (old && old[0]) || '', m || (old && old[1]) || '', id];
        }
      }
    });
    setText(''); setName('');
    toast(parsed.length + (kind === 'kalip' ? ' kalıp' : ' kelime') + ' eklendi');
  };
  const removeList = (id, l) => confirm('“' + l.name + '” silinsin mi? Desteye eklenmiş kartlar kalır.', () => update(G.key, (d) => {
    delete d.lists[id];
    for (const [w, v] of Object.entries(d.lw || {})) if (v[2] === id) delete d.lw[w];
    d.lp = (d.lp || []).filter((x) => x[3] !== id);
  }), 'Sil');
  const addLevel = (lv, n) => {
    let k = 0;
    update(G.key, (d) => { k = G.addFromList(d, lv, n); });
    toast(k ? k + ' kelime desteye eklendi' : 'Bu seviyede eklenecek kelime kalmadı (anlamı bilinmeyenler eklenemez)');
  };
  const addPhrase = (x) => {
    const m = (mean[x[0]] || x[2] || '').trim();
    if (!m) return toast('Önce anlamını yaz');
    update(G.key, (d) => { G.addCustom(d, x[0], m, '', 'kalip'); });
    toast('“' + x[0] + '” desteye eklendi');
  };
  return (
    <View style={{ gap: 14 }}>
      <Row wrap={false}>
        <IconBtn name="arrow-back" label="Geri" onPress={onExit} />
        <View style={{ flex: 1 }}><T s={20} w="800">Resmî kelime listeleri</T><Mute s={13.5}>{G.key === 'eng' ? 'Oxford 3000 / 5000 ve Oxford Phrase List' : 'Goethe-Zertifikat kelime listeleri'}</Mute></View>
      </Row>
      <Card>
        <SectionHead icon="information-circle-outline" title="Neden uygulamada hazır değil?" sub="Bu listeler telifli; uygulamaya gömülemez. Resmî sayfadan kendin indirip buraya yapıştırırsın; liste yalnızca senin hesabında saklanır." />
        {(LIST_LINKS[G.key] || []).map(([l, url]) => (
          <Pressable key={url} onPress={() => Linking.openURL(url)} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40 }}>
            <Ionicons name="open-outline" size={17} color={t.accT} />
            <Text style={{ flex: 1, color: t.accT, fontWeight: '700' }}>{l}</Text>
          </Pressable>
        ))}
        <Mute s={13}>{G.key === 'eng'
          ? 'Oxford sayfasındaki listeyi ya da PDF\'teki metni olduğu gibi kopyala: “abandon v. B2” gibi satırlardan kelime ve seviye otomatik okunur.'
          : 'Goethe PDF\'indeki kelime bölümünü kopyala ve aşağıdan listenin seviyesini seç: “der Abend, -e” gibi satırlardan kelime okunur.'}</Mute>
        <Mute s={13}>Anlamıyla eklemek için “kelime = anlam” ya da “kelime; B1; anlam” yazabilirsin. Tek başına “B1” yazan satırdan sonrası B1 sayılır.</Mute>
      </Card>

      <Card>
        <H3>Liste ekle</H3>
        <Seg options={[['kelime', 'Kelime listesi'], ['kalip', 'Kalıp listesi']]} value={kind} onChange={setKind} />
        <Mute s={13}>Seviye yazmayan satırlar için:</Mute>
        <Row>
          <Chip label="Yok" on={!defLv} onPress={() => setDefLv('')} />
          {LEVELS.map((x) => <Chip key={x} label={x} on={defLv === x} onPress={() => setDefLv(x)} />)}
        </Row>
        <Field label="Liste adı (isteğe bağlı)" value={name} onChangeText={setName} placeholder={G.key === 'eng' ? 'ör. Oxford 3000' : 'ör. Goethe A2'} />
        <TextInput value={text} onChangeText={setText} multiline placeholder="Listeyi buraya yapıştır" placeholderTextColor={t.mute} autoCapitalize="none" autoCorrect={false}
          style={{ minHeight: 140, maxHeight: 320, fontSize: 15, borderRadius: t.rs, borderWidth: 1, borderColor: t.line, backgroundColor: t.card2, padding: 12, color: t.ink, textAlignVertical: 'top' }} />
        {parsed.length ? (
          <View style={{ gap: 4 }}>
            <T w="700">{parsed.length + (kind === 'kalip' ? ' kalıp' : ' kelime') + ' okundu' + (noLv ? ' · ' + noLv + ' tanesinin seviyesi yok' : '')}</T>
            <Mute s={13}>{parsed.slice(0, 8).map((x) => x[0] + (x[1] ? ' (' + x[1] + ')' : '')).join(' · ') + (parsed.length > 8 ? ' …' : '')}</Mute>
          </View>
        ) : null}
        <Btn kind="pri" icon="download-outline" title="Listeyi kaydet" disabled={!parsed.length} onPress={save} />
      </Card>

      {lists.length ? (
        <Card>
          <H3>Kayıtlı listelerim</H3>
          {lists.map(([id, l], i) => (
            <ListRow key={id} last={i === lists.length - 1}>
              <View style={{ flex: 1 }}>
                <T w="700">{l.name}</T>
                <Mute s={13}>{(l.kind === 'kalip' ? 'Kalıp' : 'Kelime') + ' · ' + l.n + ' satır · ' + fmtD(l.d)}</Mute>
              </View>
              <IconBtn name="trash-outline" label="Listeyi sil" onPress={() => removeList(id, l)} />
            </ListRow>
          ))}
        </Card>
      ) : null}

      {nWords ? (
        <Card>
          <SectionHead icon="stats-chart" title="Listedeki kelimeler ve destem" sub={'Metinlerde seviye renkleri artık bu listeye göre. Anlamı uygulamanın sözlüğünde olan kelimeler desteye tek dokunuşla eklenir.'} />
          {LEVELS.concat(['?']).filter((lv) => cov[lv]).map((lv) => {
            const c = cov[lv];
            return (
              <View key={lv} style={{ gap: 4 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Row style={{ gap: 8 }}>{lv === '?' ? <Mute>Seviyesiz</Mute> : <LvBadge lv={lv} />}<Mute s={13}>{c.deck + ' / ' + c.n + ' destede'}</Mute></Row>
                  {c.known > c.deck ? <Btn sm icon="add" title="10 ekle" onPress={() => addLevel(lv === '?' ? '' : lv, 10)} /> : null}
                </Row>
                <Bar pct={(c.deck / c.n) * 100} color={lv === '?' ? t.mute : lvColor(t, lv)} h={6} />
              </View>
            );
          })}
        </Card>
      ) : null}

      {(E.lp || []).length ? (
        <Card>
          <SectionHead icon="chatbubbles-outline" title={'Kalıplar (' + (E.lp || []).length + ')'} sub="Anlamını yazıp desteye ekle: kalıp ön yüzde, anlamı arka yüzde çıkar." />
          <Row>
            <Chip label="Hepsi" on={!plv} onPress={() => setPlv('')} />
            {LEVELS.map((x) => <Chip key={x} label={x} on={plv === x} onPress={() => setPlv(plv === x ? '' : x)} />)}
          </Row>
          {phrasesTodo.slice(0, 15).map((x, i) => (
            <View key={x[0]} style={{ gap: 6, paddingVertical: 8, borderBottomWidth: i === Math.min(phrasesTodo.length, 15) - 1 ? 0 : 1, borderColor: t.line }}>
              <Row wrap={false}>
                <Text style={{ flex: 1, fontSize: 15.5, fontWeight: '800', color: t.ink }}>{x[0]}</Text>
                {x[1] ? <LvBadge lv={x[1]} /> : null}
                <SpeakBtn G={G} text={x[0].replace(/\(.*?\)/g, '')} size={18} />
              </Row>
              <Row wrap={false}>
                <Field value={mean[x[0]] !== undefined ? mean[x[0]] : x[2]} onChangeText={(v) => setMean({ ...mean, [x[0]]: v })} placeholder="Türkçe anlamı" style={{ flex: 1 }} />
                <Btn sm kind="pri" icon="add" title="Ekle" onPress={() => addPhrase(x)} />
              </Row>
            </View>
          ))}
          {!phrasesTodo.length ? <Empty text="Bu seviyedeki kalıpların hepsi destende." /> : phrasesTodo.length > 15 ? <Mute s={13}>{'Sırada ' + (phrasesTodo.length - 15) + ' kalıp daha var.'}</Mute> : null}
        </Card>
      ) : null}
    </View>
  );
}

// ---------- seviye testi ----------
function PlacementTest({ G, onExit }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { confirm, toast } = useUI();
  const top = useScrollTop();
  const [lvI, setLvI] = useState(0);
  const [qs, setQs] = useState(() => G.placementSet(LEVELS[0]));
  const [qi, setQi] = useState(0);
  const [pick, setPick] = useState(null);
  const [score, setScore] = useState([]); // seviye başına doğru sayısı
  const [ok, setOk] = useState(0);
  const [res, setRes] = useState(null);
  const [t0] = useState(Date.now());
  useEffect(() => { top(); }, [lvI, res]);
  const q = qs[qi];
  const answer = (i) => { setPick(i); if (i < q.opts.length && q.opts[i] === q.right) setOk((x) => x + 1); };
  const next = () => {
    setPick(null);
    if (qi + 1 < qs.length) { setQi(qi + 1); return; }
    const sc = [...score, [ok, qs.length]];
    setScore(sc);
    const pass = ok >= Math.ceil(qs.length * 0.8);
    if (pass && lvI + 1 < LEVELS.length) {
      setLvI(lvI + 1); setQs(G.placementSet(LEVELS[lvI + 1])); setQi(0); setOk(0);
    } else {
      const lv = pass ? 'C2' : LEVELS[lvI];
      setRes({ lv, sc });
      update(G.key, (d) => { d.place = { d: today(), lv, score: sc }; });
    }
  };
  const start = (lv) => {
    const E = st[G.key];
    const go = () => { update(G.key, (d) => G.pickLevel(d, lv)); toast(G.name + ': ' + lv + ' seviyesinin 1. dersinden başlıyorsun'); onExit(); };
    if (!Object.keys(E.done).length) return go();
    confirm(lv + ' seviyesinin ilk dersine geçilsin mi? Bitirdiğin dersler ve kartların silinmez.', go, 'Geç');
  };
  if (res) {
    return (
      <View style={{ gap: 14 }}>
        <Row wrap={false}><IconBtn name="arrow-back" label="Geri" onPress={onExit} /><T s={20} w="800" style={{ flex: 1 }}>Seviye testi sonucu</T></Row>
        <Card border={alpha(G.color, 0.5)}>
          <Mute>{'Önerilen başlangıç seviyesi · ' + Math.max(1, Math.round((Date.now() - t0) / 60000)) + ' dakika sürdü'}</Mute>
          <Row><LvBadge lv={res.lv} big /><T s={24} w="800">{LEVEL_TR[res.lv]}</T></Row>
          <Mute>{LEVEL_DESC[res.lv]}</Mute>
          {res.sc.map(([a, b], i) => (
            <View key={i} style={{ gap: 3 }}>
              <Row style={{ justifyContent: 'space-between' }}><T w="700">{LEVELS[i]}</T><Mute s={13}>{a + ' / ' + b + (a >= Math.ceil(b * 0.8) ? ' · geçti' : ' · burada zorlandın')}</Mute></Row>
              <Bar pct={(a / b) * 100} color={a >= Math.ceil(b * 0.8) ? t.grn : t.yel} h={7} />
            </View>
          ))}
          <Mute s={13}>Doğru seviyeden başlamak, hem sıkılmamak hem de boğulmamak için önemli. Kendini farklı hissediyorsan başka bir seviye de seçebilirsin.</Mute>
          <Row>
            <Btn kind="pri" icon="play" title={res.lv + '\'den başla'} onPress={() => start(res.lv)} />
            <Btn title="Şimdilik kalsın" onPress={onExit} />
          </Row>
        </Card>
      </View>
    );
  }
  if (!q) { return <Card><Empty text="Soru hazırlanamadı." /><Btn title="Geri" onPress={onExit} /></Card>; }
  const total = score.length * 5 + qi + 1;
  return (
    <View style={{ gap: 14 }}>
      <Row wrap={false}>
        <IconBtn name="arrow-back" label="Testten çık" onPress={onExit} />
        <View style={{ flex: 1 }}><T s={20} w="800">{G.name + ' seviye testi'}</T><Mute s={13.5}>Kelime ve okuma soruları; bilmiyorsan tahmin etme, “Bilmiyorum” de.</Mute></View>
      </Row>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row style={{ gap: 6 }}><LvBadge lv={LEVELS[lvI]} /><Mute>{'Soru ' + total}</Mute></Row>
        <Mute>{LEVELS.map((x, i) => (i < lvI ? '✓' : i === lvI ? '●' : '○')).join(' ')}</Mute>
      </Row>
      <Bar pct={(lvI / LEVELS.length) * 100 + ((qi / qs.length) * 100) / LEVELS.length} color={G.color} h={8} />
      <Card>
        {q.kind === 'anlam' ? (
          <>
            <Mute>Bu kelimenin anlamı ne?</Mute>
            <Text style={{ fontSize: 28, fontWeight: '800', color: t.ink }}>{G.disp(q.w)}</Text>
          </>
        ) : (
          <>
            <Mute>Okuma: boşluğa hangisi gelir?</Mute>
            <Text style={{ fontSize: 19, lineHeight: 29, color: t.ink, fontWeight: '600' }}>{q.text}</Text>
          </>
        )}
        <Options q={q} pick={pick} onPick={answer} extra="Bilmiyorum" />
        {pick !== null ? <Row><Btn kind="pri" title="Sonraki" icon="arrow-forward" onPress={next} /></Row> : null}
      </Card>
    </View>
  );
}

// ---------- Cambly kelimeleri ----------
function CamblyWords({ G, onExit }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { toast } = useUI();
  const top = useScrollTop();
  const [txt, setTxt] = useState('');
  const [rep, setRep] = useState(null);
  useEffect(() => { top(); }, []);
  const E = st[G.key];
  const mine = Object.entries(E.custom || {}).filter(([, c]) => c.src === 'cambly').sort((a, b) => String(b[1].d).localeCompare(String(a[1].d)));
  const run = () => {
    const lines = txt.split(/\n|;/).map((x) => x.trim()).filter(Boolean);
    if (!lines.length) return toast('Kelimeleri her satıra bir tane yaz');
    const out = { ok: [], var: [], miss: [] };
    update(G.key, (d) => {
      for (const ln of lines) {
        const m = ln.match(/^(.+?)\s*(?:=|:|\t| - | – | — )\s*(.+)$/);
        const word = (m ? m[1] : ln).replace(/^[-•*\d.)\s]+/, '').trim();
        const mean = m ? m[2].trim() : '';
        if (!word) continue;
        const k = !mean && !/\s/.test(word) ? G.lookup(word) : null;
        if (k && k.lm && !k.parts && !k.name) {
          const r = G.addWord(d, k.lm, null);
          out[r === 'var' ? 'var' : 'ok'].push(G.disp(k.lm));
        } else if (mean) {
          const r = G.addCustom(d, word, mean, '', 'cambly');
          out[r === 'var' ? 'var' : 'ok'].push(word);
        } else out.miss.push(word);
      }
    });
    setRep(out);
    if (out.ok.length) setTxt(out.miss.join('\n'));
  };
  return (
    <View style={{ gap: 14 }}>
      <Row wrap={false}>
        <IconBtn name="arrow-back" label="Geri" onPress={onExit} />
        <View style={{ flex: 1 }}><T s={20} w="800">Cambly kelimeleri</T><Mute s={13.5}>Ders notlarındaki yeni kelimeleri yapıştır, tek dokunuşla desteye eklensin.</Mute></View>
      </Row>
      <Card>
        <Mute s={13.5}>{'Her satıra bir kelime ya da ifade. Anlamını biliyorsan “=” ile yaz. Örnek:\n  ' + (G.key === 'deu' ? 'Feierabend = mesai bitişi\n  sich beeilen = acele etmek\n  Bahnhof' : 'commute = işe gidip gelmek\n  figure out = çözmek, anlamak\n  appointment')}</Mute>
        <TextInput value={txt} onChangeText={setTxt} multiline autoCapitalize="none" placeholder="Kelimeleri buraya yapıştır…" placeholderTextColor={t.mute}
          style={{ minHeight: 140, fontSize: 16, color: t.ink, borderWidth: 1, borderColor: t.line, borderRadius: t.rs, backgroundColor: t.card2, padding: 12, textAlignVertical: 'top' }} />
        <Row><Btn kind="pri" icon="add-circle" title="Desteye ekle" onPress={run} /></Row>
        {rep ? (
          <View style={{ gap: 4 }}>
            {rep.ok.length ? <T w="700" c={t.grn}>{'Eklendi (' + rep.ok.length + '): ' + rep.ok.join(', ')}</T> : null}
            {rep.var.length ? <Mute>{'Zaten destede: ' + rep.var.join(', ')}</Mute> : null}
            {rep.miss.length ? <T w="700" c={t.yelT || t.yel}>{'Anlamı bulunamadı, “kelime = anlam” diye yaz: ' + rep.miss.join(', ')}</T> : null}
          </View>
        ) : null}
      </Card>
      <Card>
        <H3>{'Cambly kartlarım (' + mine.length + ')'}</H3>
        {mine.length ? mine.slice(0, 200).map(([id, c], i) => (
          <ListRow key={id} last={i === Math.min(mine.length, 200) - 1}>
            <View style={{ flex: 1 }}><T w="800">{c.f}</T><Mute s={13.5}>{c.b}</Mute></View>
            <Mute s={12.5}>{fmtD(c.d)}</Mute>
          </ListRow>
        )) : <Empty text="Sözlükte bulunan kelimeler normal kart olur; anlamını yazdıkların burada listelenir." />}
      </Card>
    </View>
  );
}

// ---------- aylık değerlendirme ----------
function monthSummary(G, st, ym) {
  const E = st[G.key];
  const a = ym + '-01', b = ym + '-31';
  const s = G.statsBetween(E, a, b);
  let mins = 0;
  for (const [d, L] of Object.entries(st.study.log || {})) if (d >= a && d <= b) mins += +((L.by || {})[G.name]) || 0;
  const lessons = Object.values(E.done || {}).filter((d) => d >= a && d <= b).length;
  const talks = (E.talk || []).filter((x) => x.d >= a && x.d <= b).length;
  const P = E.prog || {};
  return {
    mins, lessons, talks, reviews: s[0], acc: s[0] ? Math.round((s[1] / s[0]) * 100) : null,
    read: rangeMins(E, 'r', a, b), listen: rangeMins(E, 'l', a, b), speak: rangeMins(E, 's', a, b),
    writes: (P.writes || []).filter((x) => x.d >= a && x.d <= b).length,
  };
}
const prevYm = (ym) => { const [y, m] = ym.split('-').map(Number); return m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0'); };
const ymName = (ym) => AY[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4);
// Ay sonuna doğru (25'inden sonra) bu ay, ayın ilk haftasında geçen ay değerlendirilmemişse
function monthDue(G, st) {
  const E = st[G.key], td = today(), day = +td.slice(8);
  const ym = monthKey(td);
  if (day >= 25 && !(E.month || {})[ym]) return ym;
  const p = prevYm(ym);
  const ps = day <= 7 ? monthSummary(G, st, p) : null;
  if (ps && !(E.month || {})[p] && ps.reviews + ps.lessons + ps.read + ps.listen + ps.speak + ps.writes > 0) return p;
  return null;
}
function MonthReview({ G, onExit }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { toast } = useUI();
  const top = useScrollTop();
  useEffect(() => { top(); }, []);
  const E = st[G.key];
  const [ym, setYm] = useState(monthDue(G, st) || monthKey());
  const cur = (E.month || {})[ym] || {};
  const [v, setV] = useState({ ok: cur.ok || '', bad: cur.bad || '', next: cur.next || '' });
  useEffect(() => { const c = (E.month || {})[ym] || {}; setV({ ok: c.ok || '', bad: c.bad || '', next: c.next || '' }); }, [ym]);
  const S = monthSummary(G, st, ym), P = monthSummary(G, st, prevYm(ym));
  const diff = (a, b) => (b ? (a >= b ? ' ↑' : ' ↓') : '');
  const save = () => {
    update(G.key, (d) => { d.month = d.month || {}; d.month[ym] = { d: today(), ok: v.ok.trim(), bad: v.bad.trim(), next: v.next.trim() }; });
    toast(ymName(ym) + ' değerlendirmesi kaydedildi');
  };
  const past = Object.entries(E.month || {}).filter(([k]) => k !== ym).sort((a, b) => b[0].localeCompare(a[0]));
  const box = (label, val) => (
    <View style={{ flexGrow: 1, flexBasis: 120, padding: 12, borderRadius: t.rm, backgroundColor: t.card2 }}>
      <Mute s={12.5}>{label}</Mute><T s={20} w="800">{val}</T>
    </View>
  );
  const area = (k, label, ph) => (
    <View style={{ gap: 5 }}>
      <Text style={{ fontSize: 14, fontWeight: '700', color: t.mute }}>{label}</Text>
      <TextInput value={v[k]} onChangeText={(x) => setV((o) => ({ ...o, [k]: x }))} multiline placeholder={ph} placeholderTextColor={t.mute}
        style={{ minHeight: 70, fontSize: 15.5, color: t.ink, borderWidth: 1, borderColor: t.line, borderRadius: t.rs, backgroundColor: t.card2, padding: 10, textAlignVertical: 'top' }} />
    </View>
  );
  return (
    <View style={{ gap: 14 }}>
      <Row wrap={false}>
        <IconBtn name="arrow-back" label="Geri" onPress={onExit} />
        <View style={{ flex: 1 }}><T s={20} w="800">Aylık değerlendirme</T><Mute s={13.5}>Ne işe yaradı, ne yaramadı? Planını aydan aya kendine göre ayarla.</Mute></View>
      </Row>
      <Row>
        <Chip label={ymName(prevYm(monthKey()))} on={ym === prevYm(monthKey())} onPress={() => setYm(prevYm(monthKey()))} />
        <Chip label={ymName(monthKey())} on={ym === monthKey()} onPress={() => setYm(monthKey())} />
      </Row>
      <Card>
        <H3>{ymName(ym) + ' özeti'}</H3>
        <Row>
          {box('Çalışma süresi', hm(S.mins) + diff(S.mins, P.mins))}
          {box('Biten ders', S.lessons + diff(S.lessons, P.lessons))}
          {box('Kart tekrarı', S.reviews + diff(S.reviews, P.reviews))}
          {box('Hatırlama', S.acc === null ? '—' : '%' + S.acc)}
          {box('Konuşma kaydı', String(S.talks))}
          {S.read || P.read ? box('Okuma', hm(S.read) + diff(S.read, P.read)) : null}
          {S.listen || P.listen ? box('Dinleme', hm(S.listen) + diff(S.listen, P.listen)) : null}
          {S.speak || P.speak ? box('Konuşma saati', hm(S.speak) + diff(S.speak, P.speak)) : null}
          {S.writes || P.writes ? box('Yazı', String(S.writes)) : null}
        </Row>
        <Mute s={12.5}>Oklar bir önceki aya göre. Hatırlama oranı %85–95 arasındaysa tekrar temposu iyi demektir.</Mute>
      </Card>
      <Card>
        {area('ok', 'Ne işe yaradı?', 'Örn. sabah kahvaltıda tekrar yapmak, konuşma kayıtları…')}
        {area('bad', 'Ne işe yaramadı?', 'Örn. akşam çok yorgundum, B2 metinleri zor geldi…')}
        {area('next', 'Gelecek ay neyi değiştireceğim?', 'Örn. her gün 10 dk dinleme, Cambly kelimelerini aynı gün ekleme…')}
        <Row><Btn kind="pri" icon="save-outline" title="Kaydet" onPress={save} /></Row>
      </Card>
      {past.length ? (
        <Card>
          <H3>Önceki değerlendirmeler</H3>
          {past.map(([k, m], i) => (
            <View key={k} style={{ gap: 3, paddingVertical: 8, borderBottomWidth: i === past.length - 1 ? 0 : 1, borderColor: t.line }}>
              <T w="800">{ymName(k)}</T>
              {m.ok ? <Text style={{ color: t.ink }}><Text style={{ fontWeight: '800', color: t.grn }}>{'İşe yaradı: '}</Text>{m.ok}</Text> : null}
              {m.bad ? <Text style={{ color: t.ink }}><Text style={{ fontWeight: '800', color: t.red }}>{'Yaramadı: '}</Text>{m.bad}</Text> : null}
              {m.next ? <Text style={{ color: t.ink }}><Text style={{ fontWeight: '800', color: t.accT }}>{'Değişiklik: '}</Text>{m.next}</Text> : null}
            </View>
          ))}
        </Card>
      ) : null}
    </View>
  );
}

// ---------- seviye seçimi ----------
function LevelPicker({ G, first, onDone, onTest }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { confirm, toast } = useUI();
  const E = st[G.key];
  const curLv = G.LESSONS[Math.min(G.currentIndex(E), G.LESSONS.length - 1)].lv;
  const choose = (lv) => {
    const go = () => {
      update(G.key, (d) => G.pickLevel(d, lv));
      toast(G.name + ': ' + lv + ' seviyesinin 1. dersinden başlıyorsun');
      onDone && onDone();
    };
    if (first) return go();
    confirm(lv + ' seviyesinin ilk dersine geçilsin mi? Bitirdiğin dersler ve kelime kartların silinmez; aradaki dersler "atlandı" olarak yine okunabilir.', go, 'Geç');
  };
  return (
    <Card border={first ? alpha(G.color, 0.5) : undefined}>
      <SectionHead icon="stats-chart" color={accentOf(G, t)} title={first ? 'Hangi seviyeden başlamak istersin?' : 'Seviye seç'}
        sub={first ? 'Emin değilsen 10 dakikalık testi çöz; seviyeni o önersin.' : 'Şu an: ' + curLv + (E.place ? ' · son test önerisi: ' + E.place.lv + ' (' + fmtD(E.place.d) + ')' : '')} />
      {onTest ? (
        <Pressable onPress={onTest} accessibilityRole="button"
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: t.rm, backgroundColor: pressed ? alpha(G.color, 0.25) : alpha(G.color, t.dark ? 0.2 : 0.1), borderWidth: 1.5, borderColor: alpha(G.color, 0.5) })}>
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: G.color, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="speedometer" size={22} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <T w="800">Seviye testi · ~10 dakika</T>
            <Mute s={13}>Kelime + okuma soruları; seviyeni test önersin</Mute>
          </View>
          <Ionicons name="chevron-forward" size={18} color={t.mute} />
        </Pressable>
      ) : null}
      {LEVELS.map((lv) => (
        <Pressable key={lv} onPress={() => choose(lv)} accessibilityRole="button" accessibilityLabel={lv + ' seviyesinden başla'}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: t.rm, borderWidth: 1,
            borderColor: !first && lv === curLv ? G.color : t.line, backgroundColor: pressed ? t.card2 : 'transparent' })}>
          <LvBadge lv={lv} big />
          <View style={{ flex: 1 }}>
            <T w="800">{LEVEL_TR[lv] + (E.place && E.place.lv === lv ? ' · test önerisi' : '')}</T>
            <Mute s={13}>{LEVEL_DESC[lv]}</Mute>
          </View>
          <Ionicons name="chevron-forward" size={18} color={t.mute} />
        </Pressable>
      ))}
    </Card>
  );
}

// ---------- kişisel öğrenme planı (hedef pili) ----------
function PlanCard({ G }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { toast } = useUI();
  const go = useGo();
  const E = st[G.key];
  const goals = st.goals.items.filter((g) => g.unit === 'saat' && g.subj === G.name);
  const curLv = G.LESSONS[Math.min(G.currentIndex(E), G.LESSONS.length - 1)].lv;
  const [lv, setLv] = useState(LEVELS[Math.min(5, Math.max(LEVELS.indexOf('B2'), LEVELS.indexOf(curLv) + 1))]);
  const [hrs, setHrs] = useState('');
  const sugg = Math.max(100, (LV_HOURS[lv] || 800) - (LV_HOURS[curLv] || 0));
  const create = () => {
    const target = parseFloat(String(hrs || sugg).replace(',', '.'));
    if (!(target > 0)) return toast('Saat yaz');
    update('goals', (d) => { d.items.push({ id: rid(), title: lv + ' ' + G.name, period: 'year', unit: 'saat', target, subj: G.name, logs: [], created: today() }); });
    toast('Plan oluşturuldu: ' + lv + ' ' + G.name + ', yılda ' + target + ' saat');
  };
  return (
    <Card>
      <SectionHead icon="battery-half" color={accentOf(G, t)} title="Kişisel öğrenme planım"
        sub={'Dil bölümünde geçirdiğin süre ve “' + G.name + '” seçili pomodorolar hedef pilini kendiliğinden doldurur.'} />
      {goals.length ? goals.map((g) => {
        const p = goalProgress(st, g);
        return (
          <Pressable key={g.id} onPress={() => go('hedef')} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Battery pct={p.pct} w={96} h={44} label={g.title} />
            <View style={{ flex: 1 }}>
              <T w="800">{g.title}</T>
              <Mute s={13}>{fmtAmount('saat', p.done) + ' / ' + fmtAmount('saat', g.target) + ' · ' + p.left + ' gün kaldı'}</Mute>
              {p.need > 0 ? <Mute s={13}>{'Yetişmek için günde ~' + fmtAmount('saat', p.perDay)}</Mute> : <T w="700" c={t.grn}>Hedefe ulaştın!</T>}
            </View>
          </Pressable>
        );
      }) : (
        <View style={{ gap: 8 }}>
          <Mute style={{ fontWeight: '700' }}>Hedef seviye</Mute>
          <Row>{LEVELS.slice(1).map((x) => <Chip key={x} label={x} on={lv === x} onPress={() => setLv(x)} />)}</Row>
          <Row style={{ alignItems: 'flex-end' }}>
            <Field label="Bu yıl (saat)" value={hrs} onChangeText={setHrs} keyboardType="decimal-pad" placeholder={String(sugg)} />
            <Btn kind="pri" icon="flag" title="Planı başlat" onPress={create} />
          </Row>
          <Mute s={12.5}>{curLv + ' → ' + lv + ' için yaklaşık ' + sugg + ' saat önerilir (rehberli öğrenme saati). Günde ' + Math.round((sugg / 365) * 60) + ' dakika eder.'}</Mute>
        </View>
      )}
    </Card>
  );
}

// ---------- aç / kapat kartı (dil ekranında ve Rutinler ekranında) ----------
export function LangSwitchCard({ G, compact }) {
  const t = useTheme();
  const { st, update } = useStore();
  const go = useGo();
  const E = st[G.key];
  const r = G.findRoutine(st.routines);
  const n = r ? streak(r.done) : 0;
  return (
    <Card border={E.on ? alpha(G.color, 0.5) : undefined}>
      <Row wrap={false}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: alpha(G.color, t.dark ? 0.25 : 0.12), alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 20 }}>{G.flag}</Text>
        </View>
        <Pressable style={{ flex: 1 }} onPress={compact ? () => go(G.route) : undefined}>
          <T w="800">{'Günlük ' + G.name + ' görevi'}</T>
          <Mute s={13}>{E.on ? 'Açık · her gün bir ders, rutin zincirinde' + (n ? ' · ' + n + ' günlük seri' : '') : 'Kapalı · açınca rutinlerine “' + G.routineName + '” eklenir'}</Mute>
        </Pressable>
        <Switch value={!!E.on} color={G.color} label={'Günlük ' + G.name + ' görevini aç ya da kapat'} onChange={(v) => G.setOn(update, st, v, rid)} />
      </Row>
    </Card>
  );
}

// Bugünkü planın adımları: 6 aylık program açıksa o ayın becerileri, değilse ders + tekrar + konuşma
function todayPlan(G, E, td = today()) {
  const due = G.dueCards(E, td).length;
  if (progOn(E)) return progSteps(E, G.key, due, td);
  const rev = ((E.stats || {})[td] || [0])[0];
  const talked = (E.talk || []).some((x) => x.d === td);
  return [
    { k: 'review', icon: 'albums', title: due ? 'Kelime tekrarı · ' + due + ' kart' : 'Kelime tekrarı', sub: due ? '~' + Math.max(1, Math.round(due * 0.15)) + ' dk' : rev ? rev + ' kart tekrar edildi' : 'Bugün bekleyen kart yok', done: !due },
    { k: 'lesson', icon: 'book', title: G.doneToday(E, td) ? 'Günün dersi bitti' : 'Günün dersi', sub: G.finishedAll(E) ? 'Tüm dersler bitti' : (() => { const L = G.LESSONS[G.currentIndex(E)]; return L.lv + ' · ' + L.title; })(), done: G.doneToday(E, td) || G.finishedAll(E) },
    { k: 'talk', icon: 'mic', title: 'Konuşma · 1 dakika', sub: talked ? 'Bugün kaydettin' : 'Günün sorusunu cevapla', done: talked },
  ];
}

// Ana ekran kartı
export function LangHomeCard({ G }) {
  const t = useTheme();
  const { st } = useStore();
  const go = useGo();
  const E = st[G.key];
  if (!E.on && !progOn(E)) return null;
  const steps = todayPlan(G, E);
  const n = steps.filter((x) => x.done).length, all = n === steps.length;
  const m = progMonth(E);
  return (
    <Card border={alpha(G.color, 0.45)}>
      <SectionHead icon="language" color={accentOf(G, t)} title={G.flag + ' Bugünkü ' + G.name + ' planı' + (m ? ' · ' + (m <= 6 ? m + '. ay' : 'program sonrası') : '')}
        sub={all ? 'Hepsi tamam ✓' : steps.filter((x) => !x.done).map((x) => x.title).join(' · ')}
        right={<Btn sm kind={all ? undefined : 'pri'} title={all ? 'Aç' : 'Devam'} onPress={() => go(G.route)} />} />
      <RunBanner G={G} onOpen={() => go(G.route)} />
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {steps.map((x) => <View key={x.k} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: x.done ? t.grn : t.card2 }} />)}
      </View>
    </Card>
  );
}

// ---------- dil ana ekranı ----------
function LangScreen({ G }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { toast } = useUI();
  const top = useScrollTop();
  const [view, setView] = useState({ v: 'home' });
  const E = st[G.key], td = today();
  const back = () => { stopSpeech(); setView({ v: 'home' }); top(); };
  const touch = useLangClock(G, view.v !== 'home');
  useEffect(() => {
    if (view.v === 'home') return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => sub.remove();
  }, [view.v]);
  // Programdayken günün tüm adımları bitince rutin zinciri işaretlenir
  const planDone = progOn(E) && E.on && todayPlan(G, E, td).every((x) => x.done);
  useEffect(() => { if (planDone) G.markRoutine(update); }, [planDone, td]);
  const [time, setTime] = useState(E.time || '');
  const wrap =(el) => <View onTouchStart={touch} onStartShouldSetResponderCapture={() => { touch(); return false; }}>{el}</View>;
  if (view.v === 'lesson') return wrap(<Lesson key={view.idx + ':' + view.fresh} G={G} idx={view.idx} fresh={view.fresh} onExit={back} />);
  if (view.v === 'review') return wrap(<Review G={G} onExit={back} />);
  if (view.v === 'words') return wrap(<WordBook G={G} onExit={back} />);
  if (view.v === 'archive') return wrap(<Archive G={G} onExit={back} onOpen={(i, fresh) => setView({ v: 'lesson', idx: i, fresh })} onReview={(id) => setView({ v: 'rev', id, from: 'archive' })} />);
  if (view.v === 'rev') {
    return wrap(<ReviewText G={G} id={view.id} onExit={(nid) => {
      stopSpeech();
      if (typeof nid === 'string') return setView({ v: 'rev', id: nid, from: view.from });
      return view.from === 'archive' ? setView({ v: 'archive' }) : back();
    }} />);
  }
  if (view.v === 'lists') return wrap(<ListImport G={G} onExit={back} />);
  // 6 aylık program
  const openV = (v) => { setView({ v }); top(); };
  if (view.v === 'prog') return wrap(<ProgramScreen G={G} onExit={back} onOpen={openV} />);
  if (view.v === 'gram') return wrap(<GrammarScreen G={G} onExit={back} />);
  if (view.v === 'read') return wrap(<SkillScreen key="r" G={G} k="r" onExit={back} onArchive={() => openV('archive')} />);
  if (view.v === 'listen') return wrap(<SkillScreen key="l" G={G} k="l" onExit={back} />);
  if (view.v === 'write') return wrap(<WriteScreen G={G} onExit={back} />);
  if (view.v === 'speak') return wrap(<SpeakScreen G={G} onExit={back} onTalk={() => openV('talk')} onCambly={() => openV('cambly')} />);
  if (view.v === 'test') return wrap(<PlacementTest G={G} onExit={back} />);
  if (view.v === 'cambly') return wrap(<CamblyWords G={G} onExit={back} />);
  if (view.v === 'talk') return wrap(<TalkScreen G={G} onExit={back} />);
  if (view.v === 'month') return wrap(<MonthReview G={G} onExit={back} />);
  if (view.v === 'exit') return wrap(<ExitTask G={G} lv={view.lv} onExit={back} />);
  if (view.v === 'level') {
    return (
      <View style={{ gap: 14 }}>
        <Row wrap={false}>
          <IconBtn name="arrow-back" label="Geri" onPress={back} />
          <T s={20} w="800" style={{ flex: 1 }}>{G.name + ' seviyesi'}</T>
        </Row>
        <LevelPicker G={G} onDone={back} onTest={() => setView({ v: 'test' })} />
      </View>
    );
  }

  const LS = G.LESSONS;
  const idx = G.currentIndex(E);
  const all = G.finishedAll(E);
  const lp = G.levelProgress(idx);
  const total = LS.length;
  const nDone = Object.keys(E.done).length;
  const fresh = !E.picked && !nDone && !idx;
  const due = G.dueCards(E, td).length;
  const steps = todayPlan(G, E, td);
  const nSteps = steps.filter((x) => x.done).length;
  const known = G.knownSet(E);
  const sug = !fresh ? G.suggestReading(E, known) : null;
  const ret = G.retention(E);
  const mDue = monthDue(G, st);
  const openStep = (k) => {
    if (k === 'review') return due ? setView({ v: 'review' }) : toast('Bugün bekleyen kart yok');
    if (k === 'lesson') return all ? setView({ v: 'archive' }) : setView({ v: 'lesson', idx, fresh: true });
    if (['gram', 'read', 'listen', 'write', 'speak'].includes(k)) return openV(k);
    return setView({ v: 'talk' });
  };
  const prog = progOn(E), pm = progMonth(E, td);
  const saveTime = () => {
    if (time && !isTime(time)) return toast('Saati SS:DD olarak yaz (ör. 20:30)');
    update(G.key, (d) => { d.time = time; });
    update('routines', (d) => { const r = d.items.find((x) => x.sys === G.sys); if (r) r.rTime = time; });
    toast(time ? 'Her gün ' + time + '\'de hatırlatılacak' : 'Hatırlatma kapatıldı');
  };
  const curLvDone = !all && G.levelDone(E, lp.lv);
  const exitLv = LEVELS.find((lv) => G.levelDone(E, lv) && !((E.exit || {})[lv] || {}).ok);
  const tools = [
    ['words', 'book', 'Kelime defteri', G.learnedCount(E) + ' kelime'],
    ['archive', 'list', 'Dersler', nDone + ' / ' + total],
    ['talk', 'mic', 'Konuşma kayıtları', (E.talk || []).filter((x) => x.kind !== 'cikis').length + ' kayıt'],
    ['cambly', 'school', 'Cambly kelimeleri', 'Ders notlarından ekle'],
    ['test', 'speedometer', 'Seviye testi', E.place ? 'Son: ' + E.place.lv : '~10 dakika'],
    ['month', 'calendar', 'Aylık değerlendirme', mDue ? 'Zamanı geldi' : 'Ne işe yaradı?'],
    ['lists', 'layers', G.key === 'eng' ? 'Oxford listeleri' : 'Goethe listeleri',
      Object.keys(E.lw || {}).length ? Object.keys(E.lw).length + ' kelime' + ((E.lp || []).length ? ' · ' + E.lp.length + ' kalıp' : '') : 'Listeni içe aktar'],
  ];
  const sugR = sug && sug.review;
  const sugL = sug && !sugR ? LS[sug.i] : null;
  return (
    <View style={{ gap: 16 }}>
      {fresh ? <LevelPicker G={G} first onTest={() => setView({ v: 'test' })} /> : null}

      {/* Bugünkü plan */}
      <Card style={{ backgroundColor: t.hero || G.color, gap: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row style={{ gap: 8 }}>
            <View style={{ backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 }}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{G.flag + ' ' + (all ? 'C2 ✓' : lp.lv)}</Text>
            </View>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontWeight: '700' }}>{all ? 'Tüm seviyeler bitti' : LEVEL_TR[lp.lv] + ' · Ders ' + lp.n + ' / ' + lp.of}</Text>
          </Row>
          <Pressable onPress={() => setView({ v: 'level' })} hitSlop={6}><Text style={{ color: '#fff', fontWeight: '800', textDecorationLine: 'underline' }}>Seviye</Text></Pressable>
        </Row>
        {prog ? (
          <Pressable onPress={() => openV('prog')} hitSlop={6}>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontWeight: '700' }}>{(pm <= 6 ? '6 aylık program · ' + pm + '. ay: ' : '6 aylık program bitti · ') + phaseOf(pm).title + ' ›'}</Text>
          </Pressable>
        ) : null}
        <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>{nSteps === steps.length ? 'Bugünkü planın tamam 🎉' : 'Bugünkü planın · ' + nSteps + ' / ' + steps.length}</Text>
        {steps.map((x, i) => {
          const nextUp = !x.done && steps.slice(0, i).every((y) => y.done);
          return (
            <Pressable key={x.k} onPress={() => openStep(x.k)} accessibilityRole="button" accessibilityLabel={x.title}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: t.rm,
                backgroundColor: nextUp ? '#fff' : pressed ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.12)' })}>
              <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: x.done ? t.grn : nextUp ? G.color : 'rgba(255,255,255,0.2)' }}>
                <Ionicons name={x.done ? 'checkmark' : x.icon} size={19} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15.5, fontWeight: '800', color: nextUp ? (t.dark ? '#0F242B' : t.ink) : '#fff', textDecorationLine: x.done ? 'line-through' : 'none' }} numberOfLines={1}>{x.title}</Text>
                <Text style={{ fontSize: 13, color: nextUp ? '#5B6F75' : 'rgba(255,255,255,0.78)' }} numberOfLines={1}>{x.sub}</Text>
              </View>
              {nextUp ? <Ionicons name="arrow-forward-circle" size={28} color={G.color} /> : <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.7)" />}
            </Pressable>
          );
        })}
        <View style={{ gap: 4 }}>
          <View style={{ height: 6, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' }}>
            <View style={{ width: (Math.min(idx, total) / total) * 100 + '%', height: '100%', backgroundColor: t.gold || '#FFC857' }} />
          </View>
          <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 12.5, fontWeight: '600' }}>{nDone + ' / ' + total + ' ders · A1 → C2'}</Text>
        </View>
        {G.doneToday(E, td) && !all ? <HeroBtn icon="play-forward" title="Sonraki dersi şimdi aç" onPress={() => setView({ v: 'lesson', idx, fresh: true })} /> : null}
      </Card>

      <ProgramCard G={G} onOpen={openV} />

      {mDue ? (
        <Card bg={alpha(t.gold || t.yel, 0.14)} border={alpha(t.gold || t.yel, 0.5)}>
          <SectionHead icon="calendar" color={t.yelT || t.yel} title={ymName(mDue) + ' değerlendirmesi'} sub="2 dakika: ne işe yaradı, ne yaramadı, gelecek ay neyi değiştireceksin?"
            right={<Btn sm kind="pri" title="Yap" onPress={() => setView({ v: 'month' })} />} />
        </Card>
      ) : null}

      {exitLv || curLvDone ? (
        <Card bg={alpha(t.grn, 0.1)} border={alpha(t.grn, 0.45)}>
          <SectionHead icon="ribbon" color={t.grn} title={(exitLv || lp.lv) + ' seviyesini bitirdin!'} sub="Seviye sonu görevi: 150 kelimelik e-posta + 2 dakikalık konuşma."
            right={<Btn sm kind="pri" title="Başla" onPress={() => setView({ v: 'exit', lv: exitLv || lp.lv })} />} />
        </Card>
      ) : null}

      {sug && !(sug.i === idx && !G.doneToday(E, td)) ? (
        <Card>
          <SectionHead icon={sugR ? 'repeat' : 'book-outline'} color={accentOf(G, t)} title={sugR ? 'Okuma önerisi · tekrar metni' : 'Okuma önerisi'}
            sub={'Bu metindeki kelimelerin %' + Math.floor(sug.p) + '\'ini biliyorsun' + (sug.inRange ? ' — okumak için ideal aralıkta.' : '.') + (sugR ? ' Az gördüğün kelimeler yeni bir hikâyede tekrar geçiyor.' : '')}
            right={<CovBadge p={sug.p} />} />
          <Row wrap={false}>
            <LvBadge lv={sugR ? sugR.lv : sugL.lv} />
            <T w="700" style={{ flex: 1 }} numberOfLines={1}>{sugR ? sugR.title.replace(/^(Review|Wiederholung):\s*/, '') : sugL.n + '. ' + sugL.title}</T>
            <Btn sm icon="book" title="Oku" onPress={() => (sugR ? setView({ v: 'rev', id: sugR.id }) : setView({ v: 'lesson', idx: sug.i, fresh: sug.i === idx && !E.done[sug.i] }))} />
          </Row>
        </Card>
      ) : null}

      <Grid min={300}>
        <Card>
          <H3>Kelimelerim</H3>
          <Row style={{ gap: 18 }}>
            <View><Text style={{ fontSize: 28, fontWeight: '800', color: t.ink }}>{G.learnedCount(E)}</Text><Mute s={13}>destede</Mute></View>
            <View><Text style={{ fontSize: 28, fontWeight: '800', color: t.grn }}>{G.masteredCount(E)}</Text><Mute s={13}>yerleşen</Mute></View>
            <View><Text style={{ fontSize: 28, fontWeight: '800', color: due ? t.yelT || t.yel : t.ink }}>{due}</Text><Mute s={13}>bugün</Mute></View>
            <View><Text style={{ fontSize: 28, fontWeight: '800', color: t.ink }}>{ret === null ? '—' : '%' + ret}</Text><Mute s={13}>hatırlama (30 g)</Mute></View>
          </Row>
          {due ? <Btn kind="pri" icon="albums" title={'Tekrara başla (' + due + ')'} onPress={() => setView({ v: 'review' })} /> : null}
        </Card>
        <PlanCard G={G} />
      </Grid>

      <Card>
        <H3>Araçlar</H3>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
          {tools.map(([v, ic, l, sub]) => (
            <View key={v} style={{ width: '50%', padding: 5 }}>
              <Pressable onPress={() => setView({ v })} accessibilityRole="button" accessibilityLabel={l}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, padding: 10, borderRadius: t.rm, backgroundColor: pressed ? alpha(G.color, 0.16) : t.card2 })}>
                <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: alpha(G.color, t.dark ? 0.3 : 0.14), alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={ic} size={19} color={accentOf(G, t)} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: t.ink }} numberOfLines={1}>{l}</Text>
                  <Text style={{ fontSize: 12, color: v === 'month' && mDue ? (t.yelT || t.yel) : t.mute }} numberOfLines={1}>{sub}</Text>
                </View>
              </Pressable>
            </View>
          ))}
        </View>
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <H3>Seviyeler</H3>
          <Btn sm icon="swap-vertical" title="Değiştir" onPress={() => setView({ v: 'level' })} />
        </Row>
        {LEVELS.map((lv) => {
          const ids = G.levelIds(lv);
          const n = ids.filter((i) => E.done[i]).length;
          const here = !all && lp.lv === lv;
          const ex = (E.exit || {})[lv];
          return (
            <View key={lv} style={{ gap: 4 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Row style={{ gap: 8 }}><LvBadge lv={lv} /><T w={here ? '800' : '600'}>{LEVEL_TR[lv] + (here ? ' · şu an' : '')}</T></Row>
                <Row style={{ gap: 6 }}>
                  {ex && ex.ok ? <Ionicons name="ribbon" size={16} color={t.grn} accessibilityLabel="Çıkış görevi tamam" /> : null}
                  {n === ids.length || here ? (
                    <Pressable onPress={() => setView({ v: 'exit', lv })} hitSlop={6}><Text style={{ fontSize: 12.5, fontWeight: '800', color: t.accT }}>Çıkış görevi</Text></Pressable>
                  ) : null}
                  <Mute s={13}>{n + ' / ' + ids.length}</Mute>
                </Row>
              </Row>
              <Bar pct={(n / ids.length) * 100} color={G.color} h={7} />
            </View>
          );
        })}
      </Card>

      <LangSwitchCard G={G} />
      <Card>
        <H3>Ayarlar</H3>
        <Check label="İki yönlü kartlar" sub={'Kelimeyi bir kez bildikten sonra Türkçe → ' + G.name + ' kartı da açılır; kelimeyi konuşurken kullanmana hazırlar.'}
          value={E.opt.rev !== false} onChange={(v) => update(G.key, (d) => { d.opt = { ...(d.opt || {}), rev: v }; })} />
        <Check label="Metinde seviye renkleri" sub="Kelimeleri CEFR seviyesine göre renklendir (A1 yeşil → C2 pembe)."
          value={!!E.opt.colors} onChange={(v) => update(G.key, (d) => { d.opt = { ...(d.opt || {}), colors: v }; })} />
        <Mute>Hatırlatma: görev açıkken her gün bu saatte bildirim gelir; dersi bitirdiysen gelmez.</Mute>
        <Row style={{ alignItems: 'flex-end' }}>
          <TimeField label="Saat" value={time} onChange={setTime} />
          <Btn title="Kaydet" onPress={saveTime} />
        </Row>
      </Card>

      <Card>
        <H3>Nasıl çalışır?</H3>
        <Mute>{'6 aylık program: 1. ay gramer (günde bir konu), 2. ay her gün 1 saat okuma ve okuma defteri, 3. ay buna haftada bir yazı, 4. ay her gün 1 saat dinleme, 5. ve 6. ay ana dili bu dil olan biriyle her gün ya da iki günde bir konuşma eklenir. Program açıkken “Bugünkü planın” o ayın becerilerinden oluşur. Okuma ve dinleme süresini sayaçla tutarsın; süre hedef pilini de doldurur.'}</Mute>
        <Mute>{'Program kapalıyken her gün üç adım: 1) Kelime tekrarı: kart önce soruyu gösterir, sen hatırlamaya çalışırsın, sonra cevabı açıp “Bilemedim / Zor / İyi / Kolay” dersin. FSRS algoritması bir sonraki tekrar gününü hafızana göre hesaplar. 2) Yeni ders: yeni kelimeler, metin (dinleyerek oku), kartlar ve kısa sınav. 3) Konuşma: günün sorusunu 1 dakika cevapla, kaydını dinle, kendini değerlendir.'}</Mute>
        <Mute>{'Metinde bir kelimeye dokununca “Desteye ekle” ile kelime, geçtiği cümleyle kart olur. Derslerde gördüğün yüzde, metindeki kelimelerin kaçını bildiğini gösterir; %' + READ_MIN + '–' + READ_MAX + ' okumak için en verimli aralıktır. Bu bölümde geçirdiğin süre “' + G.name + '” çalışması olarak hedef pilini doldurur.'}</Mute>
      </Card>
    </View>
  );
}

export function English() { return <LangScreen key="eng" G={LANGS.eng} />; }
export function German() { return <LangScreen key="deu" G={LANGS.deu} />; }
