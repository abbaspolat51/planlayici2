// Dil bölümü: günlük konuşma görevi (mikrofonla kayıt), kayıt geçmişi ve 3 ay önceki kayıtla karşılaştırma,
// seviye sonu çıkış görevi (150 kelimelik e-posta + 2 dakikalık konuşma).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, Platform, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  useAudioRecorder, useAudioRecorderState, useAudioPlayer, useAudioPlayerStatus, RecordingPresets, AudioModule, setAudioModeAsync,
} from 'expo-audio';
import { useStore } from '../store';
import { useTheme, alpha } from '../theme';
import { T, Mute, H3, Card, Btn, Row, Check, Empty, IconBtn, SectionHead, useUI } from '../ui';
import { today, rid, fmtD, diffDays, AY } from '../logic';
import { LEVELS, dayPick } from '../lang/core';
import { TALK_QS, SELF_CHECK, EXIT_TASKS, EXIT_WORDS, EXIT_SECONDS } from '../lang/talk';

const native = Platform.OS !== 'web';
const FS = native ? require('expo-file-system/legacy') : null;
const webUris = new Set(); // bilgisayarda kayıtlar yalnızca sayfa açıkken dinlenebilir
const sec2 = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const langIdx = (G) => (G.key === 'deu' ? 2 : 1);

async function keepFile(uri, id) {
  if (!native) { webUris.add(uri); return uri; }
  try {
    const dir = FS.documentDirectory + 'konusma/';
    await FS.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
    const ext = (String(uri).match(/\.(\w{2,4})$/) || [, 'm4a'])[1];
    const to = dir + id + '.' + ext;
    await FS.copyAsync({ from: uri, to });
    return to;
  } catch (e) {
    return uri;
  }
}
async function fileOk(uri) {
  if (!uri) return false;
  if (!native) return webUris.has(uri);
  try { return (await FS.getInfoAsync(uri)).exists; } catch (e) { return false; }
}

// ---------- oynatıcı ----------
export function PlayBtn({ uri, label = 'Dinle', sm = true }) {
  const t = useTheme();
  const { toast } = useUI();
  const player = useAudioPlayer(null);
  const ps = useAudioPlayerStatus(player);
  const playing = !!(ps && ps.playing);
  const press = async () => {
    try {
      if (playing) { player.pause(); return; }
      if (!(await fileOk(uri))) return toast(native ? 'Bu kayıt bu cihazda yok' : 'Bilgisayarda kayıtlar sayfa kapanınca silinir; telefonda kalıcıdır');
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => {});
      player.replace({ uri });
      player.seekTo(0);
      player.play();
    } catch (e) { toast('Kayıt çalınamadı'); }
  };
  return <Btn sm={sm} icon={playing ? 'pause' : 'play'} title={playing ? 'Durdur' : label} onPress={press} />;
}

// ---------- kaydedici ----------
// Kayıt → dinle → onDone({ uri, sec }) ile teslim
function Recorder({ G, limit = 60, onDone }) {
  const t = useTheme();
  const { toast } = useUI();
  const rec = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const rs = useAudioRecorderState(rec, 250);
  const [phase, setPhase] = useState('idle'); // idle | rec | done
  const [last, setLast] = useState(null);
  const sec = Math.floor(((rs && rs.durationMillis) || 0) / 1000);
  const busy = useRef(false);
  const start = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const p = await AudioModule.requestRecordingPermissionsAsync();
      if (!p.granted) { toast('Mikrofon izni gerekli: Ayarlar → Uygulamalar → Planlayıcı → İzinler'); busy.current = false; return; }
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
      await rec.prepareToRecordAsync();
      rec.record();
      setPhase('rec');
    } catch (e) { toast('Kayıt başlatılamadı'); }
    busy.current = false;
  };
  const stop = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const s = Math.max(1, sec);
      await rec.stop();
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => {});
      const id = rid();
      const uri = await keepFile(rec.uri, id);
      setLast({ id, uri, sec: s });
      setPhase('done');
    } catch (e) { toast('Kayıt durdurulamadı'); setPhase('idle'); }
    busy.current = false;
  };
  useEffect(() => { if (phase === 'rec' && sec >= limit) stop(); }, [sec, phase]);
  const pct = Math.min(100, (sec / limit) * 100);
  const ac = t.dark ? G.colorDark : G.color;
  return (
    <View style={{ alignItems: 'center', gap: 10, paddingVertical: 6 }}>
      {phase !== 'done' ? (
        <>
          <Pressable onPress={phase === 'rec' ? stop : start} accessibilityRole="button" accessibilityLabel={phase === 'rec' ? 'Kaydı durdur' : 'Kayda başla'}
            style={({ pressed }) => ({ width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center',
              backgroundColor: phase === 'rec' ? t.red : ac, transform: [{ scale: pressed ? 0.94 : 1 }],
              borderWidth: 6, borderColor: alpha(phase === 'rec' ? t.red : ac, 0.25) })}>
            <Ionicons name={phase === 'rec' ? 'stop' : 'mic'} size={38} color="#fff" />
          </Pressable>
          <Text style={{ fontSize: 22, fontWeight: '800', color: t.ink, fontVariant: ['tabular-nums'] }}>{sec2(phase === 'rec' ? sec : 0) + ' / ' + sec2(limit)}</Text>
          <View style={{ alignSelf: 'stretch', height: 6, borderRadius: 3, backgroundColor: t.card2, overflow: 'hidden' }}>
            <View style={{ width: (phase === 'rec' ? pct : 0) + '%', height: '100%', backgroundColor: t.red }} />
          </View>
          <Mute s={13}>{phase === 'rec' ? 'Kaydediliyor… Süre dolunca kendiliğinden durur.' : 'Mikrofona dokun ve konuşmaya başla. Takılırsan durma, devam et.'}</Mute>
        </>
      ) : (
        <>
          <Row style={{ justifyContent: 'center' }}>
            <Ionicons name="checkmark-circle" size={24} color={t.grn} />
            <T w="800">{'Kayıt hazır · ' + sec2(last.sec)}</T>
          </Row>
          <Row style={{ justifyContent: 'center' }}>
            <PlayBtn uri={last.uri} label="Kendini dinle" sm={false} />
            <Btn icon="refresh" title="Yeniden kaydet" onPress={() => { setLast(null); setPhase('idle'); }} />
          </Row>
          <Btn kind="pri" icon="arrow-forward" title="Devam: kendini değerlendir" onPress={() => onDone(last)} />
        </>
      )}
    </View>
  );
}

function SelfCheck({ value, onChange }) {
  return (
    <View>
      {SELF_CHECK.map((s, i) => (
        <Check key={i} label={s} value={value.includes(i)} onChange={(v) => onChange(v ? [...value, i].sort() : value.filter((x) => x !== i))} />
      ))}
    </View>
  );
}

// ---------- günlük konuşma görevi ----------
export function TalkScreen({ G, onExit }) {
  const t = useTheme();
  const { st, update, dev } = useStore();
  const { toast, confirm } = useUI();
  const E = st[G.key], td = today();
  const lvI = Math.max(0, LEVELS.indexOf(G.LESSONS[Math.min(G.currentIndex(E), G.LESSONS.length - 1)].lv));
  const pool = TALK_QS.filter((q) => LEVELS.indexOf(q[3]) <= Math.max(1, lvI));
  const [off, setOff] = useState(0);
  const q = pool[(pool.indexOf(dayPick(pool, td + G.key)) + off) % pool.length];
  const [take, setTake] = useState(null);
  const [chk, setChk] = useState([]);
  const [note, setNote] = useState('');
  const [n, setN] = useState(0); // kaydedici sıfırlama
  const list = (E.talk || []).filter((x) => x.kind !== 'cikis').slice().reverse();
  const doneToday = list.some((x) => x.d === td);
  const save = () => {
    update(G.key, (d) => {
      d.talk = d.talk || [];
      d.talk.push({ id: take.id, d: td, q: q[langIdx(G)], tr: q[0], sec: take.sec, uri: take.uri, dev, chk, note: note.trim(), kind: 'gunluk' });
    });
    toast('Konuşma kaydı saklandı · ' + chk.length + ' / ' + SELF_CHECK.length + ' madde');
    setTake(null); setChk([]); setNote(''); setN((x) => x + 1);
  };
  // 3 ay önceki kayıtla karşılaştırma
  const latest = list[0];
  const old = latest ? list.filter((x) => diffDays(x.d, latest.d) >= 75).sort((a, b) => Math.abs(diffDays(a.d, latest.d) - 90) - Math.abs(diffDays(b.d, latest.d) - 90))[0] : null;
  const months = useMemo(() => {
    const g = {};
    for (const x of list) (g[x.d.slice(0, 7)] = g[x.d.slice(0, 7)] || []).push(x);
    return Object.entries(g);
  }, [E.talk]);
  return (
    <View style={{ gap: 14 }}>
      <Row wrap={false}>
        <IconBtn name="arrow-back" label="Geri" onPress={onExit} />
        <View style={{ flex: 1 }}><T s={20} w="800">{G.name + ' konuşma görevi'}</T><Mute s={13.5}>Her gün bir soru: 1 dakika konuş, kaydını dinle, kendini değerlendir.</Mute></View>
      </Row>
      <Card border={alpha(G.color, 0.45)}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row style={{ gap: 6 }}>
            <Ionicons name="chatbubbles" size={18} color={t.dark ? G.colorDark : G.color} />
            <Text style={{ fontWeight: '800', color: t.dark ? G.colorDark : G.color }}>{doneToday ? 'Bugünün görevi tamam ✓' : 'Günün sorusu'}</Text>
          </Row>
          {!take ? <Btn sm icon="shuffle" title="Başka soru" onPress={() => setOff((x) => x + 1)} /> : null}
        </Row>
        <T s={21} w="800">{q[langIdx(G)]}</T>
        <Mute>{q[0]}</Mute>
        {!take ? <Recorder key={n} G={G} limit={60} onDone={setTake} /> : (
          <View style={{ gap: 8 }}>
            <H3>Kendini değerlendir</H3>
            <Mute s={13}>Kaydını dinledikten sonra doğru olanları işaretle. Bu liste otomatik düzeltmenin yerini tutar; zamanla hangi maddelerin oturduğunu görürsün.</Mute>
            <SelfCheck value={chk} onChange={setChk} />
            <TextInput value={note} onChangeText={setNote} placeholder="Not: zorlandığın kelime, bir dahakine dikkat edeceğin şey…" placeholderTextColor={t.mute} multiline
              style={{ minHeight: 70, fontSize: 15, color: t.ink, borderWidth: 1, borderColor: t.line, borderRadius: t.rs, backgroundColor: t.card2, padding: 10, textAlignVertical: 'top' }} />
            <Row>
              <Btn title="Vazgeç" onPress={() => { setTake(null); setN((x) => x + 1); }} />
              <Btn kind="pri" icon="save-outline" title="Kaydı sakla" onPress={save} />
            </Row>
          </View>
        )}
      </Card>

      {latest && old ? (
        <Card>
          <SectionHead icon="git-compare" color={t.dark ? G.colorDark : G.color} title="3 ay önceki kendinle karşılaştır" sub="İki kaydı arka arkaya dinle: akıcılık, telaffuz, kelime çeşitliliği." />
          {[old, latest].map((x, i) => (
            <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: t.rm, backgroundColor: t.card2 }}>
              <View style={{ flex: 1 }}>
                <T w="800">{(i ? 'Son kayıt · ' : 'Önce · ') + fmtD(x.d)}</T>
                <Mute s={13} >{x.q}</Mute>
                <Mute s={12.5}>{sec2(x.sec) + ' · öz-değerlendirme ' + (x.chk || []).length + ' / ' + SELF_CHECK.length}</Mute>
              </View>
              <PlayBtn uri={x.uri} />
            </View>
          ))}
        </Card>
      ) : list.length ? (
        <Card><Mute>{'Kayıtların biriktikçe 3 ay önceki kaydınla karşılaştırma burada açılacak (ilk kaydın: ' + fmtD(list[list.length - 1].d) + ').'}</Mute></Card>
      ) : null}

      <Card>
        <H3>{'Kayıtlarım (' + list.length + ')'}</H3>
        {months.length ? months.map(([m, xs]) => (
          <View key={m} style={{ gap: 6 }}>
            <Mute style={{ fontWeight: '800' }}>{AY[+m.slice(5) - 1] + ' ' + m.slice(0, 4)}</Mute>
            {xs.map((x) => (
              <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, borderBottomWidth: 1, borderColor: t.line }}>
                <View style={{ flex: 1 }}>
                  <T w="700" s={14.5} numberOfLines={2}>{x.q}</T>
                  <Mute s={12.5}>{fmtD(x.d) + ' · ' + sec2(x.sec) + ' · ' + (x.chk || []).length + ' / ' + SELF_CHECK.length + ' madde' + (x.note ? ' · ' + x.note : '')}</Mute>
                </View>
                <PlayBtn uri={x.uri} />
                <IconBtn name="trash-outline" size={19} color={t.mute} label="Kaydı sil" onPress={() => confirm('Bu konuşma kaydı silinsin mi?', () => {
                  update(G.key, (d) => { d.talk = d.talk.filter((y) => y.id !== x.id); });
                  if (native && x.dev === dev) FS.deleteAsync(x.uri, { idempotent: true }).catch(() => {});
                })} />
              </View>
            ))}
          </View>
        )) : <Empty text="Henüz kayıt yok. İlk kaydın, ileride ilerlemeni ölçeceğin başlangıç noktası olacak." />}
        {!native ? <Mute s={12.5}>Bilgisayarda kayıtlar sayfa kapanınca dinlenemez; kalıcı kayıt için telefonu kullan.</Mute> : null}
      </Card>
    </View>
  );
}

// ---------- seviye sonu çıkış görevi ----------
export function ExitTask({ G, lv, onExit }) {
  const t = useTheme();
  const { st, update, dev } = useStore();
  const { toast } = useUI();
  const E = st[G.key];
  const prev = (E.exit || {})[lv] || {};
  const [mail, setMail] = useState(prev.mail || '');
  const [take, setTake] = useState(null);
  const [chk, setChk] = useState(prev.chk || []);
  const words = (mail.match(/[A-Za-zÀ-ÿĞğİıŞşÇçÜüÖöÄäß'’-]+/g) || []).length;
  const task = EXIT_TASKS[lv] || EXIT_TASKS.A1;
  const talkPrev = prev.talk ? (E.talk || []).find((x) => x.id === prev.talk) : null;
  const done = words >= EXIT_WORDS && (take || talkPrev);
  const save = () => {
    update(G.key, (d) => {
      d.exit = d.exit || {};
      let talkId = prev.talk || '';
      if (take) {
        talkId = take.id;
        d.talk = d.talk || [];
        d.talk.push({ id: take.id, d: today(), q: task[1], tr: task[1], sec: take.sec, uri: take.uri, dev, chk, note: '', kind: 'cikis' });
      }
      d.exit[lv] = { d: today(), mail: mail.trim(), talk: talkId, chk, ok: !!done };
    });
    toast(done ? lv + ' çıkış görevi tamamlandı 🎉' : 'Taslak kaydedildi');
    onExit();
  };
  return (
    <View style={{ gap: 14 }}>
      <Row wrap={false}>
        <IconBtn name="arrow-back" label="Geri" onPress={onExit} />
        <View style={{ flex: 1 }}><T s={20} w="800">{lv + ' seviye sonu görevi'}</T><Mute s={13.5}>Gerçek hayattan bir yazma ve bir konuşma görevi: seviyeni kullanarak göster.</Mute></View>
      </Row>
      <Card>
        <SectionHead icon="mail" color={t.dark ? G.colorDark : G.color} title={'1. E-posta (' + EXIT_WORDS + ' kelime)'} sub={task[0]} />
        <TextInput value={mail} onChangeText={setMail} multiline placeholder={G.name + ' yaz…'} placeholderTextColor={t.mute} autoCapitalize="sentences"
          style={{ minHeight: 200, fontSize: 16, lineHeight: 23, color: t.ink, borderWidth: 1, borderColor: t.line, borderRadius: t.rs, backgroundColor: t.card2, padding: 12, textAlignVertical: 'top' }} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={{ fontWeight: '800', color: words >= EXIT_WORDS ? t.grn : t.mute }}>{words + ' / ' + EXIT_WORDS + ' kelime'}</Text>
          {words >= EXIT_WORDS ? <Ionicons name="checkmark-circle" size={20} color={t.grn} /> : null}
        </Row>
      </Card>
      <Card>
        <SectionHead icon="mic" color={t.dark ? G.colorDark : G.color} title="2. Konuşma (2 dakika)" sub={task[1]} />
        {talkPrev && !take ? (
          <Row><Mute style={{ flex: 1 }}>{'Kaydın var: ' + fmtD(talkPrev.d) + ' · ' + sec2(talkPrev.sec)}</Mute><PlayBtn uri={talkPrev.uri} /></Row>
        ) : null}
        {!take ? <Recorder G={G} limit={EXIT_SECONDS} onDone={setTake} /> : <Row><Ionicons name="checkmark-circle" size={20} color={t.grn} /><T w="700">{'Yeni kayıt hazır · ' + sec2(take.sec)}</T></Row>}
        <H3>Kendini değerlendir</H3>
        <SelfCheck value={chk} onChange={setChk} />
      </Card>
      <Row>
        <Btn kind="pri" icon={done ? 'ribbon' : 'save-outline'} title={done ? 'Görevi tamamla' : 'Taslağı kaydet'} onPress={save} />
      </Row>
    </View>
  );
}
