import React, { useEffect, useMemo, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  FlatList,
  ActivityIndicator,
  Dimensions,
  useWindowDimensions,
  Modal,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as userService from '../../services/userService';
import * as productService from '../../services/productService';
import { useCart } from '../../context/CartContext';

const { width } = Dimensions.get('window');

export default function SellerProfileView() {
  const navigation = useNavigation();
  const route = useRoute();
  const sellerId = route.params?.sellerId;

  const [loading, setLoading] = useState(true);
  const [seller, setSeller] = useState(null);
  const [products, setProducts] = useState([]);
  const [showAvatarPreview, setShowAvatarPreview] = useState(false);
  const { addToCart } = useCart();
  const { width: windowWidth } = useWindowDimensions();

  const productCardWidth = useMemo(() => {
    const totalHorizontalPadding = 32; // list padding
    const gap = 12; // gap between cards
    return (windowWidth - totalHorizontalPadding - gap) / 2;
  }, [windowWidth]);

  useEffect(() => {
    let isMounted = true;

    const fetchSellerData = async () => {
      if (!sellerId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const [sellerResponse, productsResponse] = await Promise.all([
          userService.getUserById(sellerId),
          productService.getSellerProducts(sellerId),
        ]);

        if (!isMounted) return;

        setSeller(sellerResponse || null);
        setProducts(productsResponse?.products || []);
      } catch (error) {
        if (!isMounted) return;
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: error.message || 'Failed to load seller details',
          position: 'top',
        });
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchSellerData();

    return () => {
      isMounted = false;
    };
  }, [sellerId]);

  const sellerName = seller?.name || 'Seller';
  const shopName = seller?.sellerProfile?.shopName || seller?.sellerProfile?.shop || 'Shop';
  const sellerLocation = seller?.sellerProfile?.location || 'N/A';
  const sellerAvatar = seller?.avatar || '';
  const sellerInitial = (sellerName || 'S').trim().charAt(0).toUpperCase();

  const headerTitle = useMemo(() => sellerName || 'Seller Profile', [sellerName]);

  const renderProduct = ({ item }) => {
    const productImage = (Array.isArray(item?.images) && item.images.length > 0 && item.images[0])
      || item?.image
      || item?.imageUrl
      || item?.imageUri
      || '';
    const hasImage = typeof productImage === 'string' && productImage.length > 1;
    const productName = item?.name || 'Product';
    const productPrice = item?.price || 0;
    const productUnit = item?.unit || 'unit';
    const productDesc = item?.description || item?.desc || '';

    return (
      <Pressable
        style={[styles.pcard, { width: productCardWidth }]}
        onPress={() => navigation.navigate('ProductDetail', { product: item })}
      >
        <View style={styles.pemojiBox}>
          {hasImage ? (
            <Image source={{ uri: productImage }} style={styles.productImage} />
          ) : (
            <Text style={styles.pemoji}>
              {item?.emoji || (typeof productImage === 'string' && productImage.length === 1 ? productImage : '🌾')}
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

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#289672" />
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
        <Text style={styles.headerTitle}>{headerTitle}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <FlatList
        data={products}
        keyExtractor={(item, index) => item?._id || item?.id || `${index}`}
        renderItem={renderProduct}
        contentContainerStyle={styles.listContent}
        numColumns={2}
        columnWrapperStyle={styles.productRow}
        ListHeaderComponent={(
          <View style={styles.profileCard}>
            <Pressable
              style={styles.avatarWrap}
              onPress={() => sellerAvatar && setShowAvatarPreview(true)}
              disabled={!sellerAvatar}
            >
              {sellerAvatar ? (
                <Image source={{ uri: sellerAvatar }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarInitial}>{sellerInitial}</Text>
              )}
            </Pressable>
            <Text style={styles.sellerName}>{sellerName}</Text>
            <Text style={styles.sellerShop}>{shopName}</Text>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Location</Text>
              <Text style={styles.detailValue}>{sellerLocation}</Text>
            </View>
            {!!seller?.phone && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Phone</Text>
                <Text style={styles.detailValue}>{seller.phone}</Text>
              </View>
            )}
            {!!seller?.email && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Email</Text>
                <Text style={styles.detailValue}>{seller.email}</Text>
              </View>
            )}

            <Text style={styles.sectionTitle}>Products</Text>
          </View>
        )}
        ListEmptyComponent={(
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>Is seller ne abhi tak koi product add nahi kiya.</Text>
          </View>
        )}
        showsVerticalScrollIndicator={false}
      />

      <Modal
        visible={showAvatarPreview}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAvatarPreview(false)}
      >
        <Pressable style={styles.previewBackdrop} onPress={() => setShowAvatarPreview(false)}>
          {sellerAvatar ? (
            <Image source={{ uri: sellerAvatar }} style={styles.previewImage} resizeMode="contain" />
          ) : (
            <Text style={styles.previewPlaceholder}>No Image</Text>
          )}
        </Pressable>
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
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  profileCard: {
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
  avatarWrap: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#e3f6ef',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  avatarInitial: {
    fontSize: 34,
    fontWeight: '700',
    color: '#145c3a',
  },
  sellerName: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
    color: '#145c3a',
  },
  sellerShop: {
    textAlign: 'center',
    fontSize: 14,
    color: '#4a6b58',
    marginTop: 4,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f1',
  },
  detailLabel: {
    color: '#6c757d',
    fontWeight: '600',
  },
  detailValue: {
    color: '#145c3a',
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1d3d2d',
    marginTop: 16,
    marginBottom: 4,
  },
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
  emptyBox: {
    padding: 16,
    alignItems: 'center',
  },
  emptyText: {
    color: '#6b7280',
    fontSize: 13,
  },
  previewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewPlaceholder: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
