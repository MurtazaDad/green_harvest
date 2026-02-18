import React, { useRef, useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Pressable,
  Alert,
  BackHandler,
  Animated,
  Dimensions,
  FlatList,
  Platform,
  useWindowDimensions,
  Image,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation, useFocusEffect, useRoute } from '@react-navigation/native';
import { useCallback } from 'react';
import FarmerProfile from './Profile';
import Cart from './Cart';
import Orders from './Orders';
import MentorList from '../Mentor/MentorList';
import { useCart } from '../../context/CartContext';
import { useOrder } from '../../context/OrderContext';

const { width } = Dimensions.get('window');

import * as productService from '../../services/productService';

const TABS = [
  { key: 'home', label: 'Home', icon: '🏡' },
  { key: 'mentors', label: 'Mentors', icon: '🧑‍🏫' },
  { key: 'cart', label: 'Cart', icon: '🛒' },
  { key: 'orders', label: 'Orders', icon: '📦' },
  { key: 'profile', label: 'Profile', icon: '👤' },
];

export default function FarmerDashboard() {
  const navigation = useNavigation();
  const route = useRoute();
  const [activeTab, setActiveTab] = useState('home');
  const [sliderIndex, setSliderIndex] = useState(0);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const { addToCart, totalItems } = useCart();
  const { orders, ordersByStatus } = useOrder();
  const { width: windowWidth } = useWindowDimensions();
  const lastFetchTime = useRef(0);
  const FETCH_COOLDOWN = 3000; // 3 seconds cooldown between fetches

  // Fetch products function
  const fetchProducts = useCallback(async (force = false) => {
    // Prevent too frequent API calls
    const now = Date.now();
    if (!force && now - lastFetchTime.current < FETCH_COOLDOWN) {
      return; // Skip if called too recently
    }
    lastFetchTime.current = now;
    
    try {
      setProductsLoading(true);
      console.log('🌾 Fetching products from API...');
      const response = await productService.getProducts({ status: 'active', limit: 50 });
      
      // Handle different response formats
      let fetchedProducts = [];
      if (Array.isArray(response)) {
        fetchedProducts = response;
      } else if (response?.products && Array.isArray(response.products)) {
        fetchedProducts = response.products;
      } else if (response?.data && Array.isArray(response.data)) {
        fetchedProducts = response.data;
      } else {
        fetchedProducts = [];
      }
      
      console.log('✅ Products fetched successfully:', fetchedProducts.length);
      setProducts(fetchedProducts);
      
      if (fetchedProducts.length === 0) {
        Toast.show({
          type: 'info',
          text1: 'No Products',
          text2: 'No products available at the moment',
          position: 'top',
        });
      }
    } catch (error) {
      console.error('❌ Error fetching products:', error);
      setProducts([]);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to fetch products. Please try again.',
        position: 'top',
      });
    } finally {
      setProductsLoading(false);
    }
  }, []);

  // Fetch products on initial mount
  useEffect(() => {
    fetchProducts(true);
  }, []);

  // Fetch products when home tab is active
  useEffect(() => {
    if (activeTab === 'home') {
      fetchProducts(true); // Force fetch on tab change
    }
  }, [activeTab, fetchProducts]);

  useEffect(() => {
    if (route.params?.initialTab) {
      setActiveTab(route.params.initialTab);
      navigation.setParams({ initialTab: undefined });
    }
  }, [route.params?.initialTab, navigation]);

  // Refetch products when screen comes into focus (e.g., after navigating back)
  // But only if enough time has passed since last fetch
  useFocusEffect(
    useCallback(() => {
      if (activeTab === 'home') {
        const now = Date.now();
        if (now - lastFetchTime.current > FETCH_COOLDOWN) {
          fetchProducts(false); // Don't force, respect cooldown
        }
      }
    }, [activeTab, fetchProducts])
  );

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (activeTab !== 'home') {
          setActiveTab('home');
          return true;
        }

        Alert.alert(
          'Close App',
          'Are you sure to close this app?',
          [
            { text: 'No', style: 'cancel' },
            { text: 'Yes', onPress: () => BackHandler.exitApp() },
          ],
          { cancelable: true },
        );
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [activeTab])
  );

  const sliderItems = [
    { id: '1', title: 'Fresh Produce Delivery', subtitle: 'Get 10% off on first order', emoji: '🌾', color: '#289672' },
    { id: '2', title: 'Bulk Orders Available', subtitle: 'Best prices for bulk purchases', emoji: '📦', color: '#ffc107' },
    { id: '3', title: 'Organic Farming', subtitle: '100% certified products', emoji: '🌱', color: '#28a745' },
  ];

  // Auto slide
  useEffect(() => {
    if (activeTab !== 'home') return;
    const timer = setInterval(() => {
      setSliderIndex(prev => (prev + 1) % sliderItems.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [activeTab]);

  const salesStats = useMemo(() => {
    const totalSales = orders.reduce((sum, order) => sum + order.total, 0);
    const avgOrder = orders.length ? totalSales / orders.length : 0;

    return {
      avgOrder,
      pending: ordersByStatus.pending.length,
      processing: ordersByStatus.processing.length,
      delivered: ordersByStatus.delivered.length,
    };
  }, [orders, ordersByStatus]);

  const sliderAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    sliderAnim.setValue(0.6);
    Animated.timing(sliderAnim, {
      toValue: 1,
      duration: 450,
      useNativeDriver: true,
    }).start();
  }, [sliderIndex]);

  const isSmallScreen = windowWidth < 360;
  const productCardWidth = useMemo(() => {
    const totalHorizontalPadding = 24; // padding on FlatList container
    const gap = 12; // gap between cards
    return (windowWidth - totalHorizontalPadding - gap) / 2;
  }, [windowWidth]);

  const bottomBarHeight = useMemo(() => (Platform.OS === 'ios' ? 92 : 78), []);

  // Animation refs for Sell/Buy
  const sellAnim = useRef(new Animated.Value(1)).current;
  const buyAnim = useRef(new Animated.Value(1)).current;
  // Animation refs for products - initialize with empty array
  const productAnimsRef = useRef([]);

  // Update animation array when products change
  useEffect(() => {
    if (products.length > productAnimsRef.current.length) {
      // Add new animations for additional products
      const newAnims = products.slice(productAnimsRef.current.length).map(() => new Animated.Value(0));
      productAnimsRef.current = [...productAnimsRef.current, ...newAnims];
    } else if (products.length < productAnimsRef.current.length) {
      // Trim animations if products array shrinks
      productAnimsRef.current = productAnimsRef.current.slice(0, products.length);
    }
  }, [products.length]);

  // Stagger product grid fade-in
  useEffect(() => {
    if (products.length > 0 && productAnimsRef.current.length >= products.length) {
      // Reset animations for new products
      productAnimsRef.current.forEach(anim => anim.setValue(0));
      Animated.stagger(
        90,
        productAnimsRef.current.slice(0, products.length).map(anim =>
          Animated.timing(anim, {
            toValue: 1,
            duration: 540,
            useNativeDriver: true,
          }),
        ),
      ).start();
    }
  }, [products]);

  // Animate touch feedback
  const animateIn = anim =>
    Animated.spring(anim, { toValue: 0.96, useNativeDriver: true }).start();
  const animateOut = anim =>
    Animated.spring(anim, { toValue: 1, useNativeDriver: true }).start();

  const renderProduct = ({ item, index }) => {
    const anim = productAnimsRef.current[index];
    const animatedStyle = anim
      ? {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [60, 0],
              }),
            },
          ],
        }
      : { opacity: 1 };

    return (
      <Animated.View
        style={[
          styles.productWrapper,
          {
            width: productCardWidth,
            ...animatedStyle,
        },
      ]}
    >
      <Pressable
        style={({ pressed }) => [styles.pcard, pressed && styles.pcardTouch]}
        onPress={() => navigation.navigate('ProductDetail', { product: item })}
      >
        <View style={styles.pemojiBox}>
          {(item.images && item.images.length > 0 && item.images[0]) || item.image || item.imageUrl ? (
            <Image
              source={{
                uri: (item.images && item.images.length > 0 && item.images[0]) || item.image || item.imageUrl,
              }}
              style={styles.productImage}
              resizeMode="cover"
            />
          ) : (
          <Text style={styles.pemoji}>
              {item.emoji || '🌾'}
          </Text>
          )}
        </View>
        <Text style={styles.pname} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.pdesc} numberOfLines={2}>
          {item.description || item.desc || ''}
        </Text>
        <View style={styles.priceRow}>
          <Text style={styles.pprice}>Rs {item.price}</Text>
          <Text style={styles.punit}>/{item.unit || 'kg'}</Text>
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
                text2: `${item.name} added to cart successfully!`,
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
              setActiveTab('cart');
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
    </Animated.View>
  );
  };

  const renderSlider = () => {
    const currentSlide = sliderItems[sliderIndex];
    return (
      <Animated.View
        style={[
          styles.sliderCard,
          { backgroundColor: currentSlide.color, opacity: sliderAnim },
        ]}
      >
        <Pressable onPress={() => setSliderIndex((sliderIndex + 1) % sliderItems.length)}>
          <View style={styles.sliderContent}>
            <Text style={styles.sliderEmoji}>{currentSlide.emoji}</Text>
            <View style={styles.sliderTextBlock}>
              <Text style={styles.sliderTitle}>{currentSlide.title}</Text>
              <Text style={styles.sliderSubtitle}>{currentSlide.subtitle}</Text>
            </View>
          </View>
        </Pressable>
        <View style={styles.sliderDots}>
          {sliderItems.map((_, idx) => (
            <View
              key={idx}
              style={[styles.sliderDot, idx === sliderIndex && styles.sliderDotActive]}
            />
          ))}
        </View>
      </Animated.View>
    );
  };

  const renderOrdersSummary = () => (
    <View style={styles.dashboardSection}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Orders Summary</Text>
        <Pressable onPress={() => setActiveTab('orders')}>
          <Text style={styles.viewAllText}>View all</Text>
        </Pressable>
      </View>
      <View style={styles.ordersRow}>
        <View style={[styles.orderStatCard, styles.orderPending]}>
          <Text style={styles.orderStatIcon}>⏳</Text>
          <Text style={styles.orderStatValue}>{salesStats.pending}</Text>
          <Text style={styles.orderStatLabel}>Pending</Text>
        </View>
        <View style={[styles.orderStatCard, styles.orderProcessing]}>
          <Text style={styles.orderStatIcon}>⚙️</Text>
          <Text style={styles.orderStatValue}>{salesStats.processing}</Text>
          <Text style={styles.orderStatLabel}>Processing</Text>
        </View>
        <View style={[styles.orderStatCard, styles.orderDelivered]}>
          <Text style={styles.orderStatIcon}>✅</Text>
          <Text style={styles.orderStatValue}>{salesStats.delivered}</Text>
          <Text style={styles.orderStatLabel}>Delivered</Text>
        </View>
      </View>
    </View>
  );


  const renderDashboardHeader = () => (
    <View style={styles.dashboardHeader}>
      {renderSlider()}
      {renderOrdersSummary()}
      <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>Featured Products</Text>
        <Pressable onPress={() => navigation.navigate('ProductList')}>
          <Text style={styles.viewAllText}>View all</Text>
        </Pressable>
      </View>
    </View>
  );

  const tabTitle = useMemo(() => {
    const found = TABS.find(tab => tab.key === activeTab);
    return found ? found.label : 'Home';
  }, [activeTab]);

  const renderActiveContent = () => {
    if (activeTab === 'home') {
      return (
        <FlatList
          data={products}
          keyExtractor={item => item._id || item.id}
          ListEmptyComponent={
            productsLoading ? (
              <View style={styles.emptyProducts}>
                <Text style={styles.emptyText}>Loading products...</Text>
              </View>
            ) : (
              <View style={styles.emptyProducts}>
                <Text style={styles.emptyText}>No products available</Text>
                <Pressable style={styles.refreshBtn} onPress={fetchProducts}>
                  <Text style={styles.refreshBtnText}>Refresh</Text>
                </Pressable>
              </View>
            )
          }
          renderItem={renderProduct}
          // keyExtractor={item => item._id || item.id}
          numColumns={2}
          columnWrapperStyle={styles.productRow}
          ListHeaderComponent={renderDashboardHeader}
          contentContainerStyle={styles.homeListContent}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
        />
      );
    }

    if (activeTab === 'profile') {
      return <FarmerProfile />;
    }

    if (activeTab === 'cart') {
      return <Cart />;
    }

    if (activeTab === 'orders') {
      return <Orders />;
    }

    if (activeTab === 'mentors') {
      return <MentorList />;
    }


    const tab = TABS.find(t => t.key === activeTab);
    return (
      <View style={styles.placeholderBox}>
        <Text style={styles.placeholderIcon}>{tab?.icon}</Text>
        <Text style={styles.placeholderTitle}>{tab?.label}</Text>
        <Text style={styles.placeholderSubtitle}>
          {tab?.label} content will be available soon.
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <View style={styles.headerBox}>
          <Text style={styles.dashTitle}>{tabTitle}</Text>
        </View>
        {renderActiveContent()}
      </View>
      <View style={[styles.tabBar, { height: bottomBarHeight }]}>
        {TABS.map(tab => {
          const isActive = tab.key === activeTab;
          return (
            <Pressable
              key={tab.key}
              style={({ pressed }) => [
                styles.tabButton,
                isActive && styles.tabButtonActive,
                pressed && styles.tabButtonPressed,
              ]}
              onPress={() => setActiveTab(tab.key)}
            >
              <View style={styles.tabIconContainer}>
                <Text style={[styles.tabIcon, isActive && styles.tabIconActive]}>
                  {tab.icon}
                </Text>
                {tab.key === 'cart' && totalItems > 0 && (
                  <View style={styles.cartBadge}>
                    <Text style={styles.cartBadgeText}>{totalItems}</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const pcardW = (width - 40) / 2;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f6fff8',
  },
  content: {
    flex: 1,
  },
  headerBox: {
    marginTop: 12,
    marginBottom: 0,
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  headerActions: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  dashTitle: {
    alignSelf: 'flex-start',
    fontSize: 19,
    fontWeight: 'bold',
    color: '#289672',
    marginVertical: 12,
    marginLeft: 5,
  },
  logoutChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#ffe4e6',
    alignSelf: 'flex-end',
    marginTop: 8,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#b91c1c',
  },
  card: {
    width: width * 0.41,
    height: 102,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#198754',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.09,
    shadowRadius: 10,
    backgroundColor: 'white',
    marginHorizontal: 4,
    marginVertical: 6,
    overflow: 'hidden',
  },
  sellCard: { backgroundColor: '#e3fafc' },
  buyCard: { backgroundColor: '#dcffe4' },
  pressableFill: {
    flex: 1,
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    fontSize: 38,
    marginBottom: 7,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#27745e',
    textAlign: 'center',
  },
  homeListContent: {
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  productRow: {
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  productGrid: {
    paddingBottom: 16,
    paddingTop: 10,
    paddingHorizontal: 7,
  },
  dashboardHeader: {
    paddingVertical: 10,
    gap: 16,
  },
  sliderCard: {
    borderRadius: 20,
    padding: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  sliderContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sliderEmoji: { fontSize: 60 },
  sliderTextBlock: { marginLeft: 18, flex: 1 },
  sliderTitle: { color: '#fff', fontSize: 20, fontWeight: '800', marginBottom: 6 },
  sliderSubtitle: { color: '#fff', fontSize: 14, opacity: 0.9 },
  sliderDots: { flexDirection: 'row', gap: 6, marginTop: 12, justifyContent: 'center' },
  sliderDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#ffffff55' },
  sliderDotActive: { width: 20, backgroundColor: '#fff' },
  dashboardSection: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    marginHorizontal: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#145c3a' },
  viewAllText: { color: '#289672', fontWeight: '600', fontSize: 13 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: {
    flex: 1,
    minWidth: '47%',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e0f2ec',
  },
  statIcon: { fontSize: 26, marginBottom: 6 },
  statValue: { fontSize: 18, fontWeight: '800', color: '#145c3a' },
  statLabel: { fontSize: 12, color: '#6c757d', fontWeight: '600' },
  ordersRow: { flexDirection: 'row', gap: 10 },
  orderStatCard: { flex: 1, borderRadius: 12, padding: 14 },
  orderPending: { backgroundColor: '#fff3cd' },
  orderProcessing: { backgroundColor: '#d1ecf1' },
  orderDelivered: { backgroundColor: '#d4edda' },
  orderStatIcon: { fontSize: 24, marginBottom: 6 },
  orderStatValue: { fontSize: 22, fontWeight: '800', color: '#145c3a' },
  orderStatLabel: { fontSize: 12, color: '#5c6b5f', fontWeight: '600' },
  customerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eff4f2',
  },
  customerAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#289672',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    position: 'relative',
  },
  customerAvatarText: { color: '#fff', fontWeight: '700', fontSize: 18 },
  onlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: '#28a745',
  },
  customerInfo: { flex: 1 },
  customerName: { fontSize: 15, fontWeight: '700', color: '#145c3a' },
  customerMessage: { fontSize: 12, color: '#6c757d' },
  customerBadge: {
    backgroundColor: '#d32f2f',
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  customerBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  notificationBadge: {
    backgroundColor: '#d32f2f',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  notificationBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  notificationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eff4f2',
  },
  notificationCardUnread: {
    backgroundColor: '#f0fffa',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  notificationIcon: { fontSize: 20, marginRight: 12 },
  notificationContent: { flex: 1 },
  notificationMessage: { fontSize: 13, fontWeight: '600', color: '#145c3a' },
  notificationTime: { fontSize: 11, color: '#6c757d' },
  pcard: {
    width: pcardW,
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
  pcardTouch: { opacity: 0.75, backgroundColor: '#e9ffe6' },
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
  tabBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#e4e4e4',
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 16,
    marginHorizontal: 4,
  },
  tabButtonActive: {
    backgroundColor: '#e3f6ef',
  },
  tabButtonPressed: {
    opacity: 0.8,
  },
  tabIconContainer: {
    position: 'relative',
  },
  tabIcon: {
    fontSize: 20,
  },
  tabIconActive: {
    color: '#289672',
  },
  cartBadge: {
    position: 'absolute',
    top: -6,
    right: -8,
    backgroundColor: '#d32f2f',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  emptyProducts: {
    paddingVertical: 40,
    alignItems: 'center',
    width: '100%',
  },
  emptyText: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 12,
  },
  refreshBtn: {
    backgroundColor: '#289672',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  refreshBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  tabLabel: {
    fontSize: 12,
    marginTop: 2,
    color: '#6c757d',
    fontWeight: '600',
  },
  tabLabelActive: {
    color: '#289672',
  },
  placeholderBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  placeholderIcon: {
    fontSize: 48,
    marginBottom: 20,
  },
  placeholderTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#289672',
    marginBottom: 4,
  },
  placeholderSubtitle: {
    fontSize: 14,
    color: '#555',
    textAlign: 'center',
  },
});
