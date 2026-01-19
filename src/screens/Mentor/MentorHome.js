import React, { useMemo, useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Pressable,
  Animated,
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

const SLIDES = [
  { id: 's1', emoji: '🌱', title: 'Daily Tip', subtitle: 'Recommend soil test before fertilizer plan', color: '#e0f2fe' },
  { id: 's2', emoji: '🧪', title: 'Soil Health', subtitle: 'Ask for pH + EC readings for accurate guidance', color: '#e9fbe7' },
  { id: 's3', emoji: '🐛', title: 'Pest Control', subtitle: 'Encourage IPM: traps + threshold-based spray', color: '#fff7ed' },
];

const QUICK_ACTIONS = [
  { id: 'qa1', label: 'View Requests', icon: '📥', tab: 'requests', color: '#e0f2fe' },
  { id: 'qa2', label: 'Calls', icon: '📞', tab: 'calls', color: '#e9fbe7' },
  { id: 'qa3', label: 'Earnings', icon: '💰', tab: 'earnings', color: '#fff7ed' },
  { id: 'qa4', label: 'My Profile', icon: '👤', tab: 'account', color: '#f3e8ff' },
];

export default function MentorHome({ onNavigateTab }) {
  const navigation = useNavigation();
  const [slideIndex, setSlideIndex] = useState(0);
  const slideAnim = useRef(new Animated.Value(1)).current;

  const stats = useMemo(() => {
    return {
      pendingRequests: 2,
      activeChats: 3,
      sessionsToday: 2,
      earningsThisWeek: 12450,
    };
  }, []);

  const upcoming = useMemo(
    () => [
      { id: 'u1', farmer: 'Ayesha Khan', time: 'Today • 6:30 PM', topic: 'Organic pest control' },
      { id: 'u2', farmer: 'Hassan Ali', time: 'Tomorrow • 11:00 AM', topic: 'Wheat leaf rust' },
      { id: 'u3', farmer: 'Bilal Ahmed', time: 'Fri • 4:00 PM', topic: 'Soil pH + fertilizer plan' },
    ],
    []
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % SLIDES.length);
    }, 4200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    slideAnim.setValue(0.92);
    Animated.spring(slideAnim, { toValue: 1, useNativeDriver: true }).start();
  }, [slideIndex, slideAnim]);

  const slide = SLIDES[slideIndex];

  const goTab = (tabKey) => {
    if (typeof onNavigateTab === 'function') {
      onNavigateTab(tabKey);
      return;
    }

    // fallback: try navigation to MentorDashboard (keeps compatibility)
    navigation.navigate('MentorDashboard', { tab: tabKey });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.sliderCard, { backgroundColor: slide.color, transform: [{ scale: slideAnim }] }]}>
          <Pressable onPress={() => setSlideIndex((slideIndex + 1) % SLIDES.length)}>
            <View style={styles.sliderRow}>
              <Text style={styles.sliderEmoji}>{slide.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.sliderTitle}>{slide.title}</Text>
                <Text style={styles.sliderSub}>{slide.subtitle}</Text>
              </View>
            </View>
          </Pressable>
          <View style={styles.dotsRow}>
            {SLIDES.map((_, idx) => (
              <View key={idx} style={[styles.dot, idx === slideIndex && styles.dotActive]} />
            ))}
          </View>
        </Animated.View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statIcon}>📥</Text>
              <Text style={styles.statValue}>{stats.pendingRequests}</Text>
              <Text style={styles.statLabel}>Pending</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statIcon}>💬</Text>
              <Text style={styles.statValue}>{stats.activeChats}</Text>
              <Text style={styles.statLabel}>Active Chats</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statIcon}>📅</Text>
              <Text style={styles.statValue}>{stats.sessionsToday}</Text>
              <Text style={styles.statLabel}>Today</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statIcon}>💰</Text>
              <Text style={styles.statValue}>Rs {stats.earningsThisWeek.toLocaleString('en-PK')}</Text>
              <Text style={styles.statLabel}>This week</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickGrid}>
            {QUICK_ACTIONS.map((a) => (
              <Pressable
                key={a.id}
                style={({ pressed }) => [styles.quickCard, { backgroundColor: a.color }, pressed && styles.pressed]}
                onPress={() => goTab(a.tab)}
              >
                <Text style={styles.quickIcon}>{a.icon}</Text>
                <Text style={styles.quickLabel}>{a.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Upcoming Sessions</Text>
            <Pressable onPress={() => goTab('requests')}>
              <Text style={styles.linkText}>Open</Text>
            </Pressable>
          </View>

          {upcoming.map((s) => (
            <View key={s.id} style={styles.sessionCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sessionFarmer}>{s.farmer}</Text>
                <Text style={styles.sessionTopic} numberOfLines={1}>
                  {s.topic}
                </Text>
                <Text style={styles.sessionTime}>{s.time}</Text>
              </View>
              <Pressable
                style={({ pressed }) => [styles.sessionBtn, pressed && styles.pressed]}
                onPress={() => goTab('calls')}
              >
                <Text style={styles.sessionBtnText}>Call</Text>
              </Pressable>
            </View>
          ))}
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f5fbff' },
  scroll: { paddingBottom: 24 },
  sliderCard: {
    marginTop: 10,
    marginHorizontal: 14,
    borderRadius: 22,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  sliderRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  sliderEmoji: { fontSize: 54 },
  sliderTitle: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  sliderSub: { marginTop: 4, color: '#334155', fontWeight: '600' },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#00000020' },
  dotActive: { width: 20, backgroundColor: '#0f172a' },
  section: { marginTop: 14, marginHorizontal: 14 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: '#0f172a', marginBottom: 10 },
  linkText: { color: '#24607a', fontWeight: '900' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: {
    width: (width - 14 * 2 - 10) / 2,
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 14,
    elevation: 2,
    shadowColor: '#24607a',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  statIcon: { fontSize: 24, marginBottom: 6 },
  statValue: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  statLabel: { marginTop: 2, color: '#64748b', fontWeight: '700', fontSize: 12 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickCard: {
    width: (width - 14 * 2 - 10) / 2,
    borderRadius: 18,
    padding: 14,
  },
  quickIcon: { fontSize: 28, marginBottom: 10 },
  quickLabel: { fontWeight: '900', color: '#0f172a' },
  sessionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#24607a',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  sessionFarmer: { fontWeight: '900', color: '#0f172a', fontSize: 15 },
  sessionTopic: { marginTop: 2, color: '#334155', fontWeight: '600', fontSize: 13 },
  sessionTime: { marginTop: 6, color: '#64748b', fontSize: 12 },
  sessionBtn: {
    backgroundColor: '#24607a',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  sessionBtnText: { color: '#fff', fontWeight: '900' },
  pressed: { opacity: 0.85 },
});
