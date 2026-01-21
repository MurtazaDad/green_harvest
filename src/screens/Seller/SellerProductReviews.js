import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Pressable,
  FlatList,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useReviews } from '../../context/ReviewContext';
import * as productService from '../../services/productService';
import * as reviewService from '../../services/reviewService';
import { useAuthContext } from '../../context/AuthContext';

export default function SellerProductReviews() {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useAuthContext();
  const { getProductReviews } = useReviews();
  const selectedProductId = route.params?.productId;
  const [selectedProduct, setSelectedProduct] = useState(selectedProductId || null);
  const [productFromPage, setProductFromPage] = useState(route.params?.product || null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const fromProductPage = !!selectedProductId;

  useEffect(() => {
    if (!fromProductPage) {
      fetchProducts();
      return;
    }

    if (!selectedProductId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadProduct = async () => {
      try {
        setLoading(true);
        if (!route.params?.product) {
          const product = await productService.getProduct(selectedProductId);
          if (!cancelled) {
            setProductFromPage(product);
          }
        }
        getProductReviews(selectedProductId, true);
      } catch (error) {
        console.error('Error loading product reviews:', error);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadProduct();

    return () => {
      cancelled = true;
    };
  }, [fromProductPage, selectedProductId, getProductReviews, route.params?.product]);

  useEffect(() => {
    if (selectedProduct) {
      getProductReviews(selectedProduct, true);
    }
  }, [selectedProduct, getProductReviews]);

  // Refresh reviews when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      if (selectedProduct) {
        getProductReviews(selectedProduct, true);
      } else if (!fromProductPage) {
        // Refresh all products' reviews when viewing all products
        products.forEach(product => {
          const productId = product._id || product.id;
          if (productId) {
            getProductReviews(productId, true);
          }
        });
      }
    }, [selectedProduct, getProductReviews, products, fromProductPage])
  );

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await productService.getSellerProducts(user?._id || user?.id);
      const fetchedProducts = response.products || response || [];
      setProducts(fetchedProducts);
    } catch (error) {
      console.error('Error fetching products:', error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const renderStars = (rating, size = 16) => {
    return (
      <View style={styles.starsContainer}>
        {[1, 2, 3, 4, 5].map(i => (
          <Text
            key={i}
            style={[
              styles.star,
              { fontSize: size },
              rating >= i ? styles.starFilled : styles.starEmpty,
            ]}
          >
            {rating >= i ? '★' : '☆'}
          </Text>
        ))}
      </View>
    );
  };

  const renderProductCard = ({ item }) => {
    const productId = item._id || item.id;
    const reviewData = getProductReviews(productId);
    const { rating, count } = reviewData;
    const productImage =
      (item.images && item.images.length > 0 && item.images[0]) ||
      item.image ||
      item.imageUrl ||
      null;

    return (
      <Pressable
        style={styles.productCard}
        onPress={() => {
          setSelectedProduct(productId);
          // Force refresh reviews for selected product
          getProductReviews(productId, true);
        }}
      >
        <View style={styles.productCardHeader}>
          <View style={styles.productIconBox}>
            {productImage ? (
              <Image source={{ uri: productImage }} style={styles.productIconImage} />
            ) : (
              <Text style={styles.productIcon}>{item.emoji || '🌾'}</Text>
            )}
          </View>
          <View style={styles.productInfo}>
            <Text style={styles.productName}>{item.name || 'Product'}</Text>
            <View style={styles.productRatingRow}>
              {renderStars(rating, 14)}
              <Text style={styles.ratingText}>
                {count > 0 ? `${rating.toFixed(1)} (${count})` : 'No ratings'}
              </Text>
            </View>
          </View>
          <Text style={styles.arrow}>›</Text>
        </View>
      </Pressable>
    );
  };

  const renderReviewItem = ({ item }) => {
    // Use farmerName and farmerAvatar from ReviewContext (new structure)
    // Fallback to farmerId object if old structure exists
    const farmerName = item.farmerName || item.farmerId?.name || 'Anonymous';
    const farmerAvatar = item.farmerAvatar || item.farmerId?.avatar || null;
    const farmerInitial = farmerName.charAt(0).toUpperCase();

    return (
      <View style={styles.reviewItem}>
        <View style={styles.reviewHeader}>
          <View style={styles.reviewHeaderLeft}>
            {farmerAvatar ? (
              <Image source={{ uri: farmerAvatar }} style={styles.reviewerAvatar} />
            ) : (
              <View style={styles.reviewerAvatarFallback}>
                <Text style={styles.reviewerAvatarText}>{farmerInitial}</Text>
              </View>
            )}
            <View style={styles.reviewerInfo}>
              <Text style={styles.reviewerName}>{farmerName}</Text>
              {renderStars(item.rating, 16)}
            </View>
          </View>
          <Text style={styles.reviewDate}>
            {new Date(item.createdAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            })}
          </Text>
        </View>
        {item.text ? (
          <Text style={styles.reviewText}>{item.text}</Text>
        ) : (
          <Text style={styles.reviewTextPlaceholder}>No comment provided</Text>
        )}
      </View>
    );
  };

  const renderProductReviews = () => {
    if (!selectedProduct) {
      return (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateIcon}>⭐</Text>
          <Text style={styles.emptyStateTitle}>Select a Product</Text>
          <Text style={styles.emptyStateText}>
            Tap on a product above to view its ratings and reviews
          </Text>
        </View>
      );
    }

    const product =
      products.find(p => (p._id || p.id) === selectedProduct) ||
      (fromProductPage && (productFromPage || route.params?.product));
    if (!product) {
      return (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>Product not found</Text>
        </View>
      );
    }

    const headerImage =
      (product.images && product.images.length > 0 && product.images[0]) ||
      product.image ||
      product.imageUrl ||
      null;

    // Force fetch reviews to ensure fresh data
    const reviewData = getProductReviews(selectedProduct, true);
    const { rating, count, reviews } = reviewData;

    return (
      <View style={styles.reviewsContainer}>
        <View style={styles.productHeader}>
          <View style={styles.productHeaderIcon}>
            {headerImage ? (
              <Image source={{ uri: headerImage }} style={styles.productHeaderImage} />
            ) : (
              <Text style={styles.productHeaderIconText}>{product.emoji || '🌾'}</Text>
            )}
          </View>
          <View style={styles.productHeaderInfo}>
            <Text style={styles.productHeaderName}>{product.name || 'Product'}</Text>
            <View style={styles.productHeaderRating}>
              {renderStars(rating, 20)}
              <Text style={styles.productHeaderRatingText}>
                {count > 0 ? `${rating.toFixed(1)} out of 5.0` : 'No ratings yet'}
              </Text>
            </View>
            <Text style={styles.productHeaderCount}>
              {count} {count === 1 ? 'review' : 'reviews'}
            </Text>
          </View>
        </View>

        {reviews.length === 0 ? (
          <View style={styles.noReviewsContainer}>
            <Text style={styles.noReviewsIcon}>💬</Text>
            <Text style={styles.noReviewsText}>No reviews yet for this product</Text>
            <Text style={styles.noReviewsSubtext}>
              Reviews will appear here once customers rate this product
            </Text>
          </View>
        ) : (
          <FlatList
            data={reviews}
            renderItem={renderReviewItem}
            keyExtractor={item => item.id}
            scrollEnabled={false}
            contentContainerStyle={styles.reviewsList}
          />
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Product Reviews</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.content}>
        {!fromProductPage && (
          <View style={styles.productsSection}>
            <Text style={styles.sectionTitle}>Your Products</Text>
            {loading ? (
              <View style={styles.center}>
                <ActivityIndicator size="large" color="#1b72ff" />
              </View>
            ) : (
              <FlatList
                data={products}
                renderItem={renderProductCard}
                keyExtractor={item => item._id || item.id}
                scrollEnabled={true}
                showsVerticalScrollIndicator={false}
                style={styles.productsList}
                contentContainerStyle={styles.productsListContent}
                ListEmptyComponent={
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyStateText}>No products found</Text>
                  </View>
                }
              />
            )}
          </View>
        )}

        <View style={fromProductPage ? styles.reviewsSectionFull : styles.reviewsSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Reviews & Ratings</Text>
            {selectedProduct && (
              <Pressable
                style={styles.refreshButton}
                onPress={() => getProductReviews(selectedProduct, true)}
              >
                <Text style={styles.refreshButtonText}>🔄 Refresh</Text>
              </Pressable>
            )}
          </View>
          <ScrollView
            style={styles.reviewsScroll}
            contentContainerStyle={styles.reviewsScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {renderProductReviews()}
          </ScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f7f9fb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e6e9ee',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f2f5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    fontSize: 20,
    color: '#1b365d',
    fontWeight: '700',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1b365d',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
  },
  productsSection: {
    width: '40%',
    borderRightWidth: 1,
    borderRightColor: '#e6e9ee',
    backgroundColor: '#fff',
  },
  reviewsSection: {
    flex: 1,
    backgroundColor: '#f7f9fb',
  },
  reviewsSectionFull: {
    flex: 1,
    backgroundColor: '#f7f9fb',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#f7f9fb',
    borderBottomWidth: 1,
    borderBottomColor: '#e6e9ee',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1b365d',
  },
  refreshButton: {
    backgroundColor: '#1b72ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  refreshButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  productsList: {
    flex: 1,
  },
  productsListContent: {
    paddingVertical: 8,
  },
  productCard: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f2f1',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  productCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  productIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#eef4ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    overflow: 'hidden',
  },
  productIcon: {
    fontSize: 24,
  },
  productIconImage: {
    width: 44,
    height: 44,
    borderRadius: 12,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1b365d',
    marginBottom: 4,
  },
  productRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingText: {
    fontSize: 12,
    color: '#6c7c89',
    fontWeight: '600',
  },
  arrow: {
    fontSize: 20,
    color: '#8995a4',
  },
  reviewsScroll: {
    flex: 1,
  },
  reviewsScrollContent: {
    padding: 16,
  },
  reviewsContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  productHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f2f1',
  },
  productHeaderIcon: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: '#eef4ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    overflow: 'hidden',
  },
  productHeaderIconText: {
    fontSize: 32,
  },
  productHeaderImage: {
    width: 60,
    height: 60,
    borderRadius: 16,
  },
  productHeaderInfo: {
    flex: 1,
  },
  productHeaderName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1b365d',
    marginBottom: 8,
  },
  productHeaderRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  productHeaderRatingText: {
    fontSize: 14,
    color: '#6c7c89',
    fontWeight: '600',
  },
  productHeaderCount: {
    fontSize: 13,
    color: '#8995a4',
  },
  reviewsList: {
    marginTop: 8,
  },
  reviewItem: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f2f1',
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  reviewHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reviewerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  reviewerAvatarFallback: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#dfe8ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewerAvatarText: {
    fontWeight: '700',
    color: '#1b365d',
  },
  reviewerInfo: {
    gap: 2,
  },
  reviewerName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1b365d',
  },
  reviewDate: {
    fontSize: 12,
    color: '#8995a4',
  },
  reviewText: {
    fontSize: 14,
    color: '#1b365d',
    lineHeight: 20,
  },
  reviewTextPlaceholder: {
    fontSize: 14,
    color: '#8995a4',
    fontStyle: 'italic',
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 2,
  },
  star: {
    color: '#ffc107',
  },
  starFilled: {
    color: '#ffc107',
  },
  starEmpty: {
    color: '#d7dde4',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyStateIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1b365d',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#6c7c89',
    textAlign: 'center',
  },
  noReviewsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  noReviewsIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  noReviewsText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1b365d',
    marginBottom: 6,
  },
  noReviewsSubtext: {
    fontSize: 13,
    color: '#6c7c89',
    textAlign: 'center',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
});

