import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, ActivityIndicator, Image } from 'react-native';
import Toast from 'react-native-toast-message';
import * as userService from '../../services/userService';

const buildSummary = (reviews) => {
  const total = reviews.length || 0;
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  const avg = total ? sum / total : 0;
  const counts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => r.rating === star).length,
  }));
  return { avg, total, counts };
};

export default function MentorReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadReviews = async () => {
      try {
        setLoading(true);
        const profile = await userService.getProfile();
        const mentorId = profile?._id;
        if (!mentorId) {
          throw new Error('Mentor profile not found.');
        }
        const data = await userService.getMentorReviews(mentorId);
        setReviews(data);
      } catch (error) {
        Toast.show({
          type: 'error',
          text1: 'Reviews',
          text2: error.message || 'Failed to load reviews.',
          position: 'top',
        });
      } finally {
        setLoading(false);
      }
    };

    loadReviews();
  }, []);

  const summary = useMemo(() => buildSummary(reviews), [reviews]);

  const formatDate = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString();
  };

  const renderItem = ({ item }) => (
    <View style={styles.reviewCard}>
      <View style={styles.reviewHeader}>
        <View style={styles.reviewAvatar}>
          {item.reviewerAvatar ? (
            <Image source={{ uri: item.reviewerAvatar }} style={styles.reviewAvatarImg} />
          ) : (
            <Text style={styles.reviewAvatarText}>👤</Text>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.reviewName}>{item.reviewerName || 'User'}</Text>
          <Text style={styles.reviewDate}>{formatDate(item.createdAt)}</Text>
        </View>
        <Text style={styles.reviewStars}>{'⭐'.repeat(item.rating)}</Text>
      </View>
      <Text style={styles.reviewText}>{item.text || 'No review text'}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={reviews}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator color="#24607a" />
              <Text style={styles.emptyText}>Loading reviews...</Text>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No reviews yet</Text>
            </View>
          )
        }
        ListHeaderComponent={
          <View style={styles.summaryCard}>
            <View style={styles.summaryTop}>
              <View>
                <Text style={styles.summaryTitle}>Overall Rating</Text>
                <Text style={styles.summaryStars}>
                  {'⭐'.repeat(Math.round(summary.avg || 0))}
                </Text>
              </View>
              <View style={styles.summaryScore}>
                <Text style={styles.summaryScoreText}>{summary.avg.toFixed(1)}</Text>
                <Text style={styles.summarySub}>{summary.total} reviews</Text>
              </View>
            </View>

            <View style={styles.breakdown}>
              {summary.counts.map((item) => (
                <View key={item.star} style={styles.breakdownRow}>
                  <Text style={styles.breakdownStar}>{item.star}★</Text>
                  <View style={styles.breakdownTrack}>
                    <View
                      style={[
                        styles.breakdownFill,
                        { width: summary.total ? `${(item.count / summary.total) * 100}%` : '0%' },
                      ]}
                    />
                  </View>
                  <Text style={styles.breakdownCount}>{item.count}</Text>
                </View>
              ))}
            </View>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f5fbff' },
  list: { padding: 14, paddingBottom: 120 },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#24607a',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  summaryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summaryTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  summaryStars: { marginTop: 6, fontSize: 16, color: '#f59e0b' },
  summaryScore: { alignItems: 'flex-end' },
  summaryScoreText: { fontSize: 28, fontWeight: '900', color: '#24607a' },
  summarySub: { marginTop: 2, fontSize: 12, color: '#64748b', fontWeight: '700' },
  breakdown: { marginTop: 14, gap: 8 },
  breakdownRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  breakdownStar: { width: 28, fontWeight: '800', color: '#0f172a' },
  breakdownTrack: {
    flex: 1,
    height: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 999,
    overflow: 'hidden',
  },
  breakdownFill: { height: 8, backgroundColor: '#38bdf8' },
  breakdownCount: { width: 26, textAlign: 'right', color: '#475569', fontWeight: '700' },
  reviewCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#24607a',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  reviewAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#e2fff0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewAvatarImg: { width: 36, height: 36, borderRadius: 18 },
  reviewAvatarText: { fontSize: 16 },
  reviewName: { fontWeight: '900', color: '#0f172a', fontSize: 15 },
  reviewDate: { marginTop: 2, color: '#64748b', fontSize: 12, fontWeight: '600' },
  reviewStars: { color: '#f59e0b', fontSize: 14 },
  reviewText: { marginTop: 8, color: '#334155', fontSize: 13, lineHeight: 18 },
  emptyBox: { paddingVertical: 30, alignItems: 'center' },
  emptyText: { marginTop: 8, color: '#64748b', fontWeight: '700' },
});
