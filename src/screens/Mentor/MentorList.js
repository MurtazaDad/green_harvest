import React, { useEffect, useRef } from 'react';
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
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

const MENTORS = [
  {
    id: 'm1',
    name: 'Dr. Rakesh Kumar',
    specialty: 'Soil Health',
    emoji: '👨‍🔬',
    rating: 4.9,
    bio: 'Expert in soil fertility, 15+ years experience advising small farmers.',
    reviews: 53,
    language: 'Hindi, English',
  },
  {
    id: 'm2',
    name: 'Sunita Sharma',
    specialty: 'Organic Farming',
    emoji: '👩‍🌾',
    rating: 4.7,
    bio: 'Award-winning specialist in sustainable, organic practices.',
    reviews: 41,
    language: 'Hindi',
  },
  {
    id: 'm3',
    name: 'Amit Patel',
    specialty: 'Crop Marketing',
    emoji: '👨‍💼',
    rating: 4.8,
    bio: 'Crop sales, mandi/market strategy, 12 years in agri-business.',
    reviews: 64,
    language: 'Hindi, English',
  },
];

export default function MentorList() {
  const nav = useNavigation();
  const animRows = useRef(MENTORS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.stagger(
      180,
      animRows.map((anim) =>
        Animated.timing(anim, { toValue: 1, duration: 700, useNativeDriver: true })
      )
    ).start();
  }, []);

  const renderItem = ({ item, index }) => (
    <Animated.View
      style={{
        opacity: animRows[index],
        transform: [
          {
            translateY: animRows[index].interpolate({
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
          <Text style={styles.emoji}>{item.emoji}</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{String(item.name)}</Text>
          <Text style={styles.spec}>{String(item.specialty)}</Text>
          <Text numberOfLines={2} style={styles.bio}>
            {String(item.bio)}
          </Text>
          <View style={styles.ratingRow}>
            <Text style={styles.stars}>{'⭐'.repeat(Math.floor(item.rating))}</Text>
            <Text style={styles.ratingNum}> {item.rating}</Text>
            <Text style={styles.rev}> ({item.reviews} reviews)</Text>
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
      <FlatList
        data={MENTORS}
        renderItem={renderItem}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.listCont}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f7f8fa' },
  headerBox: { marginTop: 20, marginBottom: 10, alignItems: 'center', paddingHorizontal: 16 },
  title: { fontSize: 28, fontWeight: '900', color: '#24607a', marginBottom: 5 },
  desc: { color: '#555', fontSize: 15, textAlign: 'center', opacity: 0.86 },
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
  emoji: { fontSize: 38 },
  name: { fontWeight: '900', fontSize: 19, color: '#05445e', marginBottom: 1 },
  spec: { color: '#2196f3', fontWeight: '700', fontSize: 15, marginBottom: 2 },
  bio: { fontSize: 13, color: '#666', marginBottom: 5 },
  ratingRow: { flexDirection: 'row', alignItems: 'center' },
  stars: { fontSize: 14, color: '#f1d147', marginTop: -1 },
  ratingNum: { fontWeight: '800', fontSize: 15, color: '#ff8b00', marginLeft: 2 },
  rev: { marginLeft: 2, color: '#888', fontSize: 13 },
  right: { marginLeft: 18, justifyContent: 'center', alignItems: 'center' },
  hireBtn: {
    backgroundColor: '#0fbf7f',
    borderRadius: 22,
    paddingHorizontal: 15,
    paddingVertical: 9,
    elevation: 3,
  },
  hireText: { color: 'white', fontWeight: 'bold', fontSize: 15, letterSpacing: 0.7 },
});
