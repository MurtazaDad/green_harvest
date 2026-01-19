import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  Pressable,
  Alert,
} from 'react-native';

const DEMO_CALLS = [
  {
    id: 'CALL001',
    farmerName: 'Ayesha Khan',
    topic: 'Organic pest control',
    time: 'Today • 6:30 PM',
    status: 'upcoming',
  },
  {
    id: 'CALL002',
    farmerName: 'Hassan Ali',
    topic: 'Wheat leaf rust diagnosis',
    time: 'Tomorrow • 11:00 AM',
    status: 'upcoming',
  },
  {
    id: 'CALL003',
    farmerName: 'Bilal Ahmed',
    topic: 'Soil pH + fertilizer plan',
    time: 'Dec 15 • 4:00 PM',
    status: 'completed',
  },
];

export default function MentorCalls() {
  const calls = useMemo(() => DEMO_CALLS, []);

  const onJoin = (item) => {
    Alert.alert('Start Call', `Start call with ${item.farmerName}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Start', onPress: () => Alert.alert('Calling...', 'Call feature will be integrated soon.') },
    ]);
  };

  const renderItem = ({ item }) => {
    const badgeStyle = item.status === 'completed' ? styles.badgeDone : styles.badgeUpcoming;

    return (
      <View style={styles.card}>
        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{item.farmerName}</Text>
            <Text style={styles.topic} numberOfLines={1}>
              {item.topic}
            </Text>
          </View>
          <View style={[styles.badge, badgeStyle]}>
            <Text style={styles.badgeText}>{String(item.status).toUpperCase()}</Text>
          </View>
        </View>

        <Text style={styles.time}>{item.time}</Text>

        <View style={styles.actionsRow}>
          <Pressable
            style={({ pressed }) => [
              styles.actionBtn,
              styles.joinBtn,
              item.status === 'completed' && styles.btnDisabled,
              pressed && styles.btnPressed,
            ]}
            disabled={item.status === 'completed'}
            onPress={() => onJoin(item)}
          >
            <Text style={styles.joinText}>{item.status === 'completed' ? 'Completed' : 'Join Call'}</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.actionBtn, styles.noteBtn, pressed && styles.btnPressed]}
            onPress={() => Alert.alert('Notes', 'Call notes feature will be added soon.')}
          >
            <Text style={styles.noteText}>Notes</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Calls</Text>
        <Text style={styles.headerSub}>Upcoming sessions and call history</Text>
      </View>

      <FlatList
        data={calls}
        keyExtractor={(c) => c.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f5fbff' },
  header: { paddingHorizontal: 14, paddingTop: 8, paddingBottom: 6 },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#0f172a' },
  headerSub: { marginTop: 4, color: '#64748b', fontWeight: '600' },
  list: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 120 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#24607a',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  topRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  name: { fontSize: 16, fontWeight: '900', color: '#0f172a' },
  topic: { marginTop: 2, color: '#334155', fontWeight: '600' },
  time: { marginTop: 10, color: '#64748b', fontSize: 12 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  badgeUpcoming: { backgroundColor: '#e0f2fe' },
  badgeDone: { backgroundColor: '#dcfce7' },
  badgeText: { fontWeight: '900', fontSize: 10, color: '#0f172a', letterSpacing: 0.5 },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  actionBtn: { flex: 1, borderRadius: 14, paddingVertical: 11, alignItems: 'center' },
  joinBtn: { backgroundColor: '#24607a' },
  noteBtn: { backgroundColor: '#e0f2fe' },
  joinText: { color: '#fff', fontWeight: '900' },
  noteText: { color: '#075985', fontWeight: '900' },
  btnPressed: { opacity: 0.85 },
  btnDisabled: { opacity: 0.55 },
});
