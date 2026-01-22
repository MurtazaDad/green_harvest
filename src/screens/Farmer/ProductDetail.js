import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, View, Text, StyleSheet, Pressable, ScrollView, TextInput, Image, Modal, Alert } from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useCart } from '../../context/CartContext';
import { useReviews } from '../../context/ReviewContext';
import { useAuthContext } from '../../context/AuthContext';
import * as productService from '../../services/productService';

export default function ProductDetail() {
  const navigation = useNavigation();
  const route = useRoute();
  const product = route.params?.product;
  const { addToCart } = useCart();
  const { user } = useAuthContext();
  const { addReview, updateReview, deleteReview, getProductReviews } = useReviews();

  const [selectedRating, setSelectedRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [productDetail, setProductDetail] = useState(product || null);
  const [showImagePreview, setShowImagePreview] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchProduct = async () => {
      const productId = product?._id || product?.id;
      if (!productId) return;

      try {
        const latest = await productService.getProduct(productId);
        if (isMounted && latest) {
          setProductDetail(prev => ({ ...(prev || {}), ...latest }));
        }
      } catch (error) {
        // Silent fail - fallback to passed product data
      }
    };

    fetchProduct();

    return () => {
      isMounted = false;
    };
  }, [product?._id, product?.id]);

  // Force fetch reviews when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      const productId = productDetail?._id || product?._id || product?.id;
      if (productId) {
        getProductReviews(productId, true); // Force fetch
      }
    }, [getProductReviews, productDetail?._id, product?._id, product?.id])
  );

  const reviewData = useMemo(
    () => {
      const productId = productDetail?._id || product?._id || product?.id;
      if (!productId) return { rating: 0, count: 0, reviews: [] };
      return getProductReviews(productId);
    },
    [getProductReviews, productDetail, product],
  );

  const avgRating = reviewData.rating || 0;
  const ratingCount = reviewData.count || 0;
  const productData = productDetail || product;
  const productImage = (Array.isArray(productData?.images) && productData.images.length > 0 && productData.images[0])
    || productData?.image
    || productData?.imageUrl
    || productData?.imageUri
    || '';
  const hasImage = typeof productImage === 'string' && productImage.length > 1;
  const sellerInfo = productData?.sellerId && typeof productData.sellerId === 'object' ? productData.sellerId : {};
  const sellerId = sellerInfo?._id || productData?.sellerId || productData?.createdBy || '';
  const sellerName = sellerInfo?.name || 'Seller';
  const sellerAvatar = sellerInfo?.avatar || '';
  const sellerShopName = sellerInfo?.sellerProfile?.shopName || sellerInfo?.sellerProfile?.shop || 'Shop';
  const sellerLocation = sellerInfo?.sellerProfile?.location || 'N/A';
  const sellerInitial = (sellerName || 'S').trim().charAt(0).toUpperCase();

  const handleAddToCart = async () => {
    if (!productData) return;
    try {
      await addToCart(productData, 1);
      Toast.show({
        type: 'success',
        text1: 'Added to Cart',
        text2: `${productData.name || 'Product'} added to cart successfully!`,
        position: 'top',
      });
    } catch (error) {
      if (error.message === 'DIFFERENT_SELLER') {
        Toast.show({
          type: 'error',
          text1: 'Different Seller',
          text2: 'Please complete your previous order first before adding items from another seller.',
          position: 'top',
        });
      } else {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to add to cart',
        position: 'top',
      });
      }
    }
  };

  const handleBuyNow = async () => {
    if (!productData) return;
    try {
      await addToCart(productData, 1);
      navigation.navigate('FarmerDashboard', { initialTab: 'cart' });
    } catch (error) {
      if (error.message === 'DIFFERENT_SELLER') {
        Toast.show({
          type: 'error',
          text1: 'Different Seller',
          text2: 'Please complete your previous order first before adding items from another seller.',
          position: 'top',
        });
      } else {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: error.message || 'Failed to add to cart',
          position: 'top',
        });
      }
    }
  };

  const handleSubmitReview = async () => {
    if (!productData) return;
    if (!selectedRating) {
      Toast.show({
        type: 'error',
        text1: 'Rating required',
        text2: 'Please select a star rating before submitting.',
        position: 'top',
      });
      return;
    }

    try {
      const productId = productData._id || productData.id;
      if (editingReviewId) {
        await updateReview(editingReviewId, productId, selectedRating, reviewText);
        Toast.show({
          type: 'success',
          text1: 'Updated',
          text2: 'Your review has been updated.',
          position: 'top',
        });
      } else {
        await addReview(productId, selectedRating, reviewText);
        Toast.show({
          type: 'success',
          text1: 'Thank you!',
          text2: 'Your rating & review has been added.',
          position: 'top',
        });
      }
      setSelectedRating(0);
      setReviewText('');
      setEditingReviewId(null);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to submit review',
        position: 'top',
      });
    }
  };

  const handleEditReview = (item) => {
    setSelectedRating(item.rating || 0);
    setReviewText(item.text || '');
    setEditingReviewId(item.id);
  };

  const handleCancelEdit = () => {
    setSelectedRating(0);
    setReviewText('');
    setEditingReviewId(null);
  };

  const handleDeleteReview = (reviewId) => {
    if (!productData) return;
    Alert.alert('Delete Review', 'Are you sure you want to delete your review?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const productId = productData._id || productData.id;
            await deleteReview(reviewId, productId);
            if (editingReviewId === reviewId) {
              handleCancelEdit();
            }
            Toast.show({
              type: 'success',
              text1: 'Deleted',
              text2: 'Your review has been deleted.',
              position: 'top',
            });
          } catch (error) {
            Toast.show({
              type: 'error',
              text1: 'Error',
              text2: error.message || 'Failed to delete review',
              position: 'top',
            });
          }
        },
      },
    ]);
  };

  const renderStars = (value, size = 18) => {
    const filled = Math.round(value || 0);
    return (
      <View style={styles.starRow}>
        {[1, 2, 3, 4, 5].map(i => (
          <Text key={i} style={[styles.star, { fontSize: size }]}>
            {i <= filled ? '★' : '☆'}
          </Text>
        ))}
      </View>
    );
  };

  if (!productData) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.emptyText}>Product details unavailable.</Text>
          <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.headerBtnText}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Product Detail</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Pressable
            style={styles.emojiBadge}
            onPress={() => hasImage && setShowImagePreview(true)}
            disabled={!hasImage}
          >
            {hasImage ? (
              <Image source={{ uri: productImage }} style={styles.heroImage} />
            ) : (
            <Text style={styles.emoji}>
                {productData.emoji || (typeof productImage === 'string' && productImage.length === 1 ? productImage : '🌾')}
            </Text>
            )}
          </Pressable>
          <Text style={styles.name}>{productData.name || 'Product'}</Text>
          <Text style={styles.price}>
            Rs {productData.price || 0}
            <Text style={styles.unit}> / {productData.unit || 'unit'}</Text>
          </Text>

          <View style={styles.ratingSummary}>
            {renderStars(avgRating, 20)}
            <Text style={styles.ratingText}>
              {ratingCount > 0 ? `${avgRating.toFixed(1)} (${ratingCount} reviews)` : 'No ratings yet'}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.desc}>
            {productData.description || productData.desc || 'No description available.'}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Seller</Text>
          <Pressable
            style={styles.sellerRow}
            onPress={() => sellerId && navigation.navigate('SellerProfileView', { sellerId })}
            disabled={!sellerId}
          >
            <View style={styles.sellerAvatar}>
              {sellerAvatar ? (
                <Image source={{ uri: sellerAvatar }} style={styles.sellerAvatarImage} />
              ) : (
                <Text style={styles.sellerInitial}>{sellerInitial}</Text>
              )}
            </View>
            <View style={styles.sellerMeta}>
              <Text style={styles.sellerName}>{sellerName}</Text>
              <Text style={styles.sellerSub}>{sellerShopName}</Text>
              <Text style={styles.sellerSub}>{sellerLocation}</Text>
            </View>
            <Text style={styles.sellerChevron}>›</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Availability</Text>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Stock Status</Text>
            <Text style={styles.rowValue}>In Stock</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Delivery ETA</Text>
            <Text style={styles.rowValue}>2 - 3 days</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Rate & Review</Text>
          {editingReviewId ? (
            <Text style={styles.editHint}>Editing your review</Text>
          ) : null}

          <Text style={styles.subLabel}>Your Rating</Text>
          <View style={styles.interactiveStars}>
            {[1, 2, 3, 4, 5].map(i => (
              <Pressable key={i} onPress={() => setSelectedRating(i)}>
                <Text
                  style={[
                    styles.star,
                    styles.starSelectable,
                    selectedRating >= i && styles.starSelected,
                  ]}
                >
                  {selectedRating >= i ? '★' : '☆'}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.subLabel}>Your Review (optional)</Text>
          <TextInput
            style={styles.reviewInput}
            multiline
            placeholder="Apna feedback likhen..."
            value={reviewText}
            onChangeText={setReviewText}
          />

          <Pressable style={[styles.actionBtn, styles.primaryBtn]} onPress={handleSubmitReview}>
            <Text style={styles.actionText}>{editingReviewId ? 'Update Review' : 'Submit Review'}</Text>
          </Pressable>
          {editingReviewId ? (
            <Pressable style={[styles.actionBtn, styles.secondaryBtn]} onPress={handleCancelEdit}>
              <Text style={[styles.actionText, styles.secondaryText]}>Cancel Edit</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Customer Reviews</Text>
          {reviewData.reviews.length === 0 ? (
            <Text style={styles.emptyReviews}>No reviews yet.</Text>
          ) : (
            reviewData.reviews.map(item => {
              const reviewerName = item.farmerName || 'Anonymous';
              const reviewerAvatar = item.farmerAvatar || null;
              const reviewerInitial = reviewerName.charAt(0).toUpperCase();
              const isOwnReview = String(item.farmerId || '') === String(user?._id || user?.id || '');

              return (
                <View key={item.id} style={styles.reviewCard}>
                  <View style={styles.reviewerInfo}>
                    <View style={styles.reviewerAvatar}>
                      {reviewerAvatar ? (
                        <Image source={{ uri: reviewerAvatar }} style={styles.reviewerAvatarImage} />
                      ) : (
                        <Text style={styles.reviewerInitial}>{reviewerInitial}</Text>
                      )}
                    </View>
                    <View style={styles.reviewerMeta}>
                      <Text style={styles.reviewerName}>{reviewerName}</Text>
                      <View style={styles.reviewHeader}>
                        {renderStars(item.rating, 14)}
                        <Text style={styles.reviewDate}>
                          {new Date(item.createdAt).toLocaleDateString()}
                        </Text>
                      </View>
                    </View>
                  </View>
                  {item.text ? <Text style={styles.reviewBody}>{item.text}</Text> : null}
                  {isOwnReview ? (
                    <View style={styles.reviewActions}>
                      <Pressable style={styles.reviewActionBtn} onPress={() => handleEditReview(item)}>
                        <Text style={styles.reviewActionText}>Edit</Text>
                      </Pressable>
                      <Pressable style={styles.reviewActionBtn} onPress={() => handleDeleteReview(item.id)}>
                        <Text style={[styles.reviewActionText, styles.reviewActionDelete]}>Delete</Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              );
            })
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Actions</Text>
          <Pressable style={[styles.actionBtn, styles.primaryBtn]} onPress={handleAddToCart}>
            <Text style={styles.actionText}>Add to Cart</Text>
          </Pressable>
          <Pressable style={[styles.actionBtn, styles.secondaryBtn]} onPress={handleBuyNow}>
            <Text style={[styles.actionText, styles.secondaryText]}>Buy Now</Text>
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        visible={showImagePreview}
        transparent
        animationType="fade"
        onRequestClose={() => setShowImagePreview(false)}
      >
        <View style={styles.previewBackdrop}>
          <Pressable style={styles.previewClose} onPress={() => setShowImagePreview(false)}>
            <Text style={styles.previewCloseText}>✕</Text>
          </Pressable>
          <Image source={{ uri: productImage }} style={styles.previewImage} resizeMode="contain" />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f6fff8',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  headerBtnText: {
    fontSize: 20,
    color: '#289672',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#123c2b',
  },
  headerSpacer: {
    width: 40,
    height: 40,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  hero: {
    alignItems: 'center',
    backgroundColor: '#e3f6ef',
    borderRadius: 24,
    paddingVertical: 30,
    paddingHorizontal: 20,
    marginBottom: 18,
  },
  emojiBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    overflow: 'hidden',
  },
  emoji: {
    fontSize: 42,
  },
  heroImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  name: {
    fontSize: 24,
    fontWeight: '800',
    color: '#145c3a',
    marginBottom: 6,
  },
  price: {
    fontSize: 20,
    fontWeight: '700',
    color: '#289672',
  },
  unit: {
    fontSize: 14,
    color: '#4a6b58',
    fontWeight: '500',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1d3d2d',
    marginBottom: 8,
  },
  desc: {
    color: '#4a4a4a',
    lineHeight: 20,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f1',
  },
  rowLabel: {
    color: '#6c757d',
    fontWeight: '600',
  },
  rowValue: {
    color: '#145c3a',
    fontWeight: '700',
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sellerAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#e3f6ef',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    overflow: 'hidden',
  },
  sellerAvatarImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  sellerInitial: {
    fontSize: 22,
    fontWeight: '700',
    color: '#145c3a',
  },
  sellerMeta: {
    flex: 1,
  },
  sellerName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#145c3a',
  },
  sellerSub: {
    fontSize: 12,
    color: '#4a6b58',
    marginTop: 2,
  },
  sellerChevron: {
    fontSize: 18,
    color: '#9ca3af',
    marginLeft: 8,
  },
  actionBtn: {
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  primaryBtn: {
    backgroundColor: '#289672',
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: '#289672',
    backgroundColor: 'transparent',
  },
  actionText: {
    fontWeight: '700',
    color: '#fff',
  },
  secondaryText: {
    color: '#289672',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 12,
  },
  backBtn: {
    backgroundColor: '#289672',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 16,
  },
  backBtnText: {
    color: '#fff',
    fontWeight: '600',
  },
  ratingSummary: {
    marginTop: 10,
    alignItems: 'center',
  },
  ratingText: {
    marginTop: 4,
    fontSize: 13,
    color: '#375a49',
  },
  starRow: {
    flexDirection: 'row',
  },
  star: {
    color: '#fbbf24',
    marginHorizontal: 1,
  },
  interactiveStars: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  starSelectable: {
    fontSize: 24,
    paddingHorizontal: 4,
  },
  starSelected: {
    color: '#f59e0b',
  },
  subLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4b5563',
    marginBottom: 4,
    marginTop: 6,
  },
  reviewInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 70,
    textAlignVertical: 'top',
    marginBottom: 10,
    color: '#000',
  },
  editHint: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 6,
  },
  emptyReviews: {
    fontSize: 13,
    color: '#6b7280',
  },
  reviewCard: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f1',
    marginBottom: 8,
  },
  reviewerInfo: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  reviewerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#e3f6ef',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    overflow: 'hidden',
  },
  reviewerAvatarImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  reviewerInitial: {
    fontSize: 18,
    fontWeight: '700',
    color: '#145c3a',
  },
  reviewerMeta: {
    flex: 1,
  },
  reviewerName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#145c3a',
    marginBottom: 4,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reviewDate: {
    fontSize: 11,
    color: '#9ca3af',
    marginLeft: 4,
  },
  reviewBody: {
    fontSize: 13,
    color: '#374151',
    lineHeight: 18,
    marginTop: 4,
  },
  reviewActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  reviewActionBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  reviewActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
  },
  reviewActionDelete: {
    color: '#dc2626',
  },
  previewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: '92%',
    height: '80%',
  },
  previewClose: {
    position: 'absolute',
    top: 28,
    right: 20,
    zIndex: 2,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 18,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewCloseText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
});


