import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Pressable,
  Switch,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

export default function MentorAccount() {
  const navigation = useNavigation();
  const [available, setAvailable] = useState(true);

  const mentor = useMemo(
    () => ({
      name: 'Dr. Rakesh Kumar',
      specialty: 'Soil Health',
      language: 'Hindi, English',
      rating: 4.9,
      jobsCompleted: 53,
      bio: 'Helping farmers improve soil fertility and crop outcomes with practical field-tested methods.',
    }),
    []
  );

  const onEdit = () => {
    Alert.alert('Edit Profile', 'Profile editing will be added soon.');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.card}>
        <View style={styles.avatarRing}>
          <Text style={styles.avatar}>🧑‍🏫</Text>
        </View>

        <Text style={styles.name}>{mentor.name}</Text>
        <Text style={styles.spec}>{mentor.specialty}</Text>

        <View style={styles.metaRow}>
          <Text style={styles.metaItem}>⭐ {mentor.rating}</Text>
          <Text style={styles.metaDot}>•</Text>
          <Text style={styles.metaItem}>Jobs {mentor.jobsCompleted}</Text>
          <Text style={styles.metaDot}>•</Text>
          <Text style={styles.metaItem}>{mentor.language}</Text>
        </View>

        <Text style={styles.bio}>{mentor.bio}</Text>

        <Pressable
          style={({ pressed }) => [styles.editBtn, pressed && styles.btnPressed]}
          onPress={onEdit}
        >
          <Text style={styles.editText}>Edit Profile</Text>
        </Pressable>
      </View>

      <View style={styles.settingsCard}>
        <View style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.settingTitle}>Availability</Text>
            <Text style={styles.settingSub}>
              Turn off to stop receiving new mentorship requests.
            </Text>
          </View>
          <Switch
            value={available}
            onValueChange={setAvailable}
            trackColor={{ false: '#cbd5e1', true: '#93c5fd' }}
            thumbColor={available ? '#2563eb' : '#94a3b8'}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.settingTitle}>Notifications</Text>
            <Text style={styles.settingSub}>Manage message and request alerts.</Text>
          </View>
          <Text style={styles.chev}>›</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.settingTitle}>Payment & Earnings</Text>
            <Text style={styles.settingSub}>View payout history (coming soon).</Text>
          </View>
          <Text style={styles.chev}>›</Text>
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [styles.logoutBtn, pressed && styles.btnPressed]}
        onPress={() => navigation.navigate('Logout', { role: 'mentor' })}
      >
        <Text style={styles.logoutText}>Logout</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f5fbff', padding: 14 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 22,
    padding: 18,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#24607a',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  avatarRing: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#e0f2fe',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  avatar: { fontSize: 40 },
  name: { fontSize: 20, fontWeight: '900', color: '#0f172a' },
  spec: { marginTop: 2, color: '#2563eb', fontWeight: '800' },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  metaItem: { color: '#334155', fontWeight: '700' },
  metaDot: { color: '#94a3b8', fontWeight: '900' },
  bio: { marginTop: 12, color: '#475569', textAlign: 'center', lineHeight: 18 },
  editBtn: {
    marginTop: 14,
    backgroundColor: '#2563eb',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 18,
    width: '100%',
    alignItems: 'center',
  },
  editText: { color: '#fff', fontWeight: '900' },
  btnPressed: { opacity: 0.9 },
  settingsCard: {
    marginTop: 12,
    backgroundColor: '#fff',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    elevation: 2,
    shadowColor: '#24607a',
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 10,
  },
  settingTitle: { fontWeight: '900', color: '#0f172a', fontSize: 14 },
  settingSub: { marginTop: 3, color: '#64748b', fontSize: 12 },
  chev: { fontSize: 22, fontWeight: '900', color: '#94a3b8' },
  divider: { height: 1, backgroundColor: '#eef2f7' },
  logoutBtn: {
    marginTop: 12,
    backgroundColor: '#d32f2f',
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: { color: '#fff', fontWeight: '900', fontSize: 15 },
});
