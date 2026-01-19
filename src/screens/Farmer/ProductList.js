import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  Pressable,
  ActivityIndicator,
  Dimensions,
  Image,
  Platform,
  TextInput,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation } from '@react-navigation/native';
import * as productService from '../../services/productService';
import { useCart } from '../../context/CartContext';

const { width } = Dimensions.get('window');

export default function ProductList() {
  const navigation = useNavigation();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const { addToCart } = useCart();
  const { width: windowWidth } = useWindowDimensions();

  const productCardWidth = useMemo(() => {
    const totalHorizontalPadding = 32; // list padding
    const gap = 12; // gap between cards
    return (windowWidth - totalHorizontalPadding - gap) / 2;
  }, [windowWidth]);

  useEffect(() => {
    fetchProducts();
  }, []);

  const buildFilterParams = () => {
    const params = { status: 'active', limit: 200, sort: sortBy, order: sortOrder };
    if (searchQuery.trim()) params.search = searchQuery.trim();
    if (minPrice) params.minPrice = minPrice;
    if (maxPrice) params.maxPrice = maxPrice;
    return params;
  };

  const fetchProducts = async (overrideParams) => {
    try {
      setLoading(true);
      const params = overrideParams || buildFilterParams();
      const response = await productService.getProducts(params);
      const fetched = response.products || response || [];
      setProducts(fetched);
    } catch (error) {
      console.error('Error fetching products:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to load products',
        position: 'top',
      });
      setProducts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchProducts();
  };

  const handleApplyFilters = () => {
    fetchProducts();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('createdAt');
    setSortOrder('desc');
    fetchProducts({
      status: 'active',
      limit: 200,
      sort: 'createdAt',
      order: 'desc',
    });
  };

  const renderProduct = ({ item }) => {
    const productName = item.name || 'Unknown Product';
    const productPrice = item.price || 0;
    const productUnit = item.unit || 'unit';
    const productImage =
      (Array.isArray(item?.images) && item.images.length > 0 && item.images[0]) ||
      item.image ||
      item.imageUrl ||
      item.imageUri ||
      '';
    const hasImage = typeof productImage === 'string' && productImage.length > 1;
    const productDesc = item.description || item.desc || '';

    return (
      <Pressable
        style={[styles.pcard, { width: productCardWidth }]}
        onPress={() => navigation.navigate('ProductDetail', { product: item })}
      >
        <View style={styles.pemojiBox}>
          {hasImage ? (
            <Image source={{ uri: productImage }} style={styles.productImage} resizeMode="cover" />
          ) : (
            <Text style={styles.pemoji}>
              {item.emoji || (typeof productImage === 'string' && productImage.length === 1 ? productImage : '🌾')}
            </Text>
          )}
        </View>
        <Text style={styles.pname} numberOfLines={1}>
          {productName}
        </Text>
        <Text style={styles.pdesc} numberOfLines={2}>
          {productDesc}
        </Text>
        <View style={styles.priceRow}>
          <Text style={styles.pprice}>Rs {productPrice}</Text>
          <Text style={styles.punit}>/{productUnit}</Text>
        </View>
        <View style={styles.actionRow}>
          <Pressable
            style={styles.addBtn}
            onPress={async e => {
              e.stopPropagation();
              try {
                await addToCart(item, 1);
                Toast.show({
                  type: 'success',
                  text1: 'Added to Cart',
                  text2: `${productName} added to cart successfully!`,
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
                    text2: error.message || 'Failed to add item to cart',
                    position: 'top',
                  });
                }
              }
            }}
          >
            <Text style={styles.addBtnTxt}>Add to Cart</Text>
          </Pressable>
          <Pressable
            style={styles.buyBtn}
            onPress={async e => {
              e.stopPropagation();
              try {
                await addToCart(item, 1);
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
                    text2: error.message || 'Failed to add item to cart',
                    position: 'top',
                  });
                }
              }
            }}
          >
            <Text style={styles.buyBtnTxt}>Buy Now</Text>
          </Pressable>
        </View>
      </Pressable>
    );
  };

  if (loading && products.length === 0) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#289672" />
          <Text style={styles.loadingText}>Loading products...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>All Products</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.filtersContainer}>
        <View style={styles.searchRow}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search products..."
            placeholderTextColor="#94a3b8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleApplyFilters}
          />
        </View>
        <View style={styles.priceRowInputs}>
          <TextInput
            style={styles.priceInput}
            placeholder="Min price"
            placeholderTextColor="#94a3b8"
            keyboardType="numeric"
            value={minPrice}
            onChangeText={setMinPrice}
          />
          <TextInput
            style={styles.priceInput}
            placeholder="Max price"
            placeholderTextColor="#94a3b8"
            keyboardType="numeric"
            value={maxPrice}
            onChangeText={setMaxPrice}
          />
        </View>
        <View style={styles.filterRow}>
          <Text style={styles.filterLabel}>Sort</Text>
          <View style={styles.sortRow}>
            <Pressable
              onPress={() => {
                setSortBy('createdAt');
                setSortOrder('desc');
              }}
              style={[
                styles.sortChip,
                sortBy === 'createdAt' && sortOrder === 'desc' && styles.sortChipActive,
              ]}
            >
              <Text
                style={[
                  styles.sortChipText,
                  sortBy === 'createdAt' && sortOrder === 'desc' && styles.sortChipTextActive,
                ]}
              >
                Newest
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setSortBy('price');
                setSortOrder('asc');
              }}
              style={[
                styles.sortChip,
                sortBy === 'price' && sortOrder === 'asc' && styles.sortChipActive,
              ]}
            >
              <Text
                style={[
                  styles.sortChipText,
                  sortBy === 'price' && sortOrder === 'asc' && styles.sortChipTextActive,
                ]}
              >
                Price ↑
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setSortBy('price');
                setSortOrder('desc');
              }}
              style={[
                styles.sortChip,
                sortBy === 'price' && sortOrder === 'desc' && styles.sortChipActive,
              ]}
            >
              <Text
                style={[
                  styles.sortChipText,
                  sortBy === 'price' && sortOrder === 'desc' && styles.sortChipTextActive,
                ]}
              >
                Price ↓
              </Text>
            </Pressable>
          </View>
        </View>
        <View style={styles.filterActions}>
          <Pressable style={styles.clearBtn} onPress={handleClearFilters}>
            <Text style={styles.clearBtnText}>Clear</Text>
          </Pressable>
          <Pressable style={styles.applyBtn} onPress={handleApplyFilters}>
            <Text style={styles.applyBtnText}>Apply</Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={products}
        renderItem={renderProduct}
        keyExtractor={item => item._id || item.id}
        contentContainerStyle={styles.listContent}
        refreshing={refreshing}
        onRefresh={onRefresh}
        numColumns={2}
        columnWrapperStyle={styles.productRow}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📦</Text>
            <Text style={styles.emptyText}>No products available</Text>
            <Pressable style={styles.refreshBtn} onPress={fetchProducts}>
              <Text style={styles.refreshBtnText}>Refresh</Text>
            </Pressable>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f6fff8' },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#6c757d',
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e4e4e4',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: { fontSize: 20, color: '#289672' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#145c3a' },
  headerSpacer: { width: 40 },
  filtersContainer: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 12,
    marginHorizontal: 16,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    color: '#0f172a',
    marginRight: 8,
    backgroundColor: '#f8fafc',
  },
  applyBtn: {
    backgroundColor: '#289672',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  applyBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  priceRowInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  priceInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    color: '#0f172a',
    marginRight: 8,
    backgroundColor: '#f8fafc',
  },
  clearBtn: {
    borderWidth: 1,
    borderColor: '#cbd5f5',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
  },
  clearBtnText: { color: '#334155', fontWeight: '700', fontSize: 12 },
  filterRow: {
    marginBottom: 8,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 6,
  },
  sortRow: { flexDirection: 'row', gap: 8 },
  sortChip: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
  },
  sortChipActive: {
    backgroundColor: '#289672',
    borderColor: '#289672',
  },
  sortChipText: { color: '#334155', fontSize: 12, fontWeight: '600' },
  sortChipTextActive: { color: '#fff' },
  filterActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 6,
  },
  listContent: { padding: 16, paddingBottom: 32 },
  productRow: {
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  pcard: {
    width: (width - 40) / 2,
    margin: 5,
    minHeight: 200,
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 17,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#089672',
    shadowOpacity: 0.11,
    shadowRadius: 11,
    shadowOffset: { width: 0, height: 4 },
    marginBottom: 12,
  },
  pemojiBox: {
    width: 54,
    height: 54,
    borderRadius: 28,
    backgroundColor: '#e0ffe9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 5,
    overflow: 'hidden',
  },
  pemoji: { fontSize: 30 },
  productImage: {
    width: 54,
    height: 54,
    borderRadius: 28,
  },
  pname: {
    fontWeight: '800',
    fontSize: 16,
    color: '#006d38',
    marginBottom: 2,
    textAlign: 'center',
  },
  pdesc: { color: '#444', fontSize: 13, marginBottom: 5, textAlign: 'center' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 2 },
  pprice: { color: '#228c55', fontWeight: 'bold', fontSize: 15, marginRight: 4 },
  punit: { fontWeight: 'normal', color: '#888', fontSize: 12 },
  actionRow: {
    flexDirection: 'row',
    width: '100%',
    marginTop: 6,
  },
  addBtn: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 17,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 4,
    marginRight: 6,
    borderWidth: 1,
    borderColor: '#289672',
  },
  addBtnTxt: {
    color: '#289672',
    fontWeight: 'bold',
    fontSize: 13,
    textAlign: 'center',
  },
  buyBtn: {
    flex: 1,
    backgroundColor: '#289672',
    borderRadius: 17,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 4,
    marginLeft: 6,
  },
  buyBtnTxt: { color: 'white', fontWeight: 'bold', fontSize: 13, textAlign: 'center' },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: { fontSize: 64, marginBottom: 16 },
  emptyText: { fontSize: 16, color: '#6c757d', marginBottom: 16 },
  refreshBtn: {
    backgroundColor: '#289672',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
  },
  refreshBtnText: { color: '#fff', fontWeight: '700' },
});

