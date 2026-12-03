// Gruplar: grup çalışması / yarış, öğretmen–öğrenci ve ekip–lider görev atama, birlikte pomodoro
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  doc, collection, onSnapshot, getDoc, setDoc, updateDoc, addDoc, deleteDoc, arrayUnion, arrayRemove, deleteField,
} from 'firebase/firestore';
import { db } from './firebase';
import { useStore } from './store';
import { useUI } from './ui';
import { myStats, groupCode, rid, today, fmtD, ymd, nextTalkAt, TALK_WINDOW } from './logic';

const ymdOf = (ms) => ymd(new Date(ms));
// Firebase hatasını anlaşılır yaz (kod da görünsün)
const fbErr = (e, what) => {
  const c = String((e && e.code) || (e && e.message) || 'bilinmiyor');
  if (c.includes('permission-denied')) return what + ': Firebase izin vermedi. Firebase → Firestore → Kurallar sekmesine firestore.rules dosyasını yapıştırıp Yayınla (README).';
  if (c.includes('unavailable') || c.includes('network')) return what + ': internet bağlantısı yok ya da zayıf.';
  return what + ' (' + c + ').';
};
import { getPushToken, sendPush, notifyNow, ring, scheduleOne, cancelOne } from './notifications';
import { TALK_QS } from './lang/talk';

const Ctx = createContext(null);
export const useGroups = () => useContext(Ctx);

export const GROUP_TYPES = { yaris: 'Grup çalışması', ogretmen: 'Öğretmen – öğrenci', ekip: 'Ekip – lider' };
// Görev atayan rol: öğretmen ya da ekip lideri
export const ASSIGN_TYPES = ['ogretmen', 'ekip'];
export const LEAD_ROLE = { ogretmen: 'teacher', ekip: 'leader' };
export const MEMBER_ROLE = { ogretmen: 'student', ekip: 'member', yaris: 'member' };
export const ROLE_NAMES = { teacher: 'Öğretmen', student: 'Öğrenci', leader: 'Ekip lideri', member: 'Üye' };
// Çalışma ve Görevler sayfasındaki düğmelerden Gruplar sayfasına geçerken ne açılacağı
export const groupIntent = { current: null };
// Görevin kime verildiği: 'all' = veren hariç herkes, dizi ya da tek kişi
export function targetsOf(a, g) {
  const mem = (g && g.members) || [];
  if (a.to === 'all') return mem.filter((id) => id !== a.by && !(g.type === 'ogretmen' && id === g.owner));
  return (Array.isArray(a.to) ? a.to : [a.to]).filter((id) => mem.includes(id));
}
// Ekipte herkes görev verebilir; öğretmen–öğrencide yalnızca öğretmen
export const canAssign = (g, uid) => !!g && (g.type === 'ekip' || (g.type === 'ogretmen' && g.owner === uid));

// ---- haftalık konuşma oturumu ----
// g.talk = { day (0 = Pazartesi), time 'SS:DD', lang 'eng'|'deu', topic, link, turn (dakika) }
// g.tturn = { order: [uid], i, end, dur, q, lang, d, by, run, fin }
export { nextTalkAt, TALK_WINDOW };
const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

export function GroupsProvider({ children }) {
  const { st, update, user, configured } = useStore();
  const { toast } = useUI();
  const uid = user && user.uid;
  const codes = st.prefs.groups || [];
  const codesKey = codes.join(',');
  const name = (st.prefs.name || '').trim() || (user && user.email ? user.email.split('@')[0] : 'Ben');
  const [data, setData] = useState({});
  const [joined, setJoined] = useState({});
  const [token, setToken] = useState(null);
  const ref = useRef({ data, joined, uid, name, st });
  ref.current = { data, joined, uid, name, st };

  useEffect(() => { getPushToken().then(setToken); }, []);

  // ---- Firestore'dan dinle ----
  useEffect(() => {
    if (!configured || !uid || !codes.length) return undefined;
    const unsubs = [];
    for (const code of codes) {
      const set = (k, v) => setData((p) => ({ ...p, [code]: { ...(p[code] || {}), [k]: v } }));
      unsubs.push(onSnapshot(doc(db, 'groups', code), (s) => {
        if (!s.exists()) { set('missing', true); return; }
        const g = s.data();
        set('g', g);
        set('missing', !(g.members || []).includes(uid));
      }, () => set('missing', true)));
      unsubs.push(onSnapshot(collection(db, 'groups', code, 'members'),
        (q) => set('members', Object.fromEntries(q.docs.map((d) => [d.id, d.data()]))), () => {}));
      unsubs.push(onSnapshot(collection(db, 'groups', code, 'assign'),
        (q) => set('assign', q.docs.map((d) => ({ id: d.id, ...d.data() }))), () => {}));
    }
    return () => unsubs.forEach((u) => u());
  }, [configured, uid, codesKey]);

  // ---- kendi istatistiklerimi gruplara yayınla ----
  const stats = myStats(st);
  const statsKey = JSON.stringify([stats, name, token]);
  const published = useRef({});
  useEffect(() => {
    if (!configured || !uid || !codes.length) return undefined;
    const id = setTimeout(async () => {
      for (const code of codes) {
        if (published.current[code] === statsKey) continue;
        try {
          await setDoc(doc(db, 'groups', code, 'members', uid), { ...stats, name, token: token || null, t: Date.now() }, { merge: true });
          published.current[code] = statsKey;
        } catch (e) { /* üyelik henüz onaylanmadı olabilir */ }
      }
    }, 2500);
    return () => clearTimeout(id);
  }, [statsKey, codesKey, configured, uid]);

  // ---- öğretmenin atadığı görevleri kendi görevlerime yansıt ----
  const mine = [];
  for (const code of codes) {
    const D = data[code];
    if (!D || !D.g || D.missing || !ASSIGN_TYPES.includes(D.g.type) || !D.assign) continue;
    for (const a of D.assign) if (targetsOf(a, D.g).includes(uid)) mine.push({ code, gname: D.g.name, gtype: D.g.type, a });
  }
  const loadedCodes = codes.filter((c) => data[c] && data[c].assign && data[c].g);
  const mirrorKey = JSON.stringify([mine.map((m) => [m.code, m.a.id, m.a.title, m.a.p, m.a.end, m.a.rTime, m.a.note, !!(m.a.done && m.a.done[uid])]), loadedCodes, codesKey]);
  useEffect(() => {
    if (!uid) return;
    update('tasks', (d) => {
      const wantKeys = new Set(mine.map((m) => m.code + '/' + m.a.id));
      // grubu bıraktıysam ya da görev silindiyse kaldır
      d.items = d.items.filter((x) => {
        if (x.ext !== 'grp') return true;
        const code = String(x.extKey).split('/')[0];
        if (!codes.includes(code)) return false;
        if (!loadedCodes.includes(code)) return true;
        return wantKeys.has(x.extKey);
      });
      d.cats = d.cats.filter((c) => !c.id.startsWith('g-') || codes.includes(c.id.slice(2)));
      for (const m of mine) {
        const key = m.code + '/' + m.a.id, catId = 'g-' + m.code;
        const cat = d.cats.find((c) => c.id === catId);
        if (!cat) d.cats.push({ id: catId, name: m.gname });
        else if (cat.name !== m.gname) cat.name = m.gname;
        const v = {
          // Son günü olmayan görev de takvime düşsün: atandığı gün
          title: m.a.title, p: m.a.p || 2, end: m.a.end || (m.a.created ? ymdOf(m.a.created) : today()), rDate: '', rTime: m.a.rTime || '',
          note: (m.gtype === 'ekip' ? 'Veren: ' : 'Öğretmen: ') + (m.a.byName || '') + (m.a.note ? ' · ' + m.a.note : ''),
          byName: m.a.byName || '', gname: m.gname,
          gtype: m.gtype,
        };
        const x = d.items.find((y) => y.ext === 'grp' && y.extKey === key);
        if (x) Object.assign(x, v);
        else d.items.push({ id: rid(), ext: 'grp', extKey: key, cat: catId, done: !!(m.a.done && m.a.done[uid]), doneOn: [], start: today(), ...v });
      }
    });
    // Anlık bildirim kurulu değilse yeni görevi burada haber ver
    (async () => {
      try {
        const seen = new Set(JSON.parse((await AsyncStorage.getItem('pl-seen-assign')) || '[]'));
        let changed = false;
        for (const m of mine) {
          const key = m.code + '/' + m.a.id;
          if (seen.has(key)) continue;
          seen.add(key);
          changed = true;
          if (!token && m.a.created && Date.now() - m.a.created < 3 * 864e5) notifyNow('Yeni görev: ' + m.a.title, m.gname + (m.a.end ? ' · son gün ' + fmtD(m.a.end) : '') + ' · takvimine eklendi');
        }
        if (changed) await AsyncStorage.setItem('pl-seen-assign', JSON.stringify([...seen].slice(-500)));
      } catch (e) { /* yok say */ }
    })();
  }, [mirrorKey, uid]);

  // ---- grup işlemleri ----
  const addCode = (code) => update('prefs', (d) => { if (!d.groups.includes(code)) d.groups.push(code); });
  const dropCode = (code) => update('prefs', (d) => { d.groups = d.groups.filter((c) => c !== code); });

  const create = useCallback(async ({ name: gname, type, modules, pomo }) => {
    if (!configured || !uid) return 'Grup için eşitleme ve giriş gerekli.';
    try {
      let code = groupCode();
      for (let i = 0; i < 5; i++) { const s = await getDoc(doc(db, 'groups', code)); if (!s.exists()) break; code = groupCode(); }
      await setDoc(doc(db, 'groups', code), {
        name: gname, type, modules, pomo: !!pomo, owner: uid, members: [uid],
        names: { [uid]: ref.current.name }, roles: { [uid]: LEAD_ROLE[type] || 'member' },
        created: Date.now(), timer: null, work: 25, brk: 5,
      });
      addCode(code);
      return { code };
    } catch (e) {
      return fbErr(e, 'Grup kurulamadı');
    }
  }, [configured, uid]);

  const join = useCallback(async (raw) => {
    if (!configured || !uid) return 'Gruba katılmak için eşitleme ve giriş gerekli.';
    const code = String(raw || '').trim().toUpperCase();
    if (code.length < 5) return 'Grup kodunu yaz.';
    try {
      const s = await getDoc(doc(db, 'groups', code));
      if (!s.exists()) return 'Bu kodla bir grup bulunamadı.';
      const g = s.data();
      if (!(g.members || []).includes(uid)) {
        await updateDoc(doc(db, 'groups', code), {
          members: arrayUnion(uid),
          ['names.' + uid]: ref.current.name,
          ['roles.' + uid]: MEMBER_ROLE[g.type] || 'member',
        });
      }
      addCode(code);
      return { code, name: g.name };
    } catch (e) {
      return fbErr(e, 'Gruba katılınamadı');
    }
  }, [configured, uid]);

  const leave = useCallback(async (code) => {
    try {
      await deleteDoc(doc(db, 'groups', code, 'members', uid)).catch(() => {});
      await updateDoc(doc(db, 'groups', code), { members: arrayRemove(uid), ['names.' + uid]: deleteField(), ['roles.' + uid]: deleteField() });
    } catch (e) { /* grup silinmiş olabilir */ }
    cancelOne('gpomo' + code);
    cancelOne('gtalk' + code);
    dropCode(code);
  }, [uid]);

  const remove = useCallback(async (code) => {
    try { await deleteDoc(doc(db, 'groups', code)); } catch (e) { /* yok say */ }
    cancelOne('gpomo' + code);
    cancelOne('gtalk' + code);
    dropCode(code);
  }, []);

  const kick = useCallback(async (code, who) => {
    try {
      await deleteDoc(doc(db, 'groups', code, 'members', who)).catch(() => {});
      await updateDoc(doc(db, 'groups', code), { members: arrayRemove(who), ['names.' + who]: deleteField(), ['roles.' + who]: deleteField() });
    } catch (e) { toast('Çıkarılamadı'); }
  }, [toast]);

  const tokensOf = (code, filter) => {
    const D = ref.current.data[code] || {};
    return Object.entries(D.members || {}).filter(([id, m]) => id !== ref.current.uid && filter(id, m)).map(([, m]) => m.token).filter(Boolean);
  };

  const assign = useCallback(async (code, v) => {
    const D = ref.current.data[code] || {};
    if (!canAssign(D.g, uid)) return 'Bu grupta görevi yalnızca öğretmen verebilir.';
    try {
      await addDoc(collection(db, 'groups', code, 'assign'), { ...v, by: uid, byName: ref.current.name, created: Date.now(), done: {} });
      const tg = targetsOf({ ...v, by: uid }, D.g);
      const toks = tokensOf(code, (id) => tg.includes(id));
      const ok = await sendPush(toks, 'Yeni görev: ' + v.title + ' (' + ref.current.name + ')', ((D.g && D.g.name) || 'Grup') + (v.end ? ' · son gün ' + fmtD(v.end) : '') + ' · takvimine eklendi', { kind: 'assign', code });
      return { pushed: ok && toks.length };
    } catch (e) {
      return fbErr(e, 'Görev atanamadı');
    }
  }, [uid]);

  const delAssign = useCallback(async (code, id) => {
    try { await deleteDoc(doc(db, 'groups', code, 'assign', id)); } catch (e) { toast('Silinemedi'); }
  }, [toast]);

  const markAssign = useCallback(async (extKey, done) => {
    const [code, id] = String(extKey).split('/');
    try { await updateDoc(doc(db, 'groups', code, 'assign', id), { ['done.' + uid]: !!done }); } catch (e) { /* yok say */ }
  }, [uid]);
  // Grup panosundan ya da ana sayfadan işaretleyince kendi görev listemdeki kopyası da güncellensin
  const setMine = useCallback((code, id, done) => {
    markAssign(code + '/' + id, done);
    update('tasks', (d) => { const x = d.items.find((y) => y.ext === 'grp' && y.extKey === code + '/' + id); if (x) { x.done = !!done; x.doneAt = done ? today() : null; } });
  }, [markAssign, update]);

  // ---- birlikte pomodoro ----
  const setTimer = (code, timer, extra) => updateDoc(doc(db, 'groups', code), { timer, ...(extra || {}) }).catch(() => toast('Sayaç güncellenemedi'));
  const pomo = {
    toggle: (code) => {
      const D = ref.current.data[code]; if (!D || !D.g) return;
      const g = D.g, T = g.timer, now = Date.now(), w = (g.work || 25) * 60000;
      setJoined((p) => ({ ...p, [code]: true }));
      if (!T) {
        setTimer(code, { phase: 'w', run: true, end: now + w, dur: w, cyc: 0, by: uid });
        sendPush(tokensOf(code, () => true), g.name + ': birlikte çalışma başladı', ref.current.name + ' sayacı başlattı. Katılmak için gruba gir.', { kind: 'gpomo', code });
      } else if (T.run) setTimer(code, { ...T, run: false, left: Math.max(0, T.end - now), by: uid });
      else setTimer(code, { ...T, run: true, end: now + (T.left || 0), by: uid });
    },
    reset: (code) => setTimer(code, null),
    skip: (code) => {
      const D = ref.current.data[code]; if (!D || !D.g || !D.g.timer) return;
      advance(code, D.g, false);
    },
    setDur: (code, work, brk) => updateDoc(doc(db, 'groups', code), { work, brk }).catch(() => {}),
  };
  const setJoin = (code, v) => setJoined((p) => ({ ...p, [code]: v }));
  const setModules = (code, modules) => updateDoc(doc(db, 'groups', code), { modules }).catch(() => toast('Kaydedilemedi'));

  // ---- haftalık konuşma oturumu: sırayla herkes 2 dakika konuşur ----
  const setTurn = (code, tturn) => updateDoc(doc(db, 'groups', code), { tturn }).catch(() => toast('Oturum güncellenemedi'));
  const talk = {
    setPlan: (code, plan) => updateDoc(doc(db, 'groups', code), { talk: plan }).catch(() => toast('Kaydedilemedi')),
    start: (code) => {
      const D = ref.current.data[code]; if (!D || !D.g) return;
      const g = D.g, P = g.talk || {}, dur = Math.max(1, +P.turn || 2) * 60000;
      const order = shuffle((g.members || []).filter((id) => (g.names || {})[id]));
      if (!order.length) return;
      setTurn(code, { order, i: 0, end: Date.now() + dur, dur, q: Math.floor(Math.random() * TALK_QS.length), lang: P.lang || 'eng', d: today(), by: uid, run: true, fin: 0 });
      sendPush(tokensOf(code, () => true), g.name + ': konuşma oturumu başladı', 'İlk sıra: ' + ((g.names || {})[order[0]] || '') + ' · ' + Math.round(dur / 60000) + ' dakika', { kind: 'gtalk', code });
    },
    next: (code) => { const D = ref.current.data[code]; if (D && D.g && D.g.tturn) nextTurn(code, D.g.tturn); },
    stop: (code) => setTurn(code, null),
  };
  function nextTurn(code, T) {
    const i = T.i + 1;
    if (i >= T.order.length) setTurn(code, { ...T, i, run: false, end: 0, fin: Date.now(), by: uid });
    else setTurn(code, { ...T, i, end: Date.now() + T.dur, by: uid, run: true });
  }

  // Sıra bana gelince zil; süre dolunca sıradakine geç; oturum bitince dil kaydıma yaz
  const turnRung = useRef({}), turnMoved = useRef({});
  useEffect(() => {
    const iv = setInterval(() => {
      const { data: DD, uid: me } = ref.current;
      for (const code of Object.keys(DD)) {
        const g = DD[code] && DD[code].g, T = g && g.tturn;
        if (!T || !Array.isArray(T.order)) continue;
        if (T.run && T.order[T.i] === me && turnRung.current[code] !== T.end) {
          turnRung.current[code] = T.end;
          ring();
          toast(g.name + ': sıra sende, ' + Math.round(T.dur / 60000) + ' dakika konuş!');
        }
        if (T.run && T.end && Date.now() >= T.end && turnMoved.current[code] !== T.end
          && (T.order[T.i] === me || T.by === me || Date.now() - T.end > 5000)) {
          turnMoved.current[code] = T.end;
          nextTurn(code, T);
        }
        if (T.fin && T.order.includes(me)) {
          const key = T.lang === 'deu' ? 'deu' : 'eng';
          const E = ref.current.st[key] || {};
          if (!(E.tsess || []).some((x) => x.f === T.fin && x.code === code)) {
            update(key, (d) => {
              d.tsess = d.tsess || [];
              if (!d.tsess.some((x) => x.f === T.fin && x.code === code)) d.tsess.push({ d: T.d || today(), f: T.fin, code, name: g.name, q: T.q, n: T.order.length });
            });
          }
        }
      }
    }, 1000);
    return () => clearInterval(iv);
  }, []);

  // Haftalık oturum hatırlatması: 10 dakika önce
  const talkKey = JSON.stringify(codes.map((c) => [c, data[c] && data[c].g && data[c].g.talk]));
  useEffect(() => {
    for (const code of codes) {
      const g = data[code] && data[code].g, P = g && g.talk;
      const at = P ? nextTalkAt(P) : null;
      if (at) scheduleOne('gtalk' + code, at - 10 * 60000, g.name + ': konuşma oturumu 10 dakika sonra', (P.lang === 'deu' ? 'Almanca' : 'İngilizce') + (P.topic ? ' · ' + P.topic : '') + ' · saat ' + P.time);
      else cancelOne('gtalk' + code);
    }
  }, [talkKey]);

  function advance(code, g, counted) {
    const T = g.timer, next = T.phase === 'w' ? 'b' : 'w';
    const dur = (next === 'w' ? g.work || 25 : g.brk || 5) * 60000;
    setTimer(code, { phase: next, run: true, end: Date.now() + dur, dur, cyc: (T.cyc || 0) + (T.phase === 'w' && counted ? 1 : 0), by: uid });
  }

  // Süre dolunca: zil + çalışma süresini kaydet; sayacı başlatan telefon sonraki tura geçirir
  const rung = useRef({}), moved = useRef({});
  useEffect(() => {
    const iv = setInterval(() => {
      const { data: DD, joined: J, uid: me } = ref.current;
      for (const code of Object.keys(DD)) {
        const g = DD[code] && DD[code].g, T = g && g.timer;
        if (!T || !T.run || !T.end || Date.now() < T.end) continue;
        if (J[code] && rung.current[code] !== T.end) {
          rung.current[code] = T.end;
          ring();
          toast(g.name + ': ' + (T.phase === 'w' ? 'çalışma bitti, mola!' : 'mola bitti, çalışmaya dön!'));
          if (T.phase === 'w') {
            const mins = Math.round((T.dur || 25 * 60000) / 60000);
            update('study', (S) => {
              const d = today(), L = S.log[d] || (S.log[d] = { m: 0, n: 0, by: {} });
              L.m += mins; L.n += 1; L.by = L.by || {};
              const k = 'Grup: ' + g.name; L.by[k] = (L.by[k] || 0) + mins;
            });
          }
        }
        if (moved.current[code] !== T.end && (T.by === me || Date.now() - T.end > 5000)) {
          moved.current[code] = T.end;
          advance(code, g, true);
        }
      }
    }, 1000);
    return () => clearInterval(iv);
  }, []);

  // Katıldığım grup sayacı için arka planda da zil çalsın
  const timersKey = JSON.stringify(codes.map((c) => [c, !!joined[c], data[c] && data[c].g && data[c].g.timer]));
  useEffect(() => {
    for (const code of codes) {
      const g = data[code] && data[code].g, T = g && g.timer;
      if (joined[code] && T && T.run) scheduleOne('gpomo' + code, T.end, g.name + (T.phase === 'w' ? ': çalışma bitti' : ': mola bitti'), T.phase === 'w' ? 'Mola zamanı!' : 'Çalışmaya dön!');
      else cancelOne('gpomo' + code);
    }
  }, [timersKey]);

  const list = useMemo(() => codes.map((code) => ({ code, ...(data[code] || {}) })), [codesKey, data]);
  // Tüm gruplardaki görevler: bana verilenler ve benim verdiklerim
  const groupTasks = useMemo(() => {
    const out = [];
    for (const code of codes) {
      const D = data[code];
      if (!D || !D.g || D.missing || !ASSIGN_TYPES.includes(D.g.type)) continue;
      for (const a of D.assign || []) {
        const tg = targetsOf(a, D.g);
        out.push({ code, g: D.g, a, targets: tg, toMe: tg.includes(uid), byMe: a.by === uid, doneMe: !!(a.done && a.done[uid]), doneN: tg.filter((id) => a.done && a.done[id]).length });
      }
    }
    return out.sort((x, y) => (x.a.end || '9999').localeCompare(y.a.end || '9999') || (x.a.p || 2) - (y.a.p || 2));
  }, [codesKey, data, uid]);
  const value = { list, groupTasks, uid, name, token, create, join, leave, remove, kick, assign, delAssign, markAssign, setMine, pomo, joined, setJoin, talk, setModules };
  return React.createElement(Ctx.Provider, { value }, children);
}
