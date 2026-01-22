import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  FlatList,
  Pressable,
  Dimensions,
  Image,
  TextInput,
  ActivityIndicator,
  Modal,
  Linking,
  Alert,
} from 'react-native';
import { useRoute } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import * as userService from '../../services/userService';
import { useAuthContext } from '../../context/AuthContext';

const { width } = Dimensions.get('window');

const DEMO_REVIEWS = [
  { id: '1', user: 'Priya', text: 'Great advice, solved my yield issue!', stars: 5 },
  { id: '2', user: 'Ram', text: 'Very knowledgeable and helpful in every step.', stars: 4 },
  { id: '3', user: 'Meena', text: 'Explained crop cycle in simple way. Thank you!', stars: 5 },
];

export default function MentorProfile() {
  const route = useRoute();
  const mentor = route.params || {};
  const mentorId = mentor._id || mentor.id;
  const { user } = useAuthContext();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [mentorData, setMentorData] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [selectedRating, setSelectedRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [editingReview, setEditingReview] = useState(false);
  const [showImage, setShowImage] = useState(false);
  const [showReviews, setShowReviews] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const detail = await userService.getMentorById(mentorId);
        const reviewData = await userService.getMentorReviews(mentorId);
        setMentorData(detail);
        setReviews(reviewData);
      } catch (error) {
        Toast.show({
          type: 'error',
          text1: 'Mentor Profile',
          text2: error.message || 'Failed to load mentor details.',
          position: 'top',
        });
      } finally {
        setLoading(false);
      }
    };

    if (mentorId) {
      loadData();
    }
  }, [mentorId]);

  const onSubmitReview = async () => {
    if (!selectedRating) {
      Toast.show({
        type: 'info',
        text1: 'Select Rating',
        text2: 'Please select stars before submitting.',
        position: 'top',
      });
      return;
    }

    try {
      setSubmitting(true);
      const response = await userService.submitMentorReview(mentorId, selectedRating, reviewText);
      const reviewData = await userService.getMentorReviews(mentorId);
      setReviews(reviewData);
      setMentorData((prev) => ({
        ...prev,
        mentorProfile: {
          ...(prev?.mentorProfile || {}),
          rating: Number(response.rating || prev?.mentorProfile?.rating || 0),
          ratingCount: Number(response.ratingCount || prev?.mentorProfile?.ratingCount || 0),
        },
      }));
      setSelectedRating(0);
      setReviewText('');
      setEditingReview(false);
      Toast.show({
        type: 'success',
        text1: editingReview ? 'Review Updated' : 'Review Submitted',
        text2: editingReview ? 'Your review has been updated.' : 'Thanks for your feedback!',
        position: 'top',
      });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Review Failed',
        text2: error.message || 'Could not submit review.',
        position: 'top',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditReview = (item) => {
    setSelectedRating(item.rating || 0);
    setReviewText(item.text || '');
    setEditingReview(true);
    setShowReviews(false);
  };

  const handleCancelEdit = () => {
    setSelectedRating(0);
    setReviewText('');
    setEditingReview(false);
  };

  const handleDeleteReview = () => {
    Alert.alert('Delete Review', 'Do you want to delete your review?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const response = await userService.deleteMentorReview(mentorId);
            const reviewData = await userService.getMentorReviews(mentorId);
            setReviews(reviewData);
            setMentorData((prev) => ({
              ...prev,
              mentorProfile: {
                ...(prev?.mentorProfile || {}),
                rating: Number(response.rating || prev?.mentorProfile?.rating || 0),
                ratingCount: Number(response.ratingCount || prev?.mentorProfile?.ratingCount || 0),
              },
            }));
            handleCancelEdit();
            Toast.show({
              type: 'success',
              text1: 'Review Deleted',
              text2: 'Your review has been deleted.',
              position: 'top',
            });
          } catch (error) {
            Toast.show({
              type: 'error',
              text1: 'Delete Failed',
              text2: error.message || 'Could not delete review.',
              position: 'top',
            });
          }
        },
      },
    ]);
  };

  const openDialer = () => {
    const phone = mentorData?.phone || '';
    if (!phone) {
      Toast.show({
        type: 'info',
        text1: 'Phone',
        text2: 'Mentor phone number not available.',
        position: 'top',
      });
      return;
    }
    Linking.openURL(`tel:${phone}`).catch(() =>
      Toast.show({
        type: 'error',
        text1: 'Phone',
        text2: 'Unable to open dialer.',
        position: 'top',
      })
    );
  };

  const openWhatsApp = async () => {
    const whatsapp = mentorData?.mentorProfile?.whatsapp || mentorData?.phone || '';
    if (!whatsapp) {
      Toast.show({
        type: 'info',
        text1: 'WhatsApp',
        text2: 'WhatsApp number not available.',
        position: 'top',
      });
      return;
    }
    const digits = String(whatsapp).replace(/\D/g, '');
    const appUrl = `whatsapp://send?phone=${digits}`;
    const webUrl = `https://wa.me/${digits}`;
    const canOpen = await Linking.canOpenURL(appUrl);
    Linking.openURL(canOpen ? appUrl : webUrl).catch(() =>
      Toast.show({
        type: 'error',
        text1: 'WhatsApp',
        text2: 'Unable to open WhatsApp.',
        position: 'top',
      })
    );
  };

  const displayName = String(mentorData?.name || mentor.name || 'Unknown Mentor');
  const displayPhoto = mentorData?.avatar;
  const serviceCategory =
    mentorData?.mentorProfile?.serviceCategory || mentor.specialty || 'Agriculture Services';
  const ratingValue = Number(mentorData?.mentorProfile?.rating || 0);
  const ratingCount = Number(mentorData?.mentorProfile?.ratingCount || 0);
  const location = mentorData?.mentorProfile?.location || 'Location not set';
  const description = mentorData?.mentorProfile?.bio || 'No description available.';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scrollCont} showsVerticalScrollIndicator={false}>
        {loading && (
          <View style={styles.loadingRow}>
            <ActivityIndicator color="#0fbf7f" />
            <Text style={styles.loadingText}>Loading mentor...</Text>
          </View>
        )}
        <View style={styles.card}>
          <Pressable style={styles.emojiRing} onPress={() => setShowImage(true)}>
            {displayPhoto ? (
              <Image source={{ uri: displayPhoto }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.emoji}>👤</Text>
            )}
          </Pressable>

          <Text style={styles.name}>{displayName}</Text>

          <View style={styles.specRow}>
            <Text style={styles.spec}>{serviceCategory}</Text>
          </View>

          <View style={styles.ratingRow}>
            <Text style={styles.stars}>{'⭐'.repeat(Math.floor(ratingValue))}</Text>
            <Text style={styles.ratingNum}> {ratingValue.toFixed(1)}</Text>
            <Text style={styles.audit}> | {ratingCount} reviews</Text>
          </View>

          <Text style={styles.locationText}>📍 {location}</Text>
          <Text style={styles.bio}>{description}</Text>

          <View style={styles.contactRow}>
            <Pressable
              style={({ pressed }) => [styles.phoneBtn, pressed && styles.btnPressed]}
              onPress={openDialer}
            >
              <Text style={styles.phoneText}>Phone</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.whatsBtn, pressed && styles.btnPressed]}
              onPress={openWhatsApp}
            >
              <Text style={styles.whatsText}>WhatsApp</Text>
            </Pressable>
          </View>
        </View>

        {/* Rate & Review */}
        <View style={styles.rateCard}>
          <Text style={styles.rateTitle}>Rate & Review</Text>
          {editingReview ? <Text style={styles.editHint}>Editing your review</Text> : null}
          <View style={styles.rateRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Pressable key={star} onPress={() => setSelectedRating(star)}>
                <Text style={[styles.rateStar, selectedRating >= star && styles.rateStarActive]}>
                  ★
                </Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            value={reviewText}
            onChangeText={setReviewText}
            placeholder="Write your review..."
            placeholderTextColor="#94a3b8"
            style={styles.reviewInput}
            multiline
          />
          <Pressable
            style={({ pressed }) => [
              styles.rateBtn,
              submitting && styles.rateBtnDisabled,
              pressed && styles.rateBtnPressed,
            ]}
            onPress={onSubmitReview}
            disabled={submitting}
          >
            <Text style={styles.rateBtnText}>
              {submitting ? 'Submitting...' : editingReview ? 'Update Review' : 'Submit Review'}
            </Text>
          </Pressable>
          {editingReview ? (
            <Pressable style={styles.cancelEditBtn} onPress={handleCancelEdit}>
              <Text style={styles.cancelEditText}>Cancel Edit</Text>
            </Pressable>
          ) : null}
        </View>

        <Pressable style={styles.reviewsLink} onPress={() => setShowReviews(true)}>
          <Text style={styles.reviewsLinkText}>View all reviews</Text>
        </Pressable>
      </ScrollView>

      <Modal visible={showImage} transparent animationType="fade" onRequestClose={() => setShowImage(false)}>
        <Pressable style={styles.previewBackdrop} onPress={() => setShowImage(false)}>
          {displayPhoto ? (
            <Image source={{ uri: displayPhoto }} style={styles.previewImage} resizeMode="contain" />
          ) : (
            <Text style={styles.previewPlaceholder}>No Image</Text>
          )}
        </Pressable>
      </Modal>

      <Modal
        visible={showReviews}
        transparent
        animationType="slide"
        onRequestClose={() => setShowReviews(false)}
      >
        <View style={styles.reviewsBackdrop}>
          <View style={styles.reviewsCard}>
            <View style={styles.reviewsHeader}>
              <Text style={styles.reviewsTitle}>All Reviews</Text>
              <Pressable onPress={() => setShowReviews(false)}>
                <Text style={styles.closeText}>Close</Text>
              </Pressable>
            </View>
            <FlatList
              data={reviews}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => {
                const isOwnReview = String(item.reviewerId || '') === String(user?._id || user?.id || '');
                return (
                  <View style={styles.reviewRow}>
                    <View style={styles.reviewAvatar}>
                      {item.reviewerAvatar ? (
                        <Image source={{ uri: item.reviewerAvatar }} style={styles.reviewAvatarImg} />
                      ) : (
                        <Text style={styles.reviewAvatarText}>👤</Text>
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.revUser}>{item.reviewerName}</Text>
                      <Text style={styles.revStars}>{'⭐'.repeat(item.rating)}</Text>
                      <Text style={styles.revText}>{item.text || 'No review text'}</Text>
                      {isOwnReview ? (
                        <View style={styles.reviewActionRow}>
                          <Pressable style={styles.reviewActionBtn} onPress={() => handleEditReview(item)}>
                            <Text style={styles.reviewActionText}>Edit</Text>
                          </Pressable>
                          <Pressable style={styles.reviewActionBtn} onPress={handleDeleteReview}>
                            <Text style={[styles.reviewActionText, styles.reviewActionDelete]}>Delete</Text>
                          </Pressable>
                        </View>
                      ) : null}
                    </View>
                  </View>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptyReviews}>
                  <Text style={styles.emptyText}>No reviews yet</Text>
                </View>
              }
              contentContainerStyle={styles.revsCont}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f3fcfb',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#e6fff5',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 12,
  },
  loadingText: { color: '#0f766e', fontWeight: '700' },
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
    overflow: 'hidden',
  },
  emoji: { fontSize: 43 },
  avatarImage: { width: '100%', height: '100%' },
  name: { fontWeight: '900', fontSize: 24, color: '#11806a', marginBottom: 1, textAlign: 'center' },
  specRow: { marginVertical: 2, flexDirection: 'row', alignItems: 'center' },
  spec: { color: '#0fbf7f', fontWeight: '800', fontSize: 15, textAlign: 'center' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 3 },
  stars: { fontSize: 16, color: '#e7bb48', marginTop: 1 },
  ratingNum: { fontWeight: '700', fontSize: 16, color: '#1f3d36', marginLeft: 2 },
  audit: { marginLeft: 10, color: '#02967b', fontSize: 13 },
  locationText: { marginTop: 6, color: '#64748b', fontWeight: '600' },
  bio: { color: '#666', fontSize: 15, marginTop: 6, marginBottom: 5, textAlign: 'center' },
  contactRow: { flexDirection: 'row', gap: 10, marginTop: 14, width: '100%' },
  phoneBtn: {
    flex: 1,
    backgroundColor: '#0f172a',
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: 'center',
  },
  whatsBtn: {
    flex: 1,
    backgroundColor: '#22c55e',
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: 'center',
  },
  phoneText: { color: '#fff', fontWeight: '800' },
  whatsText: { color: '#fff', fontWeight: '800' },
  btnPressed: { opacity: 0.85 },
  rateCard: {
    width: width * 0.9,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    elevation: 3,
    shadowColor: '#077c71',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  rateTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a', marginBottom: 10 },
  editHint: { fontSize: 12, color: '#64748b', marginBottom: 6 },
  rateRow: { flexDirection: 'row', gap: 6, marginBottom: 12 },
  rateStar: { fontSize: 28, color: '#cbd5e1' },
  rateStarActive: { color: '#f59e0b' },
  reviewInput: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    fontSize: 14,
    color: '#0f172a',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    minHeight: 90,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  rateBtn: {
    backgroundColor: '#0fbf7f',
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  rateBtnText: { color: '#fff', fontWeight: '800' },
  rateBtnPressed: { opacity: 0.85 },
  rateBtnDisabled: { opacity: 0.6 },
  cancelEditBtn: {
    marginTop: 8,
    borderRadius: 16,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#0fbf7f',
  },
  cancelEditText: { color: '#0f766e', fontWeight: '800' },
  reviewsLink: {
    marginTop: 4,
    backgroundColor: '#e0f2fe',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  reviewsLinkText: { color: '#075985', fontWeight: '800' },
  previewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  previewImage: { width: '100%', height: '100%' },
  previewPlaceholder: { color: '#fff', fontSize: 16, fontWeight: '700' },
  reviewsBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  reviewsCard: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 20,
  },
  reviewsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  reviewsTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  closeText: { color: '#0ea5e9', fontWeight: '800' },
  reviewRow: { flexDirection: 'row', gap: 10, paddingVertical: 12 },
  reviewAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e2fff0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  reviewAvatarImg: { width: 40, height: 40, borderRadius: 20 },
  reviewAvatarText: { fontSize: 18 },
  revUser: { fontWeight: '800', color: '#0f172a' },
  revStars: { fontSize: 12, color: '#f59e0b', marginTop: 2 },
  revText: { color: '#334155', fontSize: 13, marginTop: 4 },
  reviewActionRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  reviewActionBtn: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  reviewActionText: { fontWeight: '800', fontSize: 12, color: '#0f172a' },
  reviewActionDelete: { color: '#dc2626' },
  revsCont: { paddingVertical: 12 },
  emptyReviews: { paddingVertical: 20, alignItems: 'center' },
  emptyText: { color: '#64748b', fontWeight: '600' },
});
