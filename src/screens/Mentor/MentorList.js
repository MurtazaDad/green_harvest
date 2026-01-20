import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  Animated,
  Pressable,
  TouchableOpacity,
  Dimensions,
  Image,
  TextInput,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import * as userService from '../../services/userService';

const { width } = Dimensions.get('window');

const DEFAULT_EMOJI = '🧑‍🏫';

export default function MentorList() {
  const nav = useNavigation();
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [minRating, setMinRating] = useState(0);
  const animRows = useRef([]).current;

  useEffect(() => {
    const loadMentors = async () => {
      try {
        setLoading(true);
        const data = await userService.getMentors({
          q: search || undefined,
          minRating: minRating || undefined,
        });
        setMentors(data);
        animRows.length = 0;
        data.forEach(() => animRows.push(new Animated.Value(0)));
        Animated.stagger(
          120,
          animRows.map((anim) =>
            Animated.timing(anim, { toValue: 1, duration: 650, useNativeDriver: true })
          )
        ).start();
      } catch (error) {
        Toast.show({
          type: 'error',
          text1: 'Mentor List',
          text2: error.message || 'Failed to load mentors.',
          position: 'top',
        });
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(loadMentors, 300);
    return () => clearTimeout(timer);
  }, [search, minRating]);

  const renderItem = ({ item, index }) => (
    <Animated.View
      style={{
        opacity: animRows[index] || 1,
        transform: [
          {
            translateY: (animRows[index] || new Animated.Value(1)).interpolate({
              inputRange: [0, 1],
              outputRange: [80, 0],
            }),
          },
        ],
      }}
    >
      <Pressable
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        onPress={() => nav.navigate('MentorProfile', { ...item })}
      >
        <View style={styles.left}>
          {item.avatar ? (
            <Image source={{ uri: item.avatar }} style={styles.avatar} />
          ) : (
            <Text style={styles.emoji}>{DEFAULT_EMOJI}</Text>
          )}
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{String(item.name)}</Text>
          <Text style={styles.spec}>{String(item.specialty || 'Agriculture Services')}</Text>
          <Text style={styles.locationText}>
            {item.location ? `📍 ${item.location}` : '📍 Location not set'}
          </Text>
          <View style={styles.ratingRow}>
            <Text style={styles.stars}>{'⭐'.repeat(Math.floor(item.rating || 0))}</Text>
            <Text style={styles.ratingNum}> {Number(item.rating || 0).toFixed(1)}</Text>
            <Text style={styles.rev}> ({item.reviews || 0})</Text>
          </View>
        </View>

        <View style={styles.right}>
          <TouchableOpacity
            style={styles.hireBtn}
            onPress={() => nav.navigate('MentorProfile', { ...item })}
            activeOpacity={0.8}
          >
            <Text style={styles.hireText}>Hire</Text>
          </TouchableOpacity>
        </View>
      </Pressable>
    </Animated.View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.headerBox}>
        <Text style={styles.title}>Find a Mentor</Text>
        <Text style={styles.desc}>
          Hire an agriculture expert to help grow your farm.
        </Text>
      </View>
      <View style={styles.filterBox}>
        <Text style={styles.filterLabel}>Search</Text>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search name, service, or location"
          placeholderTextColor="#94a3b8"
          style={styles.searchInput}
        />
        <Text style={styles.filterLabel}>Rating</Text>
        <View style={styles.ratingFilters}>
          {[0, 3, 4, 5].map((value) => {
            const label = value=== 0 ? 'All' : value===5 ? value : `${value}+`;
            const active = minRating === value;
            return (
              <Pressable
                key={value}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setMinRating(value)}
              >
                {value > 0 && <Text style={styles.starIcon}>⭐</Text>}
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <FlatList
        data={mentors}
        renderItem={renderItem}
        keyExtractor={(m) => m._id || m.id}
        contentContainerStyle={styles.listCont}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>Loading mentors...</Text>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No mentors available</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f7f8fa' },
  headerBox: { marginTop: 20, marginBottom: 10, alignItems: 'center', paddingHorizontal: 16 },
  title: { fontSize: 28, fontWeight: '900', color: '#24607a', marginBottom: 5 },
  desc: { color: '#555', fontSize: 15, textAlign: 'center', opacity: 0.86 },
  filterBox: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748b',
    marginBottom: 2,
  },
  searchInput: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
  },
  ratingFilters: { flexDirection: 'row', gap: 10 },
  filterChip: {
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  filterChipActive: {
    backgroundColor: '#0ea5e9',
    borderColor: '#0ea5e9',
  },
  filterChipText: { color: '#334155', fontWeight: '700', fontSize: 12 },
  filterChipTextActive: { color: '#fff' },
  starIcon: { fontSize: 12 },
  listCont: { paddingBottom: 120, paddingTop: 18, paddingHorizontal: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'white',
    borderRadius: 18,
    elevation: 4,
    shadowColor: '#24607a',
    shadowOpacity: 0.12,
    shadowRadius: 13,
    shadowOffset: { width: 0, height: 5 },
    marginBottom: 17,
    padding: 18,
    overflow: 'hidden',
  },
  cardPressed: { opacity: 0.8, backgroundColor: '#e3f3ff' },
  left: { marginRight: 16 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#e2fff0',
  },
  emoji: { fontSize: 38 },
  name: { fontWeight: '900', fontSize: 19, color: '#05445e', marginBottom: 1 },
  spec: { color: '#2196f3', fontWeight: '700', fontSize: 15, marginBottom: 2 },
  locationText: { fontSize: 13, color: '#64748b', marginTop: 4, fontWeight: '600' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  stars: { fontSize: 13, color: '#f1d147' },
  ratingNum: { fontWeight: '800', fontSize: 13, color: '#ff8b00', marginLeft: 4 },
  rev: { marginLeft: 4, color: '#888', fontSize: 12 },
  right: { marginLeft: 18, justifyContent: 'center', alignItems: 'center' },
  hireBtn: {
    backgroundColor: '#0fbf7f',
    borderRadius: 22,
    paddingHorizontal: 15,
    paddingVertical: 9,
    elevation: 3,
  },
  hireText: { color: 'white', fontWeight: 'bold', fontSize: 15, letterSpacing: 0.7 },
  emptyBox: { paddingVertical: 40, alignItems: 'center' },
  emptyText: { color: '#6b7280', fontSize: 14, fontWeight: '600' },
});
