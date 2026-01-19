import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  FlatList,
  Animated,
  Pressable,
  Dimensions,
  Alert,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

const DEMO_REVIEWS = [
  { id: '1', user: 'Priya', text: 'Great advice, solved my yield issue!', stars: 5 },
  { id: '2', user: 'Ram', text: 'Very knowledgeable and helpful in every step.', stars: 4 },
  { id: '3', user: 'Meena', text: 'Explained crop cycle in simple way. Thank you!', stars: 5 },
];

export default function MentorProfile() {
  const route = useRoute();
  const nav = useNavigation();
  const mentor = route.params || {};

  // ✅ Always use default safe values to avoid undefined text
  const name = String(mentor.name || 'Unknown Mentor');
  const emoji = mentor.emoji || '👤';
  const specialty = String(mentor.specialty || 'Agriculture Expert');
  const rating = Number(mentor.rating || 4.5);
  const language = String(mentor.language || 'Language: Hindi');
  const bio = String(mentor.bio || 'No bio available.');

  const buttonAnim = useRef(new Animated.Value(1)).current;

  const onHireIn = () =>
    Animated.spring(buttonAnim, { toValue: 0.95, useNativeDriver: true }).start();
  const onHireOut = () =>
    Animated.spring(buttonAnim, { toValue: 1, useNativeDriver: true }).start();

  const onHire = () => {
    Alert.alert('Mentor Hired!', `You have hired ${name} as your mentor.`);
    nav.goBack();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scrollCont} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.emojiRing}>
            <Text style={styles.emoji}>{emoji}</Text>
          </View>

          <Text style={styles.name}>{name}</Text>

          <View style={styles.specRow}>
            <Text style={styles.spec}>{specialty}</Text>
          </View>

          <View style={styles.ratingRow}>
            <Text style={styles.stars}>{'⭐'.repeat(Math.floor(rating))}</Text>
            <Text style={styles.ratingNum}> {rating.toFixed(1)}</Text>
            <Text style={styles.audit}> | {language}</Text>
          </View>

          <Text style={styles.bio}>{bio}</Text>
        </View>

        {/* Reviews */}
        <Text style={styles.revTitle}>Reviews:</Text>
        <FlatList
          data={DEMO_REVIEWS}
          keyExtractor={(r) => r.id}
          renderItem={({ item }) => (
            <View style={styles.revCard}>
              <Text style={styles.revUser}>{item.user}</Text>
              <Text style={styles.revStars}>{'⭐'.repeat(item.stars)}</Text>
              <Text style={styles.revText}>{item.text}</Text>
            </View>
          )}
          contentContainerStyle={styles.revsCont}
          scrollEnabled={false}
        />

        {/* Hire Button */}
        <Animated.View style={[styles.hireBox, { transform: [{ scale: buttonAnim }] }]}>
          <Pressable
            style={({ pressed }) => [styles.hireBtn, pressed && styles.hirePressed]}
            onPressIn={onHireIn}
            onPressOut={onHireOut}
            onPress={onHire}
          >
            <Text style={styles.hireLabel}>Hire Mentor</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f3fcfb',
  },
  scrollCont: {
    minHeight: 600,
    alignItems: 'center',
    paddingBottom: 40,
    paddingTop: 22,
  },
  card: {
    width: width * 0.9,
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 25,
    elevation: 6,
    shadowColor: '#077c71',
    shadowOpacity: 0.12,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 4 },
    padding: 25,
    marginBottom: 17,
  },
  emojiRing: {
    borderRadius: 42,
    width: 65,
    height: 65,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 11,
    backgroundColor: '#e2fff0',
  },
  emoji: { fontSize: 43 },
  name: { fontWeight: '900', fontSize: 24, color: '#11806a', marginBottom: 1, textAlign: 'center' },
  specRow: { marginVertical: 2, flexDirection: 'row', alignItems: 'center' },
  spec: { color: '#0fbf7f', fontWeight: '800', fontSize: 15, textAlign: 'center' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 3 },
  stars: { fontSize: 16, color: '#e7bb48', marginTop: 1 },
  ratingNum: { fontWeight: '700', fontSize: 16, color: '#1f3d36', marginLeft: 2 },
  audit: { marginLeft: 10, color: '#02967b', fontSize: 13 },
  bio: { color: '#666', fontSize: 15, marginTop: 6, marginBottom: 5, textAlign: 'center' },
  revTitle: {
    color: '#097a68',
    fontWeight: 'bold',
    fontSize: 17,
    marginTop: 4,
    marginBottom: 6,
    alignSelf: 'flex-start',
    marginLeft: 23,
  },
  revsCont: {
    marginBottom: 10,
    paddingHorizontal: 8,
  },
  revCard: {
    backgroundColor: '#d4fdeb',
    borderRadius: 14,
    marginBottom: 9,
    padding: 13,
    width: width * 0.87,
  },
  revUser: { fontWeight: '700', color: '#087f53', fontSize: 14 },
  revStars: { fontSize: 13, color: '#d9a421', letterSpacing: -1, marginBottom: 2 },
  revText: { color: '#333', fontSize: 13 },
  hireBox: { marginTop: 24, alignItems: 'center', justifyContent: 'center', width: '100%' },
  hireBtn: {
    backgroundColor: '#0fbf7f',
    borderRadius: 25,
    paddingHorizontal: 55,
    paddingVertical: 15,
    elevation: 6,
    marginTop: 6,
  },
  hireLabel: { color: 'white', fontWeight: '900', fontSize: 18, letterSpacing: 1 },
  hirePressed: { backgroundColor: '#16e6a1', opacity: 0.8 },
});
