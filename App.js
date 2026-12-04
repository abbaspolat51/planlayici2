import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, BackHandler, ActivityIndicator, Platform, Pressable, Animated, TextInput, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StoreProvider, useStore } from './src/store';
import { useTheme } from './src/theme';
import { UIProvider, useUI, T, Sheet } from './src/ui';
import { alpha, modColor, shadow } from './src/theme';
import { FormsProvider, GoCtx, ScrollCtx, usePomo, useForms } from './src/components';
import { GroupsProvider } from './src/groups';
import { setupNotifications, syncNotifications, ring, pomoLive } from './src/notifications';
import { useCalendarSync } from './src/calendar';
import { notifPlan, tmState, mmss } from './src/logic';
import Home from './src/screens/Home';
import Tasks from './src/screens/Tasks';
import Routines from './src/screens/Routines';
import Calendar from './src/screens/Calendar';
import Food from './src/screens/Food';
import Study from './src/screens/Study';
import Library from './src/screens/Library';
import Money from './src/screens/Money';
import Books from './src/screens/Books';
import Groups from './src/screens/Groups';
import Goals from './src/screens/Goals';
import { English, German } from './src/screens/Language';
import Profile from './src/screens/Profile';
import Login from './src/screens/Login';

const ROUTES = {
  '': ['Bugün', Home, 'home-outline'],
  gorevler: ['Görevler', Tasks, 'checkbox-outline'],
  hedef: ['Hedefler', Goals, 'battery-half-outline'],
  ingilizce: ['İngilizce', English, 'language-outline'],
  almanca: ['Almanca', German, 'language-outline'],
  calisma: ['Çalışma', Study, 'timer-outline'],
  rutin: ['Rutinler', Routines, 'link-outline'],
  takvim: ['Takvim', Calendar, 'calendar-outline'],
  grup: ['Gruplar', Groups, 'people-outline'],
  yemek: ['Yemek takibi', Food, 'nutrition-outline'],
  para: ['Para takibi', Money, 'wallet-outline'],
  kitap: ['Kitaplarım', Books, 'book-outline'],
  ambar: ['Ders ambarı', Library, 'folder-open-outline'],
  profil: ['Ayarlar ve profil', Profile, 'settings-outline'],
};
// Menüde aramayı kolaylaştıran ek sözcükler
const KEYWORDS = {
  '': 'ana sayfa bugün özet',
  gorevler: 'yapılacak iş todo liste',
  hedef: 'amaç pil ilerleme',
  ingilizce: 'english dil kelime ders',
  almanca: 'deutsch german dil kelime ders',
  calisma: 'pomodoro sayaç zamanlayıcı ders çalış odak',
  rutin: 'alışkanlık zincir seri',
  takvim: 'ay gün tarih plan',
  grup: 'arkadaş ekip öğretmen öğrenci',
  yemek: 'kalori öğün beslenme diyet',
  para: 'bütçe harcama gelir gider cüzdan',
  kitap: 'okuma okuyorum',
  ambar: 'pdf dosya ders not',
  profil: 'ayar tema bildirim hesap çıkış',
};
// Telefonda alt çubukta duran bölümler (gizlenmişse sıradaki gelir)
const TAB_ORDER = ['', 'gorevler', 'hedef', 'calisma', 'rutin', 'takvim', 'grup'];
// Menü ve yan menüde bölümler anlamlı gruplar halinde dursun (14 bölüm tek listede taranmıyor)
const GROUPS = [
  ['Günüm', ['', 'gorevler', 'rutin', 'takvim', 'calisma']],
  ['Öğrenme ve hedefler', ['hedef', 'ingilizce', 'almanca', 'kitap', 'ambar']],
  ['Takip', ['yemek', 'para']],
  ['Birlikte', ['grup']],
  ['Hesap', ['profil']],
];
const groupKeys = (navKeys) => GROUPS.map(([g, ks]) => [g, ks.filter((k) => navKeys.includes(k))]).filter(([, ks]) => ks.length);
const IS_WEB = Platform.OS === 'web';
const MAC = IS_WEB && typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || '');
const STATUS = { local: 'Bu cihazda', wait: 'Bağlanıyor', on: 'Eşitlendi', slow: 'Bağlantı yavaş', err: 'Eşitleme hatası' };
const low = (s) => String(s || '').toLocaleLowerCase('tr');

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <UIProvider>
          <Root />
        </UIProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}

function Root() {
  const t = useTheme();
  const { ready, user, configured, st } = useStore();

  useEffect(() => { setupNotifications(); }, []);
  useEffect(() => {
    if (!ready) return undefined;
    const id = setTimeout(() => syncNotifications(st), 800);
    return () => clearTimeout(id);
  }, [st, ready]);

  if (!ready || (configured && user === undefined)) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
        <StatusBar style={t.dark ? 'light' : 'dark'} />
        <ActivityIndicator size="large" color={t.accT} />
      </View>
    );
  }
  if (configured && !user) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
        <StatusBar style={t.dark ? 'light' : 'dark'} />
        <Login />
      </SafeAreaView>
    );
  }
  return (
    <GroupsProvider>
      <Shell />
    </GroupsProvider>
  );
}

// Pomodoro'nun anlık görünümü; yalnızca sayaç etkinken saniyede bir yeniden çizer
function usePomoView() {
  const { st } = useStore();
  const s = tmState(st.study);
  const active = !s.idle;
  const [, tick] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    const i = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(i);
  }, [active]);
  if (!active) return null;
  const pct = s.dur ? Math.min(100, Math.max(0, (1 - s.rem / s.dur) * 100)) : 0;
  return { ...s, pct, txt: mmss(s.rem) };
}

function Shell() {
  const t = useTheme();
  const { st, user, status, setThemeMode } = useStore();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  // Tablet ve dar bilgisayar penceresi: alt çubuk yerine soldaki dikey çubuk
  const mid = !wide && width >= 600;
  const [route, setRoute] = useState('');
  const [menu, setMenu] = useState(false);
  const [quick, setQuick] = useState(false);
  const scroll = useRef(null);
  const fade = useRef(new Animated.Value(1)).current;
  useCalendarSync();
  const scrollTop = useCallback(() => { if (scroll.current) scroll.current.scrollTo({ y: 0, animated: false }); }, []);
  const go = useCallback((r) => {
    setMenu(false);
    setQuick(false);
    setRoute(ROUTES[r] ? r : '');
    if (scroll.current) scroll.current.scrollTo({ y: 0, animated: false });
  }, []);
  useEffect(() => {
    if (!t.soft) { fade.setValue(1); return; }
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [route]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (menu) { setMenu(false); return true; }
      if (quick) { setQuick(false); return true; }
      if (route) { go(''); return true; }
      return false;
    });
    return () => sub.remove();
  }, [route, go, menu, quick]);
  // Bilgisayarda: Ctrl/⌘ + K bölüm arar, Ctrl/⌘ + Shift + E (Ekle) hızlı ekleme açar
  useEffect(() => {
    if (!IS_WEB || typeof document === 'undefined') return undefined;
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = String(e.key || '').toLowerCase();
      if (k === 'k' && !e.shiftKey) { e.preventDefault(); setQuick(false); setMenu(true); }
      else if (k === 'e' && e.shiftKey) { e.preventDefault(); setMenu(false); setQuick(true); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  // Tarayıcının kendi çizdiği parçalar (odak halkası, seçim, kaydırma çubuğu) temaya uysun
  useEffect(() => {
    if (!IS_WEB || typeof document === 'undefined') return;
    let el = document.getElementById('planlayici-ui');
    if (!el) { el = document.createElement('style'); el.id = 'planlayici-ui'; document.head.appendChild(el); }
    el.textContent = [
      `:focus{outline:none}`,
      `:focus-visible{outline:2px solid ${t.accT};outline-offset:2px}`,
      `::selection{background:${alpha(t.acc, 0.3)};color:${t.ink}}`,
      `input,textarea{caret-color:${t.accT}}`,
      `*{scrollbar-width:thin;scrollbar-color:${t.off} transparent}`,
      `::-webkit-scrollbar{width:10px;height:10px}::-webkit-scrollbar-track{background:transparent}`,
      `::-webkit-scrollbar-thumb{background:${t.off};border-radius:10px;border:2px solid ${t.bg}}`,
    ].join('\n');
  }, [t.accT, t.acc, t.ink, t.off, t.bg]);
  const [title, Screen] = ROUTES[route] || ROUTES[''];
  const dotColor = status === 'on' ? t.grn : status === 'err' ? t.red : status === 'slow' ? t.yel : t.mute;
  const hidden = st.prefs.hidden || [];
  const navKeys = Object.keys(ROUTES).filter((k) => !hidden.includes(k));
  // Pomodoro çalışıyorsa Çalışma her zaman alt çubukta görünsün (simgenin altında kalan süre)
  const pomoOn = !tmState(st.study).idle && !hidden.includes('calisma');
  let tabs = TAB_ORDER.filter((k) => !hidden.includes(k)).slice(0, 4);
  if (pomoOn && !tabs.includes('calisma')) tabs = [...tabs.slice(0, 3), 'calisma'];
  const display = (st.prefs.name || '').trim() || (user && user.email ? user.email.split('@')[0] : 'Profil');
  const icon = (k, on) => (on ? ROUTES[k][2].replace('-outline', '') : ROUTES[k][2]);
  const roundBtn = (name, color, label, onPress, filled) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
        backgroundColor: filled ? t.acc : pressed ? t.card2 : t.card, opacity: pressed && filled ? 0.85 : 1, ...(shadow(t) || {}) })}>
      <Ionicons name={name} size={filled ? 24 : 19} color={color} />
    </Pressable>
  );
  const modeBtn = roundBtn(t.dark ? 'sunny' : 'moon', t.dark ? t.gold : t.accT, t.dark ? 'Açık moda geç' : 'Koyu moda geç', () => setThemeMode(t.dark ? 'light' : 'dark'));
  const addBtn = roundBtn('add', t.accI, IS_WEB ? 'Hızlı ekle (' + (MAC ? '⌘' : 'Ctrl') + ' + Shift + E)' : 'Hızlı ekle', () => setQuick(true), true);
  // Menüden açılan (alt çubukta olmayan) sayfalarda telefonda geri düğmesi
  const showBack = !wide && route && !tabs.includes(route);
  return (
    <GoCtx.Provider value={go}>
      <ScrollCtx.Provider value={scrollTop}>
      <FormsProvider>
        <Watchers />
        <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: t.bg }}>
          <StatusBar style={t.dark ? 'light' : 'dark'} />
          <View style={{ flex: 1, flexDirection: 'row' }}>
            {wide ? (
              <ScrollView style={{ width: 240, flexGrow: 0, backgroundColor: t.card, borderRightWidth: 1, borderColor: t.line }} contentContainerStyle={{ paddingVertical: 18, paddingHorizontal: 12, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, paddingBottom: 16 }}>
                  <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: t.hero, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="navigate" size={18} color={t.gold} style={{ transform: [{ rotate: '45deg' }] }} />
                  </View>
                  <Text style={{ fontSize: 19, fontWeight: '800', color: t.ink }}>Planlayıcı</Text>
                </View>
                <Pressable onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel="Bölüm ara"
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 10, marginBottom: 6, borderRadius: t.rs, borderWidth: 1, borderColor: t.line, backgroundColor: pressed ? t.card2 : t.bg })}>
                  <Ionicons name="search" size={16} color={t.mute} />
                  <Text style={{ flex: 1, fontSize: 14, color: t.mute }}>Bölüm ara</Text>
                  {IS_WEB ? <Text style={{ fontSize: 12, fontWeight: '700', color: t.mute }}>{(MAC ? '⌘' : 'Ctrl') + ' K'}</Text> : null}
                </Pressable>
                {groupKeys(navKeys).map(([g, ks]) => (
                  <View key={g} style={{ gap: 2, paddingTop: 10 }}>
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: t.mute, paddingHorizontal: 10, paddingBottom: 4 }}>{g}</Text>
                    {ks.map((k) => <SideItem key={k} k={k} on={k === route} label={ROUTES[k][0]} ic={icon(k, k === route)} onPress={() => go(k)} />)}
                  </View>
                ))}
              </ScrollView>
            ) : mid ? (
              <View style={{ width: 88, paddingVertical: 10, gap: 4, alignItems: 'stretch', backgroundColor: t.card, borderRightWidth: 1, borderColor: t.line }}>
                {tabs.map((k) => (k === 'calisma'
                  ? <StudyTab key={k} rail on={k === route} ic={icon(k, k === route)} onPress={() => go(k)} />
                  : <TabItem key={k} rail label={ROUTES[k][0]} ic={icon(k, k === route)} on={k === route} onPress={() => go(k)} />))}
                <TabItem rail label="Menü" ic={tabs.includes(route) ? 'grid-outline' : 'grid'} on={!tabs.includes(route)} onPress={() => setMenu(true)} />
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 6 }}>
                {route ? (
                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    {showBack ? (
                      <Pressable onPress={() => go('')} accessibilityRole="button" accessibilityLabel="Geri, Bugün ekranına dön" hitSlop={6}
                        style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? t.card2 : 'transparent', marginLeft: -10, marginRight: -4 })}>
                        <Ionicons name="chevron-back" size={24} color={t.ink} />
                      </Pressable>
                    ) : null}
                    <View style={{ width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(modColor(t, route), t.dark ? 0.22 : 0.14) }}>
                      <Ionicons name={icon(route, true)} size={18} color={modColor(t, route)} />
                    </View>
                    <T s={20} w="800" numberOfLines={1} style={{ flex: 1 }}>{title}</T>
                  </View>
                ) : (
                  <Pressable onPress={() => go('profil')} accessibilityRole="button" accessibilityLabel="Ayarlar ve profil"
                    style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, opacity: pressed ? 0.7 : 1 })}>
                    <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: t.hero, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: t.gold }}>
                      <Text style={{ color: t.heroI, fontWeight: '800', fontSize: 17 }}>{display.slice(0, 1).toUpperCase()}</Text>
                    </View>
                    <View style={{ flexShrink: 1 }}>
                      <T s={16} w="800" numberOfLines={1}>{display}</T>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: dotColor }} />
                        <Text style={{ fontSize: 12, color: t.mute }}>{STATUS[status]}</Text>
                      </View>
                    </View>
                  </Pressable>
                )}
                {route ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dotColor, marginHorizontal: 4 }} accessibilityLabel={STATUS[status]} /> : null}
                {modeBtn}
                {addBtn}
              </View>
              <ScrollView ref={scroll} style={{ flex: 1 }} keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ padding: 16, paddingTop: 6, paddingBottom: wide || mid ? 60 : 110, width: '100%', maxWidth: 1040, alignSelf: 'center' }}>
                <Animated.View style={{ opacity: fade }}>
                  <Screen />
                </Animated.View>
              </ScrollView>
              {!wide && !mid ? (
                <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: 10 }}>
                  <View style={{ flexDirection: 'row', backgroundColor: t.card, borderRadius: 24, paddingHorizontal: 4, borderWidth: t.dark ? 1 : 0, borderColor: t.line,
                    ...Platform.select({ web: { boxShadow: t.dark ? '0 10px 30px rgba(0,0,0,0.5)' : '0 10px 30px rgba(15,50,60,0.16)' }, default: { elevation: 10, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } } }) }}>
                    {tabs.map((k) => (k === 'calisma'
                      ? <StudyTab key={k} on={k === route} ic={icon(k, k === route)} onPress={() => go(k)} />
                      : <TabItem key={k} label={ROUTES[k][0]} ic={icon(k, k === route)} on={k === route} onPress={() => go(k)} />))}
                    <TabItem label="Menü" ic={tabs.includes(route) ? 'grid-outline' : 'grid'} on={!tabs.includes(route)} onPress={() => setMenu(true)} />
                  </View>
                </View>
              ) : null}
            </View>
          </View>
          <MenuSheet visible={menu} onClose={() => setMenu(false)} navKeys={navKeys} route={route} go={go} icon={icon} hiddenCount={hidden.length} />
          <QuickSheet visible={quick} onClose={() => setQuick(false)} go={go} hidden={hidden} />
        </SafeAreaView>
      </FormsProvider>
      </ScrollCtx.Provider>
    </GoCtx.Provider>
  );
}

// ---------- gezinme parçaları ----------
function TabItem({ onPress, label, ic, on, sub, rail }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={label}
      style={({ pressed }) => ({ flex: rail ? 0 : 1, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: rail ? 64 : 56, paddingHorizontal: rail ? 4 : 0, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ paddingHorizontal: 16, paddingVertical: 4, borderRadius: 999, backgroundColor: on ? alpha(t.acc, t.dark ? 0.22 : 0.16) : 'transparent' }}>
        <Ionicons name={ic} size={22} color={on ? t.accT : t.mute} />
      </View>
      {sub || <Text style={{ fontSize: 11.5, fontWeight: on ? '800' : '600', color: on ? t.accT : t.mute }} numberOfLines={1}>{label}</Text>}
    </Pressable>
  );
}

// Alt çubuktaki Çalışma: pomodoro çalışırken simgenin altında kalan süre ve ince ilerleme çizgisi
function StudyTab({ on, ic, onPress, rail }) {
  const t = useTheme();
  const v = usePomoView();
  if (!v) return <TabItem label="Çalışma" ic={ic} on={on} onPress={onPress} rail={rail} />;
  const col = v.ph === 'b' ? t.grn : t.accT;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }}
      accessibilityLabel={(v.ph === 'b' ? 'Mola' : 'Çalışma') + ', kalan süre ' + v.txt + (v.run ? '' : ', duraklatıldı')}
      style={({ pressed }) => ({ flex: rail ? 0 : 1, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: rail ? 64 : 56, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ alignItems: 'center', gap: 3, paddingHorizontal: 12, paddingTop: 4, paddingBottom: 3, borderRadius: 14, backgroundColor: alpha(col, on ? (t.dark ? 0.26 : 0.18) : (t.dark ? 0.16 : 0.1)) }}>
        <Ionicons name={v.run ? (v.ph === 'b' ? 'cafe' : 'timer') : 'pause'} size={20} color={col} />
        <View style={{ width: 26, height: 3, borderRadius: 2, backgroundColor: alpha(col, 0.25), overflow: 'hidden' }}>
          <View style={{ width: v.pct + '%', height: '100%', backgroundColor: col }} />
        </View>
      </View>
      <Text style={{ fontSize: 11.5, fontWeight: '800', color: v.run ? col : t.mute, fontVariant: ['tabular-nums'] }} numberOfLines={1}>{v.txt}</Text>
    </Pressable>
  );
}

// Bilgisayardaki sol menü satırı; Çalışma satırında pomodoro süresi görünür
function SideItem({ k, on, label, ic, onPress }) {
  const t = useTheme();
  const c = modColor(t, k);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={label}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 10, borderRadius: t.rs, backgroundColor: on ? alpha(c, t.dark ? 0.2 : 0.12) : pressed ? t.card2 : 'transparent' })}>
      <View style={{ width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c : alpha(c, 0.12) }}>
        <Ionicons name={ic} size={17} color={on ? '#fff' : c} />
      </View>
      <Text style={{ flex: 1, fontSize: 15, fontWeight: on ? '800' : '600', color: t.ink }} numberOfLines={1}>{label}</Text>
      {k === 'calisma' ? <SidePomo /> : null}
    </Pressable>
  );
}
function SidePomo() {
  const t = useTheme();
  const v = usePomoView();
  if (!v) return null;
  const col = v.ph === 'b' ? t.grn : t.acc;
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: v.run ? col : t.card2 }}>
      <Text style={{ fontSize: 12, fontWeight: '800', color: v.run ? (v.ph === 'b' ? '#fff' : t.accI) : t.mute, fontVariant: ['tabular-nums'] }}>{(v.run ? '' : '‖ ') + v.txt}</Text>
    </View>
  );
}

// Tüm bölümler: arama kutulu ızgara
function MenuSheet({ visible, onClose, navKeys, route, go, icon, hiddenCount }) {
  const t = useTheme();
  const [q, setQ] = useState('');
  useEffect(() => { if (!visible) setQ(''); }, [visible]);
  const qq = low(q).trim();
  const keys = qq ? navKeys.filter((k) => low(ROUTES[k][0] + ' ' + (KEYWORDS[k] || '')).includes(qq)) : navKeys;
  return (
    <Sheet visible={visible} title="Tüm bölümler" onClose={onClose}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, borderRadius: t.rs, borderWidth: 1, borderColor: t.line, backgroundColor: t.card2, paddingHorizontal: 12 }}>
        <Ionicons name="search" size={18} color={t.mute} />
        <TextInput value={q} onChangeText={setQ} placeholder="Bölüm ara (ör. pomodoro, kalori)" placeholderTextColor={t.mute}
          style={{ flex: 1, fontSize: 16, color: t.ink, minHeight: 42 }} returnKeyType="go" autoFocus={IS_WEB} accessibilityLabel="Bölüm ara"
          onSubmitEditing={() => { if (keys.length) go(keys[0]); }} />
        {q ? <Pressable onPress={() => setQ('')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Aramayı temizle"><Ionicons name="close-circle" size={20} color={t.mute} /></Pressable> : null}
      </View>
      {(qq ? [['', keys]] : groupKeys(keys)).map(([g, ks]) => (
        <View key={g || 'sonuc'} style={{ gap: 4 }}>
          {g ? <Text style={{ fontSize: 13, fontWeight: '700', color: t.mute, paddingTop: 4 }}>{g}</Text> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
            {ks.map((k) => {
              const on = k === route, c = modColor(t, k);
              return (
                <View key={k} style={{ width: '33.333%', padding: 5 }}>
                  <Pressable onPress={() => go(k)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={ROUTES[k][0]} style={({ pressed }) => ({ alignItems: 'center', gap: 8, paddingVertical: 14, paddingHorizontal: 4, borderRadius: t.rm, borderWidth: on ? 2 : 0, borderColor: c, backgroundColor: pressed ? alpha(c, 0.18) : alpha(c, t.dark ? 0.14 : 0.08) })}>
                    <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name={icon(k, true)} size={22} color="#fff" />
                    </View>
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: t.ink, textAlign: 'center' }} numberOfLines={1}>{ROUTES[k][0]}</Text>
                    {k === 'calisma' ? <SidePomo /> : null}
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>
      ))}
      {!keys.length ? <Text style={{ fontSize: 14, color: t.mute }}>{'"' + q + '" ile eşleşen bölüm yok.'}</Text> : null}
      {hiddenCount ? <Text style={{ fontSize: 13, color: t.mute }}>Kapattığın bölümleri Ayarlar → Bölümleri aç / kapat'tan geri açabilirsin.</Text> : null}
    </Sheet>
  );
}

// Sağ üstteki + düğmesi: her ekrandan tek dokunuşla ekleme
function QuickSheet({ visible, onClose, go, hidden }) {
  const t = useTheme();
  const { st } = useStore();
  const forms = useForms();
  const p = usePomo();
  const s = tmState(st.study);
  const open = (kind, data) => { onClose(); setTimeout(() => forms.open(kind, data), Platform.OS === 'web' ? 0 : 250); };
  const items = [
    ['gorevler', 'checkbox', 'Görev', 'Son tarih ve hatırlatma ekleyebilirsin', () => open('task', { cat: 'genel' })],
    ['', 'today', 'Günlük iş', 'Her gün yapılacaklar listesine girer', () => open('task', { cat: 'daily' })],
    ['rutin', 'link', 'Rutin', 'Zincirini kırmadan her gün işaretle', () => open('routine')],
    ['takvim', 'calendar', 'Haftalık programa ders / etkinlik', 'Saat saat haftalık plan', () => open('week', {})],
    ['calisma', s.run ? 'pause' : 'play', s.run ? 'Pomodoro\'yu duraklat' : s.idle ? 'Pomodoro başlat' : 'Pomodoro\'ya devam et',
      s.idle ? 'Varsayılan süre: ' + st.study.work + ' dk' : (s.ph === 'b' ? 'Mola' : 'Çalışma') + ' · kalan ' + mmss(s.rem), () => { p.toggle(); onClose(); }],
    ['yemek', 'nutrition', 'Öğün ekle', 'Yemek takibine git', () => go('yemek')],
    ['para', 'wallet', 'Harcama / gelir ekle', 'Para takibine git', () => go('para')],
  ].filter(([k]) => !k || !hidden.includes(k));
  return (
    <Sheet visible={visible} title="Hızlı ekle" onClose={onClose}>
      {items.map(([k, ic, l, sub, f]) => {
        const c = modColor(t, k);
        return (
          <Pressable key={l} onPress={f} accessibilityRole="button" accessibilityLabel={l}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 10, borderRadius: t.rm, backgroundColor: pressed ? alpha(c, 0.14) : t.card2 })}>
            <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={ic} size={20} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15.5, fontWeight: '700', color: t.ink }} numberOfLines={1}>{l}</Text>
              <Text style={{ fontSize: 12.5, color: t.mute }} numberOfLines={1}>{sub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={t.mute} />
          </Pressable>
        );
      })}
    </Sheet>
  );
}

// Pomodoro turunu tamamlar (zil + titreşim); web'de hatırlatmaları ekranda gösterir
function Watchers() {
  const { st, dev } = useStore();
  const { toast } = useUI();
  const pomo = usePomo();
  const ref = useRef(st);
  ref.current = st;
  const pomoRef = useRef(pomo);
  pomoRef.current = pomo;
  const handled = useRef(0);
  const rung = useRef(0);
  const lastChk = useRef(Date.now());
  // Telefonun bildirim çubuğunda çalışan sayaç
  const T1 = st.study.timer;
  useEffect(() => { pomoLive(T1, T1 && T1.subj); }, [T1 && T1.run, T1 && T1.end, T1 && T1.phase, T1 && T1.subj]);
  useEffect(() => {
    const i = setInterval(() => {
      const T0 = ref.current.study.timer;
      if (T0 && T0.run) {
        const rem = T0.end - Date.now();
        if (rem <= 0 && rung.current !== T0.end) {
          // Zil her açık cihazda bir kez çalar
          rung.current = T0.end;
          if (rem > -60000) ring();
        }
        // Turu başlatan cihaz ilerletir; o kapalıysa 4 sn sonra herhangi biri
        if (rem <= 0 && handled.current !== T0.end && (T0.dev === dev || rem < -4000)) {
          handled.current = T0.end;
          pomoRef.current.phaseDone(true);
          toast(T0.phase === 'w' ? 'Çalışma bitti, mola zamanı!' : 'Mola bitti, çalışmaya dön!');
        }
      }
      if (Platform.OS === 'web') {
        // Bilgisayarda sekme / görev çubuğu başlığında kalan süre
        if (typeof document !== 'undefined') {
          const s = tmState(ref.current.study);
          const want = s.idle ? 'Planlayıcı' : (s.run ? (s.ph === 'b' ? '☕ ' : '⏱ ') : '‖ ') + mmss(s.rem) + ' · Planlayıcı';
          if (document.title !== want) document.title = want;
        }
        const now = Date.now();
        const due = notifPlan(ref.current, lastChk.current).filter((o) => o.at <= now && o.id !== 'pomodoro');
        if (due.length) toast('Hatırlatma: ' + due.map((o) => o.title).join(', '));
        lastChk.current = now;
      }
    }, 1000);
    return () => clearInterval(i);
  }, [dev, toast]);
  return null;
}
