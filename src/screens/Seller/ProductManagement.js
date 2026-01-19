import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  Animated,
  Pressable,
  Alert,
  useWindowDimensions,
  ActivityIndicator,
  Image,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useReviews } from '../../context/ReviewContext';
import * as productService from '../../services/productService';
import { useAuthContext } from '../../context/AuthContext';

const FILTERS = ['All', 'Active', 'Inactive', 'Low Stock'];

export default function ProductManagement() {
  const { width } = useWindowDimensions();
  const navigation = useNavigation();
  const { user } = useAuthContext();
  const { getProductReviews } = useReviews();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('All');
  const animRows = useRef([]).current;
  const fabAnim = useRef(new Animated.Value(1)).current;
  const lastFetchTime = useRef(0);
  const FETCH_COOLDOWN = 2000; // 2 seconds cooldown between fetches

  const fetchProducts = async () => {
    console.log('Fetching products with filter:', activeFilter, user?._id );
    if (!user?._id) {
      return; // Don't fetch if user is not available
    }
    
    try {
      setLoading(true);
      const response = await productService.getSellerProducts(user?._id, activeFilter);
      const fetchedProducts = response.products || [];
      console.log('Fetched products:', fetchedProducts.length);
      setProducts(fetchedProducts);
      // Reset animations for new products - ensure we have correct count
      
    } catch (error) {
      console.error('Error fetching products:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to load products',
        position: 'top',
      });
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch and refetch when filter changes

  // Refetch products when screen comes into focus (e.g., after adding/editing product)
  useFocusEffect( 
    useCallback(() => {
      if (user?._id) {
        console.log('Screen focused, refreshing products');
        fetchProducts();
      }
    }, [activeFilter])
  );

  useEffect(() => {
    if (products.length > 0 && animRows.length === products.length) {
      // Only animate if animations are initialized and valid
      const validAnims = animRows.filter(anim => anim && typeof anim.setValue === 'function');
      if (validAnims.length === products.length) {
        Animated.stagger(
          140,
          validAnims.map(anim =>
            Animated.timing(anim, {
              toValue: 1,
              duration: 650,
              useNativeDriver: true,
            }),
          ),
        ).start();
      }
    }
  }, [products.length, animRows.length]);

  // Filtering is now handled by backend, so we use products directly

  const handleAdd = () => {
    navigation.navigate('SellerProductForm', { mode: 'add' });
    // Reset last fetch time so products refresh when coming back
    lastFetchTime.current = 0;
  };

  const handleEdit = product => {
    navigation.navigate('SellerProductForm', { mode: 'edit', product });
    // Reset last fetch time so products refresh when coming back
    lastFetchTime.current = 0;
  };

  const handleDelete = async (product) => {
    Alert.alert('Delete Product', `Delete "${product.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const productId = product._id || product.id;
            console.log('Deleting product with ID:', productId);
            
            // Call API to delete product
            await productService.deleteProduct(productId);
            console.log('Product deleted successfully from backend');
            
            // Remove from local state
            setProducts(prev => prev.filter(p => (p._id || p.id) !== productId));
            
            // Refresh products list to ensure sync with backend
            fetchProducts();
            
            Toast.show({
              type: 'success',
              text1: 'Success',
              text2: 'Product deleted successfully',
              position: 'top',
            });
          } catch (error) {
            console.error('Error deleting product:', error);
            Toast.show({
              type: 'error',
              text1: 'Error',
              text2: error.message || 'Failed to delete product. Please try again.',
              position: 'top',
            });
          }
        },
      },
    ]);
  };

  const onFabIn = () =>
    Animated.spring(fabAnim, { toValue: 0.92, useNativeDriver: true }).start();
  const onFabOut = () => Animated.spring(fabAnim, { toValue: 1, useNativeDriver: true }).start();

  const renderItem = ({ item, index }) => {
    // Ensure animation value exists and is valid
    if (!animRows[index] || typeof animRows[index]?.setValue !== 'function') {
      animRows[index] = new Animated.Value(1);
    }
    const rowAnim = animRows[index];
    const productId = item._id || item.id;
    const reviewData = getProductReviews(productId);
    const avgRating = reviewData?.rating || 0;
    const ratingCount = reviewData?.count || 0;
    const filledStars = Math.round(avgRating || 0);
    const latestReview = reviewData?.reviews && reviewData.reviews[0];
    
    // Get actual status from backend - can be 'active', 'inactive', or 'out_of_stock'
    const productStatus = item.status || (item.isActive === false ? 'inactive' : 'active');
    const isActive = productStatus === 'active';

    // Safe interpolation - ensure rowAnim is valid
    const opacity = rowAnim || new Animated.Value(1);
    let translateY;
    try {
      translateY = rowAnim?.interpolate 
        ? rowAnim.interpolate({ inputRange: [0, 1], outputRange: [80, 0] })
        : new Animated.Value(0);
    } catch (e) {
      translateY = new Animated.Value(0);
    }

    return (
      <Animated.View
        style={{
          opacity: opacity,
          transform: [
            {
              translateY: translateY,
            },
          ],
        }}
      >
        <View style={[styles.card, !isActive && styles.cardInactive]}>
          <View style={styles.cardHeader}>
            <View style={styles.productBadge}>
              {(() => {
                // Get the first available image from images array or single image field
                const productImage = item.images && item.images.length > 0 
                  ? item.images[0] 
                  : item.image || item.imageUrl || item.imageUri || null;
                
                if (productImage) {
                  return (
                    <Image 
                      source={{ uri: productImage }} 
                      style={styles.productImage}
                      resizeMode="cover"
                    />
                  );
                }
                // If no image, show emoji only if explicitly provided
                if (item.emoji) {
                  return <Text style={styles.productIcon}>{item.emoji}</Text>;
                }
                // No image, no emoji - show empty placeholder
                return <View style={styles.productImagePlaceholder} />;
              })()}
            </View>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.productName}>{item.name || 'Product'}</Text>
              <Text style={styles.productMeta}>
                Rs {item.price || 0} • {item.stock || item.quantity || 0} units
              </Text>
              <View style={styles.ratingRow}>
                <View style={styles.ratingStars}>
                  {[1, 2, 3, 4, 5].map(i => (
                    <Text
                      key={i}
                      style={[
                        styles.star,
                        i <= filledStars && styles.starFilled,
                      ]}
                    >
                      {i <= filledStars ? '★' : '☆'}
                    </Text>
                  ))}
                </View>
                <Text style={styles.ratingText}>
                  {ratingCount > 0
                    ? `${avgRating.toFixed(1)} (${ratingCount} reviews)`
                    : 'No ratings yet'}
                </Text>
              </View>
              {latestReview && latestReview.text ? (
                <View style={styles.reviewPreview}>
                  <Text style={styles.reviewPreviewLabel}>Latest review</Text>
                  <Text style={styles.reviewPreviewText} numberOfLines={2}>
                    “{latestReview.text}”
                  </Text>
                </View>
              ) : null}
            </View>
            <View style={styles.statusPill}>
              <Text style={[
                styles.statusText, 
                productStatus === 'active' ? styles.statusOn : 
                productStatus === 'out_of_stock' ? styles.statusOutOfStock : 
                styles.statusOff
              ]}>
                {productStatus === 'active' ? 'Active' : 
                 productStatus === 'out_of_stock' ? 'Out of Stock' : 
                 'Inactive'}
              </Text>
            </View>
          </View>
          <View style={styles.cardActions}>
          <Pressable
              style={styles.reviewsActionButton}
              onPress={() => navigation.navigate('SellerProductReviews', { productId })}
            >
              <Text style={styles.reviewsActionText}>⭐ Reviews</Text>
            </Pressable>
            <Pressable style={styles.actionButton} onPress={() => handleEdit(item)}>
              <Text style={styles.actionText}>Edit</Text>
            </Pressable>
            <Pressable style={styles.deleteButton} onPress={() => handleDelete(item)}>
              <Text style={styles.deleteText}>Delete</Text>
            </Pressable>
          </View>
        </View>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Product Catalog</Text>
        </View>
        <Text style={styles.subtitle}>Monitor your listings, availability, and pricing</Text>
        <View style={styles.filterRow}>
          {FILTERS.map(filter => (
            <Pressable
              key={filter}
              onPress={() => setActiveFilter(filter)}
              style={[styles.filterChip, activeFilter === filter && styles.filterChipActive]}
            >
              <Text style={[styles.filterChipText, activeFilter === filter && styles.filterChipTextActive]}>
                {filter}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#1b72ff" />
          <Text style={styles.loadingText}>Loading products...</Text>
        </View>
      ) : (
        <FlatList
          data={products}
          renderItem={renderItem}
          keyExtractor={item => item._id || item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📦</Text>
              <Text style={styles.emptyText}>
                {activeFilter === 'All' 
                  ? 'No products found. Add your first product!' 
                  : `No products match "${activeFilter}" filter`}
              </Text>
              <Pressable style={styles.refreshBtn} onPress={fetchProducts}>
                <Text style={styles.refreshBtnText}>Refresh</Text>
              </Pressable>
            </View>
          }
        />
      )}
      <Animated.View style={[styles.fabContainer, { transform: [{ scale: fabAnim }] }]}>
        <Pressable
          style={({ pressed }) => [styles.fabButton, pressed && styles.fabPressed]}
          onPressIn={onFabIn}
          onPressOut={onFabOut}
          onPress={handleAdd}
        >
          <Text style={styles.fabIcon}>＋</Text>
          <Text style={styles.fabLabel}>Add Product</Text>
        </Pressable>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f9fbfc',
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 20,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: '#1b365d',
    flex: 1,
  },
  reviewsButton: {
    backgroundColor: '#1b72ff',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
  },
  reviewsButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  subtitle: {
    fontSize: 14,
    color: '#6c7c89',
    marginTop: 6,
    marginBottom: 16,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#d7dde4',
    backgroundColor: '#fff',
  },
  filterChipActive: {
    backgroundColor: '#1b72ff',
    borderColor: '#1b72ff',
  },
  filterChipText: {
    fontSize: 13,
    color: '#6c7c89',
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#fff',
  },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 140,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  cardInactive: {
    opacity: 0.85,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  productBadge: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: '#eef4ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productIcon: {
    fontSize: 28,
  },
  productImage: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: '#f0f0f0',
  },
  productImagePlaceholder: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: '#e5e5e5',
  },
  productName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1b365d',
  },
  productMeta: {
    fontSize: 13,
    color: '#6c7c89',
    marginTop: 2,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 6,
  },
  ratingStars: {
    flexDirection: 'row',
  },
  star: {
    fontSize: 14,
    color: '#d1d5db',
    marginRight: 1,
  },
  starFilled: {
    color: '#f59e0b',
  },
  ratingText: {
    fontSize: 11,
    color: '#6b7280',
  },
  reviewPreview: {
    marginTop: 4,
  },
  reviewPreviewLabel: {
    fontSize: 11,
    color: '#9ca3af',
    marginBottom: 2,
  },
  reviewPreviewText: {
    fontSize: 12,
    color: '#4b5563',
  },
  statusPill: {
    borderRadius: 14,
    backgroundColor: '#edf1f5',
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  statusOn: {
    color: '#2ecc71',
  },
  statusOff: {
    color: '#f39c12',
  },
  statusOutOfStock: {
    color: '#e74c3c',
  },
  cardActions: {
    flexDirection: 'row',
    marginTop: 14,
    gap: 8,
  },
  reviewsActionButton: {
    borderRadius: 12,
    backgroundColor: '#ffc107',
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  reviewsActionText: {
    color: '#1b365d',
    fontWeight: '700',
    fontSize: 12,
  },
  actionButton: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1b72ff',
    paddingVertical: 10,
    alignItems: 'center',
  },
  deleteButton: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ff6b6b',
    paddingVertical: 10,
    alignItems: 'center',
  },
  actionText: {
    color: '#1b72ff',
    fontWeight: '700',
  },
  deleteText: {
    color: '#ff6b6b',
    fontWeight: '700',
  },
  fabContainer: {
    position: 'absolute',
    right: 20,
    bottom: 30,
  },
  fabButton: {
    backgroundColor: '#1b72ff',
    borderRadius: 30,
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fabPressed: { opacity: 0.85 },
  fabIcon: { color: '#fff', fontSize: 24, fontWeight: '900' },
  fabLabel: { color: '#fff', fontWeight: '700' },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    color: '#6c7c89',
    fontSize: 14,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#6c7c89',
    marginBottom: 16,
  },
  refreshBtn: {
    backgroundColor: '#1b72ff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
  },
  refreshBtnText: {
    color: '#fff',
    fontWeight: '700',
  },
});
