import React, { useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Memory = {
  id: string;
  text: string;
  date: string;
  liked: boolean;
  type: 'memory' | 'capsule';
  unlockAt?: string;
};
type Profile = { school: string; className: string; graduationYear: string };
type Tab = 'home' | 'write' | 'capsule' | 'more';

const STORAGE_KEY = 'loop:v1';
const ink = '#1E2A24';
const muted = '#718078';
const green = '#2B684D';
const cream = '#F6F4ED';
const prompts = [
  '우리 반에서 가장 웃겼던 순간은?',
  '졸업하고도 꼭 함께하고 싶은 일은?',
  '친구에게 아직 못 전한 고마운 말은?',
  '10년 뒤에도 기억하고 싶은 하루는?',
];

export default function App() {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile>({ school: '', className: '', graduationYear: '' });
  const [memories, setMemories] = useState<Memory[]>([]);
  const [tab, setTab] = useState<Tab>('home');
  const [draft, setDraft] = useState('');
  const [writingCapsule, setWritingCapsule] = useState(false);
  const [promptIndex, setPromptIndex] = useState(0);
  const [editingProfile, setEditingProfile] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(raw => {
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved.profile) setProfile(saved.profile);
          if (Array.isArray(saved.memories)) setMemories(saved.memories);
        }
      })
      .catch(() => Alert.alert('저장한 내용을 불러오지 못했어요'))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ profile, memories }))
      .catch(() => Alert.alert('저장하지 못했어요', '잠시 후 다시 시도해 주세요.'));
  }, [profile, memories, ready]);

  const normalMemories = useMemo(() => memories.filter(item => item.type === 'memory'), [memories]);
  const capsules = useMemo(() => memories.filter(item => item.type === 'capsule'), [memories]);
  const currentYear = new Date().getFullYear();

  function saveMemory() {
    const text = draft.trim();
    if (!text) {
      Alert.alert('글을 입력해 주세요');
      return;
    }
    if (text.length > 500) {
      Alert.alert('500자 이하로 적어 주세요');
      return;
    }
    const item: Memory = {
      id: String(Date.now()),
      text,
      date: new Date().toISOString(),
      liked: false,
      type: writingCapsule ? 'capsule' : 'memory',
      ...(writingCapsule ? { unlockAt: new Date(currentYear + 1, 11, 31).toISOString() } : {}),
    };
    setMemories(previous => [item, ...previous]);
    setDraft('');
    setTab(writingCapsule ? 'capsule' : 'home');
    setWritingCapsule(false);
  }

  function removeMemory(id: string) {
    Alert.alert('삭제할까요?', '삭제한 추억은 되돌릴 수 없어요.', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: () => setMemories(previous => previous.filter(item => item.id !== id)) },
    ]);
  }

  function toggleLike(id: string) {
    setMemories(previous => previous.map(item => item.id === id ? { ...item, liked: !item.liked } : item));
  }

  function startWriting(capsule: boolean, prefill = '') {
    setWritingCapsule(capsule);
    setDraft(prefill);
    setTab('write');
  }

  const classLabel = [profile.school, profile.className].filter(Boolean).join(' · ') || '우리 반';

  if (!ready) return <SafeAreaView style={styles.root}><Text style={styles.loading}>Loop</Text></SafeAreaView>;

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor={cream} />
      <View style={styles.topbar}>
        <View>
          <Text style={styles.brand}>loop<Text style={{ color: '#E2A94B' }}>.</Text></Text>
          <Text style={styles.tagline}>우리의 이야기는 계속돼</Text>
        </View>
        <Pressable style={styles.avatar} onPress={() => setTab('more')}><Text style={styles.avatarText}>☺</Text></Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {tab === 'home' && <>
          <View style={styles.hero}>
            <Text style={styles.eyebrow}>OUR SPACE</Text>
            <Text style={styles.heroTitle}>{classLabel}{'\n'}함께 만든 순간들</Text>
            <Text style={styles.heroCopy}>오늘의 추억이, 졸업 후 다시 연락할 이유가 돼요.</Text>
            <Pressable style={styles.heroButton} onPress={() => startWriting(false)}>
              <Text style={styles.heroButtonText}>＋  추억 남기기</Text>
            </Pressable>
            <Text style={styles.heroDecor}>✳</Text>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>오늘의 질문</Text>
            <Pressable onPress={() => setPromptIndex((promptIndex + 1) % prompts.length)}><Text style={styles.link}>다른 질문 ↻</Text></Pressable>
          </View>
          <Pressable style={styles.promptCard} onPress={() => startWriting(false, prompts[promptIndex] + '\n')}>
            <Text style={styles.promptEmoji}>✦</Text>
            <Text style={styles.promptText}>{prompts[promptIndex]}</Text>
            <Text style={styles.promptHint}>눌러서 이야기 남기기  →</Text>
          </Pressable>

          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>우리의 기록</Text><Text style={styles.count}>{normalMemories.length}개</Text></View>
          {normalMemories.length === 0 ? (
            <View style={styles.empty}><Text style={styles.emptyIcon}>◌</Text><Text style={styles.emptyTitle}>첫 추억을 남겨 주세요</Text><Text style={styles.emptyText}>쉬는 시간, 급식, 수학여행... 작은 순간도 좋아요.</Text></View>
          ) : normalMemories.map(item => (
            <View style={styles.memoryCard} key={item.id}>
              <View style={styles.memoryTop}><View style={styles.dot} /><Text style={styles.memoryDate}>{new Date(item.date).toLocaleDateString('ko-KR')}</Text></View>
              <Text style={styles.memoryText}>{item.text}</Text>
              <View style={styles.memoryActions}>
                <Pressable onPress={() => toggleLike(item.id)}><Text style={[styles.action, item.liked && styles.liked]}>{item.liked ? '♥' : '♡'}  {item.liked ? '좋아요' : '공감하기'}</Text></Pressable>
                <Pressable onPress={() => removeMemory(item.id)}><Text style={styles.action}>삭제</Text></Pressable>
              </View>
            </View>
          ))}
        </>}

        {tab === 'write' && <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Text style={styles.pageEyebrow}>{writingCapsule ? 'TIME CAPSULE' : 'NEW MEMORY'}</Text>
          <Text style={styles.pageTitle}>{writingCapsule ? '미래의 우리에게' : '오늘을 남겨요'}</Text>
          <Text style={styles.pageCopy}>{writingCapsule ? '다음 해 12월 31일에 열리는 편지를 써 보세요.' : '오래 기억하고 싶은 순간을 자유롭게 적어 주세요.'}</Text>
          <TextInput
            style={styles.editor}
            value={draft}
            onChangeText={setDraft}
            placeholder={writingCapsule ? '미래의 우리에게 하고 싶은 말...' : '오늘 어떤 일이 있었나요?'}
            placeholderTextColor="#A2ADA5"
            multiline
            maxLength={500}
            textAlignVertical="top"
          />
          <Text style={styles.counter}>{draft.length} / 500</Text>
          <Pressable style={styles.primaryButton} onPress={saveMemory}><Text style={styles.primaryButtonText}>{writingCapsule ? '타임캡슐 봉인하기' : '추억 저장하기'}</Text></Pressable>
          <Pressable style={styles.switchButton} onPress={() => setWritingCapsule(!writingCapsule)}><Text style={styles.link}>{writingCapsule ? '일반 추억으로 남기기' : '미래에 열 타임캡슐로 남기기 →'}</Text></Pressable>
        </KeyboardAvoidingView>}

        {tab === 'capsule' && <>
          <Text style={styles.pageEyebrow}>TIME CAPSULE</Text>
          <Text style={styles.pageTitle}>시간이 지나도{'\n'}우리답게</Text>
          <Text style={styles.pageCopy}>지금의 마음을 남겨 두고, 훗날 다시 꺼내 보세요.</Text>
          <Pressable style={styles.capsuleBanner} onPress={() => startWriting(true)}>
            <Text style={styles.capsuleSymbol}>✉</Text>
            <Text style={styles.capsuleBannerTitle}>미래의 우리에게 편지 쓰기</Text>
            <Text style={styles.capsuleBannerCopy}>다음 해 마지막 날에 열려요  →</Text>
          </Pressable>
          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>나의 타임캡슐</Text><Text style={styles.count}>{capsules.length}개</Text></View>
          {capsules.length === 0 && <View style={styles.empty}><Text style={styles.emptyIcon}>✦</Text><Text style={styles.emptyTitle}>아직 봉인한 편지가 없어요</Text></View>}
          {capsules.map(item => {
            const unlocked = !!item.unlockAt && new Date(item.unlockAt) <= new Date();
            return <View style={styles.memoryCard} key={item.id}>
              <Text style={styles.capsuleLabel}>{unlocked ? '열린 편지' : '봉인된 편지'} · {new Date(item.date).toLocaleDateString('ko-KR')}</Text>
              <Text style={styles.memoryText}>{unlocked ? item.text : '그날이 오면 이 편지를 열 수 있어요.'}</Text>
              <Text style={styles.smallMuted}>{unlocked ? '우리의 추억' : new Date(item.unlockAt || '').toLocaleDateString('ko-KR') + '에 열림'}</Text>
              <Pressable onPress={() => removeMemory(item.id)}><Text style={[styles.action, { marginTop: 14 }]}>삭제</Text></Pressable>
            </View>;
          })}
        </>}

        {tab === 'more' && <>
          <Text style={styles.pageEyebrow}>MY LOOP</Text>
          <Text style={styles.pageTitle}>우리의 시작을{'\n'}기록해요</Text>
          <Text style={styles.pageCopy}>학교와 반을 입력하면 나만의 추억 공간 이름으로 표시돼요.</Text>
          <View style={styles.formCard}>
            <Text style={styles.inputLabel}>학교 이름</Text>
            <TextInput style={styles.input} placeholder="예: 별빛중학교" placeholderTextColor="#A2ADA5" value={profile.school} onChangeText={school => setProfile(previous => ({ ...previous, school }))} />
            <Text style={styles.inputLabel}>반 또는 모임</Text>
            <TextInput style={styles.input} placeholder="예: 3학년 2반" placeholderTextColor="#A2ADA5" value={profile.className} onChangeText={className => setProfile(previous => ({ ...previous, className }))} />
            <Text style={styles.inputLabel}>졸업 연도</Text>
            <TextInput style={styles.input} placeholder="예: 2027" placeholderTextColor="#A2ADA5" keyboardType="number-pad" maxLength={4} value={profile.graduationYear} onChangeText={graduationYear => setProfile(previous => ({ ...previous, graduationYear }))} />
          </View>
          <View style={styles.notice}><Text style={styles.noticeTitle}>지금은 나만의 미리보기예요</Text><Text style={styles.noticeText}>기록은 이 휴대폰에만 저장됩니다. 친구 초대와 공동 피드는 다음 단계에서 연결할 예정이에요.</Text></View>
        </>}
      </ScrollView>

      <View style={styles.tabbar}>
        {([
          ['home', '⌂', '추억'],
          ['write', '＋', '기록'],
          ['capsule', '✉', '타임캡슐'],
          ['more', '◉', '내 공간'],
        ] as [Tab, string, string][]).map(([key, icon, label]) => (
          <Pressable key={key} style={styles.tab} onPress={() => { if (key === 'write') startWriting(false); else setTab(key); }}>
            <Text style={[styles.tabIcon, tab === key && styles.tabActive]}>{icon}</Text>
            <Text style={[styles.tabText, tab === key && styles.tabActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: cream },
  loading: { alignSelf: 'center', marginTop: 200, color: green, fontSize: 42, fontWeight: '800' },
  topbar: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontSize: 31, fontWeight: '900', letterSpacing: -2, color: green },
  tagline: { marginTop: -3, fontSize: 11, color: muted, letterSpacing: 0.5 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#E4E9DD', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 21, color: green },
  content: { paddingHorizontal: 20, paddingBottom: 38 },
  hero: { backgroundColor: green, borderRadius: 26, padding: 26, minHeight: 245, overflow: 'hidden' },
  eyebrow: { color: '#B9D3BC', fontSize: 10, fontWeight: '800', letterSpacing: 2 },
  heroTitle: { color: '#FFFFFF', fontSize: 28, lineHeight: 38, fontWeight: '800', marginTop: 13, letterSpacing: -1 },
  heroCopy: { color: '#D9E8DC', fontSize: 12, marginTop: 9, lineHeight: 19, maxWidth: 235 },
  heroButton: { backgroundColor: '#FFFFFF', borderRadius: 100, paddingHorizontal: 20, paddingVertical: 11, alignSelf: 'flex-start', marginTop: 20 },
  heroButtonText: { color: green, fontWeight: '800', fontSize: 13 },
  heroDecor: { position: 'absolute', right: -16, top: 34, fontSize: 145, color: '#3D7959', transform: [{ rotate: '-15deg' }] },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 29, marginBottom: 13 },
  sectionTitle: { color: ink, fontSize: 18, fontWeight: '800' },
  link: { color: green, fontSize: 12, fontWeight: '700' },
  count: { color: muted, fontSize: 12 },
  promptCard: { backgroundColor: '#E7EADD', borderRadius: 20, padding: 20, minHeight: 126 },
  promptEmoji: { color: green, fontSize: 18 },
  promptText: { color: ink, fontSize: 17, fontWeight: '700', marginTop: 7 },
  promptHint: { color: green, fontSize: 11, marginTop: 12, fontWeight: '700' },
  empty: { backgroundColor: '#FFFFFF', borderRadius: 20, alignItems: 'center', paddingVertical: 33, paddingHorizontal: 20 },
  emptyIcon: { color: '#A3B9A5', fontSize: 33 },
  emptyTitle: { color: ink, fontSize: 15, fontWeight: '800', marginTop: 9 },
  emptyText: { color: muted, fontSize: 12, marginTop: 7, textAlign: 'center' },
  memoryCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20, marginBottom: 11 },
  memoryTop: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  dot: { height: 7, width: 7, borderRadius: 4, backgroundColor: '#DEAB55' },
  memoryDate: { color: muted, fontSize: 11 },
  memoryText: { color: ink, fontSize: 15, lineHeight: 24, marginTop: 12 },
  memoryActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 },
  action: { color: muted, fontSize: 12, fontWeight: '600' },
  liked: { color: '#D87876' },
  pageEyebrow: { color: green, fontSize: 11, fontWeight: '800', letterSpacing: 2, marginTop: 25 },
  pageTitle: { color: ink, fontSize: 31, lineHeight: 42, fontWeight: '900', letterSpacing: -1, marginTop: 10 },
  pageCopy: { color: muted, fontSize: 13, lineHeight: 21, marginTop: 10, marginBottom: 22 },
  editor: { backgroundColor: '#FFFFFF', borderRadius: 20, minHeight: 230, padding: 20, color: ink, fontSize: 16, lineHeight: 25 },
  counter: { alignSelf: 'flex-end', color: muted, fontSize: 11, marginTop: 10 },
  primaryButton: { backgroundColor: green, borderRadius: 16, paddingVertical: 17, alignItems: 'center', marginTop: 18 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  switchButton: { alignSelf: 'center', marginTop: 18, padding: 8 },
  capsuleBanner: { backgroundColor: '#E7EADD', borderRadius: 22, padding: 23, marginTop: 4 },
  capsuleSymbol: { fontSize: 30, color: green },
  capsuleBannerTitle: { fontSize: 18, color: ink, fontWeight: '800', marginTop: 9 },
  capsuleBannerCopy: { fontSize: 12, color: green, marginTop: 7 },
  capsuleLabel: { color: green, fontSize: 11, fontWeight: '800' },
  smallMuted: { color: muted, fontSize: 11, marginTop: 14 },
  formCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20 },
  inputLabel: { color: ink, fontSize: 12, fontWeight: '800', marginBottom: 8 },
  input: { backgroundColor: cream, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, marginBottom: 17, color: ink, fontSize: 14 },
  notice: { backgroundColor: '#E7EADD', borderRadius: 18, padding: 19, marginTop: 17 },
  noticeTitle: { color: ink, fontSize: 13, fontWeight: '800' },
  noticeText: { color: muted, fontSize: 12, lineHeight: 19, marginTop: 7 },
  tabbar: { backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E8ECE6', flexDirection: 'row', paddingTop: 10, paddingBottom: Platform.OS === 'ios' ? 5 : 9 },
  tab: { flex: 1, alignItems: 'center' },
  tabIcon: { color: '#9DA9A0', fontSize: 23, height: 27 },
  tabText: { color: '#9DA9A0', fontSize: 10, fontWeight: '700', marginTop: 2 },
  tabActive: { color: green },
});
