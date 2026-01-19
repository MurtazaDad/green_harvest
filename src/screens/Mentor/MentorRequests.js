import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  Pressable,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

const DEMO_REQUESTS = [
  {
    id: 'REQ001',
    farmerName: 'Hassan Ali',
    topic: 'Wheat leaf rust problem',
    createdAt: '10m ago',
    status: 'pending',
  },
  {
    id: 'REQ002',
    farmerName: 'Ayesha Khan',
    topic: 'Organic pest control for tomatoes',
    createdAt: '1h ago',
    status: 'pending',
  },
  {
    id: 'REQ003',
    farmerName: 'Bilal Ahmed',
    topic: 'Soil pH testing and fertilizer plan',
    createdAt: 'Yesterday',
    status: 'accepted',
  },
];

export default function MentorRequests() {
  const navigation = useNavigation();
  const [requests, setRequests] = useState(DEMO_REQUESTS);

  const counts = useMemo(() => {
    return requests.reduce(
      (acc, r) => {
        acc.total += 1;
        acc[r.status] = (acc[r.status] || 0) + 1;
        return acc;
      },
      { total: 0, pending: 0, accepted: 0, rejected: 0 }
    );
  }, [requests]);

  const updateStatus = (id, status) => {
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  };

  const onAccept = (item) => {
    Alert.alert('Accept Request', `Accept request from ${item.farmerName}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Accept', onPress: () => updateStatus(item.id, 'accepted') },
    ]);
  };

  const onReject = (item) => {
    Alert.alert('Reject Request', `Reject request from ${item.farmerName}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reject', style: 'destructive', onPress: () => updateStatus(item.id, 'rejected') },
    ]);
  };

  const onMessage = (item) => {
    // Uses existing MessageDetail screen (shared in StackNavigator).
    // We pass a lightweight conversation object for demo UI.
    navigation.navigate('MessageDetail', {
      conversation: {
        id: item.id,
        name: item.farmerName,
        avatar: `https://ui-avatars.com/api/?background=24607a&color=fff&name=${encodeURIComponent(
          item.farmerName
        )}`,
        isOnline: true,
        unreadCount: 0,
        lastMessage: item.topic,
        timestamp: new Date().toISOString(),
      },
    });
  };

  const renderItem = ({ item }) => {
    const isPending = item.status === 'pending';
    const badgeStyle =
      item.status === 'accepted'
        ? styles.badgeAccepted
        : item.status === 'rejected'
        ? styles.badgeRejected
        : styles.badgePending;

    return (
      <View style={styles.card}>
        <View style={styles.cardTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{item.farmerName}</Text>
            <Text style={styles.topic} numberOfLines={2}>
              {item.topic}
            </Text>
          </View>
          <View style={[styles.badge, badgeStyle]}>
            <Text style={styles.badgeText}>{String(item.status).toUpperCase()}</Text>
          </View>
        </View>

        <Text style={styles.meta}>Requested: {item.createdAt}</Text>

        <View style={styles.actionsRow}>
          <Pressable
            style={({ pressed }) => [styles.actionBtn, styles.msgBtn, pressed && styles.btnPressed]}
            onPress={() => onMessage(item)}
          >
            <Text style={styles.msgText}>Message</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.actionBtn,
              styles.acceptBtn,
              !isPending && styles.btnDisabled,
              pressed && styles.btnPressed,
            ]}
            disabled={!isPending}
            onPress={() => onAccept(item)}
          >
            <Text style={styles.acceptText}>Accept</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.actionBtn,
              styles.rejectBtn,
              !isPending && styles.btnDisabled,
              pressed && styles.btnPressed,
            ]}
            disabled={!isPending}
            onPress={() => onReject(item)}
          >
            <Text style={styles.rejectText}>Reject</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.summaryRow}>
        <View style={styles.summaryPill}>
          <Text style={styles.summaryNum}>{counts.pending}</Text>
          <Text style={styles.summaryLabel}>Pending</Text>
        </View>
        <View style={styles.summaryPill}>
          <Text style={styles.summaryNum}>{counts.accepted}</Text>
          <Text style={styles.summaryLabel}>Accepted</Text>
        </View>
        <View style={styles.summaryPill}>
          <Text style={styles.summaryNum}>{counts.rejected}</Text>
          <Text style={styles.summaryLabel}>Rejected</Text>
        </View>
      </View>

      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f5fbff' },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 8,
  },
  summaryPill: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  summaryNum: { fontWeight: '900', fontSize: 18, color: '#24607a' },
  summaryLabel: { marginTop: 2, fontSize: 12, color: '#64748b', fontWeight: '700' },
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
  cardTopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  name: { fontSize: 16, fontWeight: '900', color: '#0f172a' },
  topic: { marginTop: 2, color: '#334155', fontSize: 13, fontWeight: '600' },
  meta: { marginTop: 8, color: '#64748b', fontSize: 12 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  badgePending: { backgroundColor: '#fff7ed' },
  badgeAccepted: { backgroundColor: '#dcfce7' },
  badgeRejected: { backgroundColor: '#fee2e2' },
  badgeText: { fontWeight: '900', fontSize: 10, color: '#0f172a', letterSpacing: 0.5 },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionBtn: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  msgBtn: { backgroundColor: '#e0f2fe' },
  acceptBtn: { backgroundColor: '#16a34a' },
  rejectBtn: { backgroundColor: '#ef4444' },
  msgText: { color: '#075985', fontWeight: '900' },
  acceptText: { color: '#fff', fontWeight: '900' },
  rejectText: { color: '#fff', fontWeight: '900' },
  btnPressed: { opacity: 0.85 },
  btnDisabled: { opacity: 0.55 },
});
