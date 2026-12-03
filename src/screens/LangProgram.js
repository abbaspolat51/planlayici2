// 6 aylık bireysel dil programı ekranları:
// program kartı · program sayfası · gramer · okuma / dinleme sayacı · haftalık yazı · konuşma saati
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, TextInput, Linking, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { useStore } from '../store';
import { useTheme, alpha } from '../theme';
import { T, Mute, H3, Card, Btn, Chip, Row, Field, Bar, Empty, IconBtn, SectionHead, useUI } from '../ui';
import { useNow, useScrollTop } from '../components';
import { today, addDays, fmtD, hm, mmss, tmState, weekStart } from '../logic';
import {
  PHASES, AFTER, NOTES, SKILL, DAILY, WORD_GOAL, PROG_DAYS, GRAMMAR, LISTEN, SPEAK, MAX_RUN,
  progOn, progMonth, phaseOf, monthDay, phaseStart, mins, rangeMins, weekMins, wroteThisWeek, spokeRecently,
  gramDone, gramNext, weekIndex, addMins,
} from '../lang/program';
import { TALK_QS } from '../lang/talk';

const say = (text, lang) => {
  try { Speech.stop(); Speech.speak(String(text), { language: lang, rate: Platform.OS === 'web' ? 0.9 : 0.85 }); } catch (e) { /* ses yok */ }
};
const accentOf = (G, t) => (t.dark ? G.colorDark : G.color);
const wordsOf = (s) => (String(s || '').trim().match(/[\p{L}\p{N}'’-]+/gu) || []).length;

// Programda geçen süre çalışma kaydına da yazılsın (hedef pili). Pomodoro çalışıyorsa zaten yazılıyor.
function useCredit(G) {
  const { st, update } = useStore();
  return (k, m) => {
    if (!(m > 0)) return;
    const d = today();
    update(G.key, (x) => { addMins(x, k, m, d); G.bump(x, 3, m, d); });
    if (tmState(st.study).run) return;
    update('study', (S) => {
      const L = S.log[d] || (S.log[d] = { m: 0, n: 0, by: {} });
      L.by = L.by || {};
      L.m += m;
      L.by[G.name] = (L.by[G.name] || 0) + m;
    });
  };
}
function useStopRun(G) {
  const { st, update } = useStore();
  const { toast } = useUI();
  return () => {
    const R = st[G.key].prog.run;
    if (!R) return;
    const m = Math.min(MAX_RUN, Math.floor((Date.now() - R.t0) / 60000));
    update(G.key, (x) => { x.prog.run = null; });
    if (m > 0) {
      const d = today();
      update(G.key, (x) => { addMins(x, R.k, m, d); G.bump(x, 3, m, d); });
      if (!tmState(st.study).run) {
        update('study', (S) => {
          const L = S.log[d] || (S.log[d] = { m: 0, n: 0, by: {} });
          L.by = L.by || {};
          L.m += m;
          L.by[G.name] = (L.by[G.name] || 0) + m;
        });
      }
    }
    toast(m > 0 ? SKILL[R.k][0] + ': ' + m + ' dakika yazıldı' + (m >= MAX_RUN ? ' (en fazla ' + MAX_RUN + ' dk)' : '') : '1 dakikadan kısa sürdü, yazılmadı');
  };
}
// Çalışan okuma / dinleme sayacı şeridi
export function RunBanner({ G, onOpen }) {
  const t = useTheme();
  const { st } = useStore();
  const now = useNow(1000);
  const stop = useStopRun(G);
  const R = st[G.key].prog.run;
  if (!R) return null;
  return (
    <Pressable onPress={onOpen ? () => onOpen(R.k) : undefined}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: t.rm, backgroundColor: alpha(G.color, t.dark ? 0.3 : 0.12), borderWidth: 1, borderColor: alpha(G.color, 0.5) }}>
      <Ionicons name={SKILL[R.k][1]} size={22} color={accentOf(G, t)} />
      <View style={{ flex: 1 }}>
        <T w="800">{SKILL[R.k][0] + ' sürüyor'}</T>
        <Text style={{ fontSize: 22, fontWeight: '800', color: t.ink, fontVariant: ['tabular-nums'] }}>{mmss(Math.max(0, now - R.t0))}</Text>
      </View>
      <Btn kind="pri" icon="stop" title="Bitir" onPress={stop} />
    </Pressable>
  );
}

// ---------- dil ana ekranındaki program kartı ----------
export function ProgramCard({ G, onOpen }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { toast, confirm } = useUI();
  const E = st[G.key], td = today();
  const start = (skipGram) => {
    const go = () => {
      update(G.key, (d) => { d.prog.start = skipGram ? addDays(td, -PROG_DAYS) : td; });
      toast(skipGram ? '2. aydan (okuma) başladın' : '6 aylık program başladı: 1. ay gramer');
    };
    if (skipGram) return confirm('Grameri biliyorsan 1. ayı atlayıp okumadan başlayabilirsin. Gramer konuları yine açık kalır.', go, 'Başla');
    go();
  };
  if (!progOn(E)) {
    return (
      <Card border={alpha(G.color, 0.5)}>
        <SectionHead icon="trail-sign-outline" color={accentOf(G, t)} title={'6 aylık ' + G.name + ' programı'}
          sub="Her ay bir beceri eklenir: gramer → okuma → yazma → dinleme → konuşma. Günlük plan programa göre kurulur." />
        {PHASES.map((p) => (
          <Row key={p.n} wrap={false} style={{ gap: 10 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: alpha(G.color, 0.15), alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontWeight: '800', color: accentOf(G, t) }}>{p.n}</Text>
            </View>
            <T w="700" style={{ flex: 1 }}>{p.title}</T>
            <Row style={{ gap: 4 }}>{p.skills.map((k) => <Ionicons key={k} name={SKILL[k][1]} size={15} color={t.mute} />)}</Row>
          </Row>
        ))}
        <Mute s={13}>{NOTES[0]}</Mute>
        <Row>
          <Btn kind="pri" icon="play" title="Programı başlat" onPress={() => start(false)} />
          <Btn title="Grameri biliyorum, 2. aydan başla" onPress={() => start(true)} />
        </Row>
      </Card>
    );
  }
  const m = progMonth(E, td), P = phaseOf(m), day = monthDay(E, td);
  const r7 = weekMins(E, 'r', td), l7 = weekMins(E, 'l', td), s7 = weekMins(E, 's', td);
  const words = G.learnedCount(E);
  return (
    <Card border={alpha(G.color, 0.5)}>
      <Pressable onPress={() => onOpen('prog')} accessibilityRole="button">
        <Row style={{ justifyContent: 'space-between' }}>
          <Mute s={13} style={{ fontWeight: '800' }}>{m <= 6 ? m + '. ay · ' + day + '. gün' : 'Program tamamlandı'}</Mute>
          <Text style={{ color: t.accT, fontWeight: '800' }}>Program ›</Text>
        </Row>
        <T s={20} w="800">{P.title}</T>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {PHASES.map((p) => (
          <View key={p.n} style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: p.n < m ? t.grn : p.n === m ? G.color : t.card2, overflow: 'hidden' }}>
            {p.n === m ? <View style={{ width: (day / PROG_DAYS) * 100 + '%', height: '100%', backgroundColor: alpha('#fff', 0.35) }} /> : null}
          </View>
        ))}
      </View>
      <Mute s={13.5}>{P.text}</Mute>
      <RunBanner G={G} onOpen={(k) => onOpen(k === 'r' ? 'read' : 'listen')} />
      <Row style={{ gap: 14 }}>
        {P.skills.includes('gram') ? <Stat label="gramer" val={gramDone(E) + ' / ' + GRAMMAR[G.key].length} /> : null}
        {P.skills.includes('r') ? <Stat label="okuma (hafta)" val={hm(r7)} /> : null}
        {P.skills.includes('w') ? <Stat label="bu haftanın yazısı" val={wroteThisWeek(E, td) ? '✓' : '—'} /> : null}
        {P.skills.includes('l') ? <Stat label="dinleme (hafta)" val={hm(l7)} /> : null}
        {P.skills.includes('s') ? <Stat label="konuşma (hafta)" val={hm(s7)} /> : null}
      </Row>
      {m >= 5 ? (
        <View style={{ gap: 4 }}>
          <Row style={{ justifyContent: 'space-between' }}><Mute s={13}>6. ay hedefi: kelime ve kalıp</Mute><T w="800">{words + ' / ' + WORD_GOAL}</T></Row>
          <Bar pct={Math.min(100, (words / WORD_GOAL) * 100)} color={words >= WORD_GOAL ? t.grn : G.color} h={7} />
        </View>
      ) : null}
    </Card>
  );
}
function Stat({ label, val }) {
  const t = useTheme();
  return <View><Text style={{ fontSize: 20, fontWeight: '800', color: t.ink }}>{val}</Text><Mute s={12}>{label}</Mute></View>;
}

function Head({ title, sub, onExit, right }) {
  return (
    <Row wrap={false}>
      <IconBtn name="arrow-back" label="Geri" onPress={() => onExit()} />
      <View style={{ flex: 1 }}><T s={20} w="800">{title}</T>{sub ? <Mute s={13.5}>{sub}</Mute> : null}</View>
      {right || null}
    </Row>
  );
}

// ---------- program sayfası ----------
export function ProgramScreen({ G, onExit, onOpen }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { confirm, toast } = useUI();
  const top = useScrollTop();
  useEffect(() => { top(); }, []);
  const E = st[G.key], td = today();
  if (!progOn(E)) return <View style={{ gap: 14 }}><Head title="6 aylık program" onExit={onExit} /><ProgramCard G={G} onOpen={onOpen} /></View>;
  const m = progMonth(E, td);
  const shift = (n) => update(G.key, (d) => { d.prog.start = addDays(d.prog.start, -n * PROG_DAYS); });
  const words = G.learnedCount(E);
  const ps = (n) => phaseStart(E, n);
  // Bu ayın özeti
  const a = ps(Math.min(m, 7)), b = td;
  const days = Math.max(1, Math.min(PROG_DAYS, Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1));
  const rM = rangeMins(E, 'r', a, b), lM = rangeMins(E, 'l', a, b), sM = rangeMins(E, 's', a, b);
  const wN = (E.prog.writes || []).filter((w) => w.d >= a).length;
  return (
    <View style={{ gap: 14 }}>
      <Head title={'6 aylık ' + G.name + ' programı'} sub={'Başlangıç: ' + fmtD(E.prog.start) + ' ' + E.prog.start.slice(0, 4)} onExit={onExit} />
      <RunBanner G={G} onOpen={(k) => onOpen(k === 'r' ? 'read' : 'listen')} />
      <Card>
        <H3>{m <= 6 ? 'Bu ay (' + m + '. ay) şu ana kadar' : 'Son 30 gün'}</H3>
        <Row style={{ gap: 16 }}>
          <Stat label={'okuma · ort. ' + Math.round(rM / days) + ' dk/gün'} val={hm(rM)} />
          {m >= 4 ? <Stat label={'dinleme · ort. ' + Math.round(lM / days) + ' dk/gün'} val={hm(lM)} /> : null}
          {m >= 3 ? <Stat label="yazı" val={String(wN)} /> : null}
          {m >= 5 ? <Stat label="konuşma" val={hm(sM)} /> : null}
          <Stat label="kelime + kalıp" val={words + ' / ' + WORD_GOAL} />
        </Row>
        <Row>
          {[['gram', 'gram'], ['read', 'r'], ['write', 'w'], ['listen', 'l'], ['speak', 's']].map(([v, k]) => (
            <Btn key={v} sm icon={SKILL[k][1]} title={SKILL[k][0]} onPress={() => onOpen(v)} />
          ))}
        </Row>
      </Card>
      {PHASES.concat([{ n: 7, title: AFTER.title, skills: [], text: AFTER.text }]).map((p) => {
        const now = p.n === Math.min(m, 7), past = p.n < m;
        return (
          <Card key={p.n} border={now ? G.color : undefined} style={{ opacity: past ? 0.75 : 1 }}>
            <Row wrap={false} style={{ gap: 10 }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: past ? alpha(t.grn, 0.18) : now ? G.color : t.card2 }}>
                {past ? <Ionicons name="checkmark" size={18} color={t.grn} /> : p.n === 7 ? <Ionicons name="infinite" size={18} color={now ? '#fff' : t.mute} /> : <Text style={{ fontWeight: '800', color: now ? '#fff' : t.mute }}>{p.n}</Text>}
              </View>
              <View style={{ flex: 1 }}>
                <T w="800">{(p.n <= 6 ? p.n + '. ay · ' : '6. aydan sonra · ') + p.title}</T>
                <Mute s={12.5}>{fmtD(ps(p.n)) + (p.n <= 6 ? ' – ' + fmtD(addDays(ps(p.n), PROG_DAYS - 1)) : ' ve sonrası') + (now ? ' · şu an' : '')}</Mute>
              </View>
              <Row style={{ gap: 4 }}>{p.skills.map((k) => <Ionicons key={k} name={SKILL[k][1]} size={16} color={now ? accentOf(G, t) : t.mute} />)}</Row>
            </Row>
            <Mute s={13.5}>{p.text}</Mute>
          </Card>
        );
      })}
      <Card>
        <H3>Unutma</H3>
        {NOTES.map((n) => <Mute key={n} s={13.5}>{'• ' + n}</Mute>)}
      </Card>
      <Card>
        <H3>Programı ayarla</H3>
        <Mute s={13}>Bir aşamayı erken bitirdiysen ya da geride kaldıysan aşamayı kaydırabilirsin. Kayıtların silinmez.</Mute>
        <Row>
          {m > 1 ? <Btn icon="arrow-back" title="Önceki aya dön" onPress={() => shift(-1)} /> : null}
          {m <= 6 ? <Btn icon="arrow-forward" title="Sonraki aya geç" onPress={() => confirm((m + 1 <= 6 ? (m + 1) + '. aya (' + PHASES[m].title + ')' : 'Programın sonuna') + ' geçilsin mi?', () => shift(1), 'Geç')} /> : null}
          <Btn kind="danger" title="Programı bırak" onPress={() => confirm('Program kapatılsın mı? Okuma, dinleme, yazı ve konuşma kayıtların silinmez; yeniden başlatabilirsin.', () => { update(G.key, (d) => { d.prog.start = null; d.prog.run = null; }); toast('Program kapatıldı'); onExit(); }, 'Kapat')} />
        </Row>
      </Card>
    </View>
  );
}

// ---------- 1. ay: gramer ----------
export function GrammarScreen({ G, onExit }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { toast } = useUI();
  const top = useScrollTop();
  const E = st[G.key];
  const list = GRAMMAR[G.key] || [];
  const [i, setI] = useState(() => { const n = gramNext(E, G.key); return n === null ? 0 : n; });
  useEffect(() => { top(); }, [i]);
  const g = list[i], done = (E.prog.gram || {})[i];
  const n = gramDone(E);
  const mark = () => {
    update(G.key, (d) => { d.prog.gram = d.prog.gram || {}; d.prog.gram[i] = today(); });
    const next = list.findIndex((_, k) => k !== i && !(E.prog.gram || {})[k]);
    toast('“' + g.t + '” tamam');
    if (next >= 0) setI(next);
  };
  return (
    <View style={{ gap: 14 }}>
      <Head title="Gramer · 30 konu" sub={n + ' / ' + list.length + ' konu bitti · günde bir konu'} onExit={onExit} />
      <Bar pct={(n / list.length) * 100} color={G.color} h={7} />
      <Card border={alpha(G.color, 0.5)}>
        <Mute s={13} style={{ fontWeight: '800' }}>{'Konu ' + (i + 1) + ' / ' + list.length + (done ? ' · ' + fmtD(done) + ' tamamlandı' : '')}</Mute>
        <T s={21} w="800">{g.t}</T>
        <Text style={{ fontSize: 16, lineHeight: 24, color: t.ink }}>{g.x}</Text>
        {g.e.map(([a, b]) => (
          <Pressable key={a} onPress={() => say(a, G.tts)} accessibilityRole="button" accessibilityLabel={'Dinle: ' + a}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: t.rm, backgroundColor: t.card2 }}>
            <Ionicons name="volume-high-outline" size={19} color={t.accT} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16.5, fontWeight: '800', color: t.ink }}>{a}</Text>
              <Mute s={14}>{b}</Mute>
            </View>
          </Pressable>
        ))}
        <Mute s={13}>Örnekleri sesli tekrar et, sonra konuyla kendi 3 cümleni yaz ya da söyle.</Mute>
        <Row>
          {i > 0 ? <Btn icon="chevron-back" title="Önceki" onPress={() => setI(i - 1)} /> : null}
          {done ? <Btn title="Tekrar çalışacağım" onPress={() => update(G.key, (d) => { delete d.prog.gram[i]; })} />
            : <Btn kind="pri" icon="checkmark" title="Anladım, sıradaki" onPress={mark} />}
          {i < list.length - 1 ? <Btn icon="chevron-forward" title="Sonraki" onPress={() => setI(i + 1)} /> : null}
        </Row>
      </Card>
      <Card>
        <H3>Tüm konular</H3>
        {list.map((x, k) => {
          const d = (E.prog.gram || {})[k];
          return (
            <Pressable key={k} onPress={() => setI(k)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7, borderBottomWidth: k === list.length - 1 ? 0 : 1, borderColor: t.line }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: d ? alpha(t.grn, 0.18) : k === i ? G.color : t.card2 }}>
                {d ? <Ionicons name="checkmark" size={15} color={t.grn} /> : <Text style={{ fontSize: 12, fontWeight: '800', color: k === i ? '#fff' : t.mute }}>{k + 1}</Text>}
              </View>
              <T w={k === i ? '800' : '500'} style={{ flex: 1 }}>{x.t}</T>
            </Pressable>
          );
        })}
      </Card>
    </View>
  );
}

// Son 7 günün dakikaları
function WeekBars({ G, k, goal }) {
  const t = useTheme();
  const { st } = useStore();
  const E = st[G.key], td = today();
  const days = Array.from({ length: 7 }, (_, i) => addDays(td, i - 6));
  const top = Math.max(goal, ...days.map((d) => mins(E, k, d)));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 90 }}>
      {days.map((d) => {
        const v = mins(E, k, d);
        return (
          <View key={d} style={{ flex: 1, alignItems: 'center', gap: 3 }} accessibilityLabel={fmtD(d) + ': ' + v + ' dakika'}>
            <Text style={{ fontSize: 10.5, color: t.mute }}>{v || ''}</Text>
            <View style={{ width: '70%', height: Math.max(3, (v / top) * 56), borderRadius: 4, backgroundColor: v >= goal ? t.grn : v ? G.color : t.card2 }} />
            <Text style={{ fontSize: 10.5, color: d === td ? t.ink : t.mute, fontWeight: d === td ? '800' : '400' }}>{d.slice(8)}</Text>
          </View>
        );
      })}
    </View>
  );
}

// ---------- okuma / dinleme: günde 1 saat ----------
export function SkillScreen({ G, k, onExit, onArchive }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { toast } = useUI();
  const top = useScrollTop();
  useEffect(() => { top(); }, [k]);
  const E = st[G.key], td = today();
  const credit = useCredit(G);
  const stop = useStopRun(G);
  const R = E.prog.run;
  const [w, setW] = useState({ f: '', x: '', b: '' });
  const read = k === 'r';
  const goal = DAILY[k];
  const v = mins(E, k, td);
  const startRun = () => {
    if (R) return toast('Önce çalışan ' + SKILL[R.k][0].toLocaleLowerCase('tr') + ' sayacını bitir');
    update(G.key, (d) => { d.prog.run = { k, t0: Date.now() }; });
  };
  const saveWord = () => {
    if (!w.f.trim() || !w.b.trim()) return toast('Kelimeyi ve anlamını yaz');
    let r;
    update(G.key, (d) => { r = G.addCustom(d, w.f, w.b, w.x, 'okuma'); });
    toast(r === 'var' ? 'Bu kelime zaten defterde; güncellendi' : '“' + w.f.trim() + '” deftere ve kartlara eklendi');
    setW({ f: '', x: '', b: '' });
  };
  const notebook = useMemo(() => Object.entries(E.custom || {}).filter(([, c]) => c.src === 'okuma').sort((a, b) => (b[1].d || '').localeCompare(a[1].d || '')), [E.custom]);
  return (
    <View style={{ gap: 14 }}>
      <Head title={read ? 'Okuma · günde 1 saat' : 'Dinleme · günde 1 saat'}
        sub={read ? 'Edebiyat dışı bir kitap, makale ya da haber. Yavaş da olsa bırakma.' : 'Radyo, haber, dizi, YouTube… Başta hiç anlamasan da dinle.'} onExit={onExit} />
      <Card border={alpha(G.color, 0.5)}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T w="800">{'Bugün ' + v + ' / ' + goal + ' dk'}</T>
          {v >= goal ? <Text style={{ color: t.grn, fontWeight: '800' }}>Tamam ✓</Text> : <Mute s={13}>{goal - v + ' dk kaldı'}</Mute>}
        </Row>
        <Bar pct={Math.min(100, (v / goal) * 100)} color={v >= goal ? t.grn : G.color} h={8} />
        {R && R.k === k ? <RunBanner G={G} /> : (
          <Btn kind="pri" icon="play" title={read ? 'Okumaya başla (sayaç)' : 'Dinlemeye başla (sayaç)'} onPress={startRun} />
        )}
        <Mute s={13}>Sayaç uygulamayı kapatsan da sürer; bitince “Bitir”e bas. Sayacı unuttuysan süreyi elle ekle:</Mute>
        <Row>{[10, 15, 30, 60].map((m) => <Chip key={m} label={'+' + m + ' dk'} onPress={() => { credit(k, m); toast(m + ' dakika eklendi'); }} />)}</Row>
        <WeekBars G={G} k={k} goal={goal} />
      </Card>

      {read ? (
        <Card>
          <SectionHead icon="journal-outline" color={accentOf(G, t)} title="Okuma defteri"
            sub="Okuduğun metindeki bilmediğin kelimeyi geçtiği cümleyle yaz. Kelime karta dönüşür ve her gün ezber tekrarına girer." />
          <Field label="Kelime ya da kalıp" value={w.f} onChangeText={(x) => setW({ ...w, f: x })} autoCapitalize="none" placeholder={G.key === 'eng' ? 'ör. reluctant' : 'ör. die Ausnahme'} />
          <Field label="Geçtiği cümle" value={w.x} onChangeText={(x) => setW({ ...w, x })} placeholder="Metindeki cümleyi aynen yaz" multiline />
          <Field label="Türkçe anlamı" value={w.b} onChangeText={(x) => setW({ ...w, b: x })} placeholder="ör. isteksiz" />
          <Btn kind="pri" icon="add" title="Deftere ekle" onPress={saveWord} />
          {notebook.length ? (
            <View style={{ gap: 2 }}>
              <Mute s={13} style={{ fontWeight: '800' }}>{'Defterde ' + notebook.length + ' kelime · son eklenenler'}</Mute>
              {notebook.slice(0, 12).map(([id, c]) => (
                <View key={id} style={{ paddingVertical: 6, borderBottomWidth: 1, borderColor: t.line }}>
                  <Text style={{ color: t.ink }}><Text style={{ fontWeight: '800' }}>{c.f}</Text>{' · ' + c.b}</Text>
                  {c.x ? <Mute s={13} style={{ fontStyle: 'italic' }}>{'“' + c.x + '”'}</Mute> : null}
                </View>
              ))}
            </View>
          ) : null}
          <Mute s={13}>Uygulamadaki metinler de okuma sayılır; metinde kelimeye dokunup “Desteye ekle” dediğinde kelime cümlesiyle eklenir.</Mute>
          {onArchive ? <Btn icon="list" title="Uygulamadaki metinler" onPress={onArchive} /> : null}
        </Card>
      ) : (
        <Card>
          <SectionHead icon="radio-outline" color={accentOf(G, t)} title="Ne dinleyebilirim?" sub="Haber radyosu, podcast, dizi, belgesel. Altyazı açacaksan dinlediğin dilde aç." />
          {(LISTEN[G.key] || []).map(([l, url]) => (
            <Pressable key={url} onPress={() => Linking.openURL(url)} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40 }}>
              <Ionicons name="open-outline" size={17} color={t.accT} />
              <Text style={{ flex: 1, color: t.accT, fontWeight: '700' }}>{l}</Text>
            </Pressable>
          ))}
          <Mute s={13}>Duyduğun ama anlamadığın kelimeleri Kelime defterime “kendi kartı” olarak ekleyebilirsin.</Mute>
        </Card>
      )}
    </View>
  );
}

// ---------- 3. aydan itibaren: haftada bir yazı ----------
export function WriteScreen({ G, onExit }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { toast, confirm } = useUI();
  const top = useScrollTop();
  useEffect(() => { top(); }, []);
  const E = st[G.key], td = today();
  const q = TALK_QS[weekIndex(td) % TALK_QS.length];
  const qText = G.key === 'deu' ? q[2] : q[1];
  const [topic, setTopic] = useState('');
  const [text, setText] = useState('');
  const [open, setOpen] = useState(null);
  const n = wordsOf(text);
  const done = wroteThisWeek(E, td);
  const writes = (E.prog.writes || []).slice().reverse();
  const save = () => {
    if (n < 20) return toast('Biraz daha yaz (en az 20 kelime)');
    update(G.key, (d) => { d.prog.writes = [...(d.prog.writes || []), { d: today(), q: (topic.trim() || qText).slice(0, 160), text: text.slice(0, 4000), n }].slice(-60); });
    setText(''); setTopic('');
    toast('Yazın kaydedildi · ' + n + ' kelime');
  };
  return (
    <View style={{ gap: 14 }}>
      <Head title="Haftalık yazı" sub="Haftada bir, bir konu hakkında yaz: mektup, kompozisyon, ne olursa. %100 doğru olması gerekmez." onExit={onExit} />
      {done ? (
        <Card bg={alpha(t.grn, 0.1)} border={alpha(t.grn, 0.4)}>
          <Row wrap={false}><Ionicons name="checkmark-circle" size={22} color={t.grn} /><T w="700" style={{ flex: 1 }}>Bu haftanın yazısı tamam. İstersen bir tane daha yaz.</T></Row>
        </Card>
      ) : null}
      <Card>
        <SectionHead icon="bulb-outline" color={accentOf(G, t)} title="Bu haftanın konusu" sub={q[0]} />
        <Pressable onPress={() => say(qText, G.tts)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="volume-high-outline" size={18} color={t.accT} />
          <Text style={{ flex: 1, fontSize: 16.5, fontWeight: '800', color: t.ink }}>{qText}</Text>
        </Pressable>
        <Field label="Kendi konunu da yazabilirsin" value={topic} onChangeText={setTopic} placeholder="ör. Bir arkadaşa mektup" />
        <TextInput value={text} onChangeText={setText} multiline placeholder={'Yazını ' + G.name + ' yaz…'} placeholderTextColor={t.mute} autoCorrect={false}
          style={{ minHeight: 220, fontSize: 16, lineHeight: 23, color: t.ink, borderWidth: 1, borderColor: t.line, borderRadius: t.rs, backgroundColor: t.card2, padding: 12, textAlignVertical: 'top' }} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Mute s={13}>{n + ' kelime · hedef ~150'}</Mute>
          <Btn kind="pri" icon="save-outline" title="Kaydet" onPress={save} />
        </Row>
        <Mute s={13}>İpucu: Okuma defterine eklediğin kelimelerden ve gramer konularından en az üçünü kullanmaya çalış. Yazdıktan sonra bir hafta bekle, sonra yeniden okuyup düzelt.</Mute>
      </Card>
      <Card>
        <H3>{'Yazılarım (' + writes.length + ')'}</H3>
        {writes.length ? writes.map((w, i) => {
          const on = open === i;
          return (
            <Pressable key={w.d + i} onPress={() => setOpen(on ? null : i)} style={{ paddingVertical: 8, borderBottomWidth: i === writes.length - 1 ? 0 : 1, borderColor: t.line, gap: 4 }}>
              <Row wrap={false}>
                <View style={{ flex: 1 }}>
                  <T w="700" numberOfLines={on ? undefined : 1}>{w.q}</T>
                  <Mute s={12.5}>{fmtD(w.d) + ' ' + w.d.slice(0, 4) + ' · ' + w.n + ' kelime'}</Mute>
                </View>
                <Ionicons name={on ? 'chevron-up' : 'chevron-down'} size={18} color={t.mute} />
              </Row>
              {on ? (
                <View style={{ gap: 8 }}>
                  <Text selectable style={{ fontSize: 15.5, lineHeight: 23, color: t.ink }}>{w.text}</Text>
                  <Row><Btn sm kind="danger" icon="trash-outline" title="Sil" onPress={() => confirm('Bu yazı silinsin mi?', () => update(G.key, (d) => { d.prog.writes = d.prog.writes.filter((x) => !(x.d === w.d && x.text === w.text)); }), 'Sil')} /></Row>
                </View>
              ) : null}
            </Pressable>
          );
        }) : <Empty text="Henüz yazı yok. İlk yazın kısa olabilir; önemli olan her hafta yazmak." />}
      </Card>
    </View>
  );
}

// ---------- 5. aydan itibaren: ana dili bu dil olan biriyle konuşma saati ----------
export function SpeakScreen({ G, onExit, onTalk, onCambly }) {
  const t = useTheme();
  const { st, update } = useStore();
  const { toast } = useUI();
  const top = useScrollTop();
  useEffect(() => { top(); }, []);
  const E = st[G.key], td = today();
  const credit = useCredit(G);
  const [m, setM] = useState(30);
  const [who, setWho] = useState('');
  const [note, setNote] = useState('');
  const list = (E.prog.speak || []).slice().reverse();
  const ok = spokeRecently(E, td);
  const save = () => {
    update(G.key, (d) => { d.prog.speak = [...(d.prog.speak || []), { d: today(), m, who: who.trim().slice(0, 60), note: note.trim().slice(0, 300) }].slice(-300); });
    credit('s', m);
    setNote('');
    toast('Konuşma saati kaydedildi · ' + m + ' dk');
  };
  const last = list[0];
  return (
    <View style={{ gap: 14 }}>
      <Head title="Konuşma saati" sub={'Her gün ya da iki günde bir, ana dili ' + G.name + ' olan biriyle.'} onExit={onExit} />
      <Card bg={ok ? alpha(t.grn, 0.1) : undefined} border={ok ? alpha(t.grn, 0.4) : alpha(G.color, 0.5)}>
        <Row wrap={false}>
          <Ionicons name={ok ? 'checkmark-circle' : 'time-outline'} size={22} color={ok ? t.grn : accentOf(G, t)} />
          <T w="700" style={{ flex: 1 }}>{ok ? 'Bu ritimdesin: son konuşman ' + (last && last.d === td ? 'bugün' : 'dün') + '.' : last ? 'Son konuşma: ' + fmtD(last.d) + '. Bugün bir konuşma saati ayarla.' : 'Henüz konuşma saati yok.'}</T>
        </Row>
        <Row>
          {SPEAK.map(([l, url]) => <Btn key={url} icon="open-outline" title={l} onPress={() => Linking.openURL(url)} />)}
        </Row>
        <Mute s={13}>Gruplarda haftalık konuşma oturumu da kurabilirsin. Ama programın bu aşamasında asıl hedef, dili ana dili olarak konuşan biriyle konuşmak.</Mute>
      </Card>
      <Card>
        <H3>Konuşmayı kaydet</H3>
        <Row>{[15, 30, 45, 60].map((x) => <Chip key={x} label={x + ' dk'} on={m === x} onPress={() => setM(x)} />)}</Row>
        <Field label="Kiminle?" value={who} onChangeText={setWho} placeholder="ör. Cambly öğretmeni, dil arkadaşı" />
        <Field label="Not (isteğe bağlı)" value={note} onChangeText={setNote} placeholder="Hangi konular, hangi kelimeleri öğrendin?" multiline />
        <Row>
          <Btn kind="pri" icon="save-outline" title="Kaydet" onPress={save} />
          {onCambly ? <Btn icon="school" title="Ders kelimelerini ekle" onPress={onCambly} /> : null}
          {onTalk ? <Btn icon="mic" title="Kendi kaydım" onPress={onTalk} /> : null}
        </Row>
      </Card>
      <Card>
        <H3>{'Konuşmalarım · bu hafta ' + hm(weekMins(E, 's', td))}</H3>
        {list.length ? list.slice(0, 30).map((x, i) => (
          <View key={x.d + i} style={{ paddingVertical: 7, borderBottomWidth: i === Math.min(list.length, 30) - 1 ? 0 : 1, borderColor: t.line }}>
            <T w="700">{fmtD(x.d) + ' · ' + x.m + ' dk' + (x.who ? ' · ' + x.who : '')}</T>
            {x.note ? <Mute s={13}>{x.note}</Mute> : null}
          </View>
        )) : <Empty text="Konuştukça burada birikir." />}
      </Card>
    </View>
  );
}
