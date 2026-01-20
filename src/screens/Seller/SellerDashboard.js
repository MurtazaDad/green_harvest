import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Pressable,
  Alert,
  BackHandler,
  Animated,
  Dimensions,
  Platform,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useOrder } from '../../context/OrderContext';
import { useAuthContext } from '../../context/AuthContext';
import * as sellerService from '../../services/sellerService';
import * as productService from '../../services/productService';
import SellerOrders from './SellerOrders';
import ProductManagement from './ProductManagement';
import SellerProfile from './SellerProfile';
import MentorList from '../Mentor/MentorList';

const SELLER_TABS = [
  { key: 'dashboard', label: 'Home', icon: '📊' },
  { key: 'mentors', label: 'Mentors', icon: '🧑‍🏫' },
  { key: 'products', label: 'Products', icon: '📦' },
  { key: 'orders', label: 'Orders', icon: '🧾' },
  { key: 'profile', label: 'Profile', icon: '👤' },
];

const QUICK_ACTIONS = [
  { id: 'manage', label: 'Manage Products', icon: '📦', color: '#e6f2fe', route: 'ProductManagement', info: 'Update catalog' },
  { id: 'orders', label: 'View Orders', icon: '🧾', color: '#fff1f0', info: 'View all orders' },
];

const formatCompact = value => {
  const num = Number(value || 0);
  const abs = Math.abs(num);
  if (abs >= 1_000_000) {
    const formatted = (num / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1);
    return `${formatted}M`;
  }
  if (abs >= 1_000) {
    const formatted = (num / 1_000).toFixed(abs >= 100_000 ? 0 : 1);
    return `${formatted}K`;
  }
  return `${Math.round(num)}`;
};

// INVENTORY_ALERTS will be fetched dynamically

const sliderItems = [
  { id: '1', emoji: '🚀', title: 'Boost weekend sales', subtitle: 'Offer FEST10 to launch a festive promo', color: '#ffede2' },
  { id: '2', emoji: '📈', title: 'Track payouts', subtitle: 'Detailed remittance report ready', color: '#e2f3ff' },
  { id: '3', emoji: '🤝', title: 'Wholesale deal', subtitle: 'BigMart wants 80kg wheat/week', color: '#e9fbe7' },
];

export default function SellerDashboard() {
  const navigation = useNavigation();
  const { orders, ordersByStatus } = useOrder();
  const { user } = useAuthContext();
  const { width } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardStats, setDashboardStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [inventoryAlerts, setInventoryAlerts] = useState([]);
  const sliderAnim = useRef(new Animated.Value(1)).current;
  const [sliderIndex, setSliderIndex] = useState(0);

  useEffect(() => {
    if (activeTab === 'dashboard') {
      fetchDashboardStats();
      fetchInventoryAlerts();
    }
  }, [activeTab, user?._id]);

  const fetchDashboardStats = async () => {
    try {
      setStatsLoading(true);
      const stats = await sellerService.getDashboardStats();
      setDashboardStats(stats);
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      // Use orders from context as fallback
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchInventoryAlerts = async () => {
    if (!user?._id) return;
    try {
      // Fetch products with low stock filter
      const response = await productService.getSellerProducts(user._id, 'Low Stock');
      const lowStockProducts = response.products || [];
      
      // Format inventory alerts
      const alerts = lowStockProducts.slice(0, 5).map(product => ({
        id: product._id || product.id,
        title: product.name,
        level: product.quantity < 10 
          ? `Restock needed • ${product.quantity} left`
          : `Low stock • ${product.quantity} left`,
        quantity: product.quantity,
      }));
      
      setInventoryAlerts(alerts);
    } catch (error) {
      console.error('Error fetching inventory alerts:', error);
      setInventoryAlerts([]);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setSliderIndex(prev => (prev + 1) % sliderItems.length);
    }, 4200);
    return () => clearInterval(timer);
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
        if (activeTab !== 'dashboard') {
          setActiveTab('dashboard');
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

  useEffect(() => {
    sliderAnim.setValue(0.6);
    Animated.timing(sliderAnim, {
      toValue: 1,
      duration: 450,
      useNativeDriver: true,
    }).start();
  }, [sliderIndex]);

  const stats = useMemo(() => {
    // Build active orders from context for the list
    const activeOrders = [
      ...ordersByStatus.pending,
      ...ordersByStatus.processing,
      ...ordersByStatus.shipped,
    ]
      .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
      .slice(0, 5);

    // Use API stats if available, otherwise fallback to context
    if (dashboardStats) {
      return {
        totalRevenue: dashboardStats.revenue?.total || 0,
        avgOrder: dashboardStats.revenue?.avgOrderValue || 0,
        pendingOrders: dashboardStats.orders?.byStatus?.pending || 0,
        processingOrders: dashboardStats.orders?.byStatus?.processing || 0,
        deliveredOrders: dashboardStats.orders?.byStatus?.delivered || 0,
        repeatCustomers: dashboardStats.repeatCustomers || 0,
        ordersCount: dashboardStats.orders?.total || 0,
        activeOrders,
      };
    }

    // Fallback to context data
    const totalRevenue = orders.reduce((sum, order) => sum + (order.total || 0), 0);
    const avgOrder = orders.length ? totalRevenue / orders.length : 0;
    const pendingOrders = ordersByStatus.pending.length;
    const processingOrders = ordersByStatus.processing.length;
    const deliveredOrders = ordersByStatus.delivered.length;
    const repeatCustomers = Math.round(orders.length * 0.45);

    return {
      totalRevenue,
      avgOrder,
      pendingOrders,
      processingOrders,
      deliveredOrders,
      repeatCustomers,
      ordersCount: orders.length,
      activeOrders,
    };
  }, [dashboardStats, orders, ordersByStatus]);

  const bottomBarHeight = Platform.OS === 'ios' ? 90 : 78;

  const handleQuickAction = action => {
    if (action.route) {
      navigation.navigate(action.route);
      return;
    }
    setActiveTab(action.id === 'manage' ? 'products' : action.id);
  };

  const renderPlaceholder = (icon, title, desc) => (
    <View style={styles.placeholderBox}>
      <Text style={styles.placeholderIcon}>{icon}</Text>
      <Text style={styles.placeholderTitle}>{title}</Text>
      <Text style={styles.placeholderSubtitle}>{desc}</Text>
      <Pressable style={styles.placeholderBtn}>
        <Text style={styles.placeholderBtnText}>Coming Soon</Text>
      </Pressable>
    </View>
  );

  const renderDashboard = () => (
    <>
      <Animated.View
        style={[
          styles.sliderCard,
          {
            backgroundColor: sliderItems[sliderIndex].color,
            transform: [{ scale: sliderAnim }],
          },
        ]}
      >
        <Pressable onPress={() => setSliderIndex((sliderIndex + 1) % sliderItems.length)}>
          <View style={styles.sliderContent}>
            <Text style={styles.sliderEmoji}>{sliderItems[sliderIndex].emoji}</Text>
            <View style={styles.sliderTextBlock}>
              <Text style={styles.sliderTitle}>{sliderItems[sliderIndex].title}</Text>
              <Text style={styles.sliderSubtitle}>{sliderItems[sliderIndex].subtitle}</Text>
            </View>
          </View>
        </Pressable>

        <View style={styles.sliderDots}>
          {sliderItems.map((_, idx) => (
            <View key={idx} style={[styles.sliderDot, idx === sliderIndex && styles.sliderDotActive]} />
          ))}
        </View>
      </Animated.View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Total Revenue</Text>
          <Text style={styles.statValue}>Rs {formatCompact(stats.totalRevenue)}</Text>
          <Text style={styles.statMeta}>↑ 18% vs last week</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Average Order</Text>
          <Text style={styles.statValue}>Rs {formatCompact(stats.avgOrder)}</Text>
          <Text style={styles.statMeta}>Across {stats.ordersCount} orders</Text>
        </View>
      </View>

      <View style={styles.dashboardSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Orders Summary</Text>
          <Pressable onPress={() => setActiveTab('orders')}>
            <Text style={styles.linkText}>View all</Text>
          </Pressable>
        </View>

        <View style={styles.orderGrid}>
          <View style={[styles.orderCard, { backgroundColor: '#fff1e6' }]}>
            <Text style={styles.orderIcon}>⏳</Text>
            <Text style={styles.orderValue}>{stats.pendingOrders}</Text>
            <Text style={styles.orderLabel}>Pending</Text>
          </View>

          <View style={[styles.orderCard, { backgroundColor: '#e6f2ff' }]}>
            <Text style={styles.orderIcon}>⚙️</Text>
            <Text style={styles.orderValue}>{stats.processingOrders}</Text>
            <Text style={styles.orderLabel}>Processing</Text>
          </View>

          <View style={[styles.orderCard, { backgroundColor: '#e7f8ef' }]}>
            <Text style={styles.orderIcon}>✅</Text>
            <Text style={styles.orderValue}>{stats.deliveredOrders}</Text>
            <Text style={styles.orderLabel}>Delivered</Text>
          </View>
        </View>
      </View>

      <View style={styles.dashboardSection}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          {QUICK_ACTIONS.map(action => {
            // Dynamic info for orders
            let dynamicInfo = action.info;
            if (action.id === 'orders') {
              const pendingCount = stats.pendingOrders || 0;
              dynamicInfo = pendingCount > 0 ? `${pendingCount} pending` : 'View all orders';
            }
            
            return (
              <Pressable
                key={action.id}
                style={[styles.actionCard, { backgroundColor: action.color, width: '100%' }]}
                onPress={() => handleQuickAction(action)}
              >
                <View style={styles.actionContent}>
                  <Text style={styles.actionIcon}>{action.icon}</Text>
                  <View style={styles.actionTextContainer}>
                    <Text style={styles.actionLabel}>{action.label}</Text>
                    {dynamicInfo && <Text style={styles.actionInfo}>{dynamicInfo}</Text>}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.dashboardSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Active Orders</Text>
          <Pressable onPress={() => setActiveTab('orders')}>
            <Text style={styles.linkText}>View all</Text>
          </Pressable>
        </View>

        {stats.activeOrders && stats.activeOrders.length > 0 ? (
          stats.activeOrders.map(order => (
            <View key={order.id || order._id} style={styles.activeOrderCard}>
              <View>
                <Text style={styles.activeOrderId}>{order.id || order.orderNumber || `Order #${order._id?.slice(-6)}`}</Text>
                <Text style={styles.activeOrderMeta}>
                  {order.items?.length || 0} items • Rs {order.total?.toFixed(0) || 0}
                </Text>
              </View>
            <Text style={[styles.activeOrderStatus, styles[`status_${order.status}`]]}>
                {order.status || 'pending'}
              </Text>
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No active orders</Text>
          </View>
        )}
      </View>

      <View style={styles.dashboardSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Inventory Alerts</Text>
          <Pressable onPress={() => setActiveTab('products')}>
            <Text style={styles.linkText}>Manage</Text>
          </Pressable>
        </View>

        {inventoryAlerts.length > 0 ? (
          inventoryAlerts.map(alert => (
            <View key={alert.id} style={styles.inventoryRow}>
              <Text style={styles.inventoryTitle}>{alert.title}</Text>
              <Text style={styles.inventoryMeta}>{alert.level}</Text>
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No inventory alerts. All products are well stocked!</Text>
          </View>
        )}
      </View>
    </>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return renderDashboard();
      case 'mentors':
        return <MentorList />;
      case 'products':
        return <ProductManagement />;
      case 'orders':
        return <SellerOrders />;
      case 'payments':
        return renderPlaceholder('💳', 'Payments', 'Payout history and invoicing coming soon.');
      case 'profile':
      default:
        return <SellerProfile />;
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomBarHeight + 16 }]}
      >
        {activeTab === 'dashboard' && (
          <View style={styles.headerBox}>
            <View style={styles.headerRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>Seller Control Center 🎯</Text>
                <Text style={styles.subtitle}>Track revenue, orders, inventory, and opportunities</Text>
              </View>
            </View>
          </View>
        )}

        {renderContent()}
      </ScrollView>

      <View style={[styles.bottomBar, { height: bottomBarHeight }]}>
        {SELLER_TABS.map(tab => {
          const isActive = tab.key === activeTab;
          return (
            <Pressable
              key={tab.key}
              style={({ pressed }) => [
                styles.bottomTab,
                isActive && styles.bottomTabActive,
                pressed && styles.bottomTabPressed,
              ]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[styles.bottomTabIcon, isActive && styles.bottomTabIconActive]}>{tab.icon}</Text>
              <Text style={[styles.bottomTabLabel, isActive && styles.bottomTabLabelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

// ******* FIXED: EXTRA BRACE REMOVED BELOW *******
// (Previously you had an extra "}" here)

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f7f9fb' },
  scrollContent: { paddingVertical: 12 },
  headerBox: { paddingHorizontal: 18, marginBottom: 12 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 28, fontWeight: '900', color: '#1b365d' },
  subtitle: { color: '#566370', marginTop: 6, fontSize: 14 },
  logoutChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#ffe4e6',
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#b91c1c',
  },

  sliderCard: {
    marginHorizontal: 18,
    borderRadius: 22,
    padding: 18,
    marginBottom: 18,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  sliderContent: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  sliderEmoji: { fontSize: 60 },
  sliderTextBlock: { flex: 1 },
  sliderTitle: { fontSize: 20, fontWeight: '800', color: '#1b365d' },
  sliderSubtitle: { fontSize: 14, color: '#4a4a4a', marginTop: 4 },

  sliderDots: { flexDirection: 'row', justifyContent: 'center', marginTop: 12, gap: 6 },
  sliderDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#00000022' },
  sliderDotActive: { width: 20, backgroundColor: '#1b365d' },

  statsRow: { flexDirection: 'row', gap: 12, paddingHorizontal: 18, marginBottom: 18 },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  statLabel: { fontSize: 13, color: '#6c7c89', marginBottom: 8 },
  statValue: { fontSize: 22, fontWeight: '800', color: '#1b365d' },
  statMeta: { fontSize: 12, color: '#8995a4', marginTop: 4 },

  dashboardSection: {
    marginHorizontal: 18,
    marginBottom: 18,
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1b365d' },
  linkText: { color: '#1b72ff', fontWeight: '600', fontSize: 13 },

  orderGrid: { flexDirection: 'row', gap: 10 },
  orderCard: { flex: 1, borderRadius: 14, padding: 14 },
  orderIcon: { fontSize: 26, marginBottom: 8 },
  orderValue: { fontSize: 24, fontWeight: '800', color: '#1b365d' },
  orderLabel: { fontSize: 12, color: '#5f6b76', fontWeight: '600' },

  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  actionCard: { borderRadius: 16, padding: 14 },
  actionContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  actionIcon: { fontSize: 28 },
  actionTextContainer: { flex: 1 },
  actionLabel: { fontSize: 15, fontWeight: '700', color: '#1b365d' },
  actionInfo: { fontSize: 12, color: '#566370', marginTop: 4 },

  activeOrderCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f2f1',
  },
  activeOrderId: { fontSize: 15, fontWeight: '700', color: '#1b365d' },
  activeOrderMeta: { fontSize: 12, color: '#6c757d' },
  activeOrderStatus: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  status_pending: { color: '#d98c12' },
  status_processing: { color: '#0077b6' },
  status_shipped: { color: '#1b72ff' },
  status_delivered: { color: '#2d9b5b' },

  inventoryRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f2f1',
  },
  inventoryTitle: { fontSize: 15, fontWeight: '700', color: '#1b365d' },
  inventoryMeta: { fontSize: 12, color: '#6c757d', marginTop: 4 },
  emptyState: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: '#6c757d',
    textAlign: 'center',
  },

  placeholderBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, marginHorizontal: 18 },
  placeholderIcon: { fontSize: 48, marginBottom: 10 },
  placeholderTitle: { fontSize: 20, fontWeight: '800', color: '#1b365d', marginBottom: 6 },
  placeholderSubtitle: { fontSize: 13, color: '#6c7c89', textAlign: 'center', marginBottom: 12 },
  placeholderBtn: { borderRadius: 16, paddingHorizontal: 18, paddingVertical: 8, backgroundColor: '#eef3ff' },
  placeholderBtnText: { color: '#1b72ff', fontWeight: '700' },

  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e6e9ee',
    paddingBottom: Platform.OS === 'ios' ? 12 : 8,
    paddingTop: 8,
  },
  bottomTab: { flex: 1, alignItems: 'center', paddingVertical: 6 },
  bottomTabActive: { borderTopWidth: 3, borderTopColor: '#1b72ff' },
  bottomTabPressed: { opacity: 0.8 },
  bottomTabIcon: { fontSize: 20, color: '#7c8796' },
  bottomTabIconActive: { color: '#1b72ff' },
  bottomTabLabel: { fontSize: 12, color: '#7c8796', marginTop: 2, fontWeight: '600' },
  bottomTabLabelActive: { color: '#1b72ff' },
});
