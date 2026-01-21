import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  Pressable,
  ScrollView,
  Image,
  useWindowDimensions,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useOrder } from '../../context/OrderContext';

const STATUS_COLORS = {
  pending: { bg: '#fff3cd', text: '#856404', border: '#ffc107' },
  processing: { bg: '#d1ecf1', text: '#0c5460', border: '#17a2b8' },
  shipped: { bg: '#e8f0fe', text: '#1b72ff', border: '#1b72ff' },
  delivered: { bg: '#d4edda', text: '#155724', border: '#28a745' },
  cancelled: { bg: '#f8d7da', text: '#721c24', border: '#dc3545' },
  returned: { bg: '#e2e3ff', text: '#383d7c', border: '#6366f1' },
  complaint: { bg: '#fde2e4', text: '#7f1d1d', border: '#f97373' },
  return_requested: { bg: '#e8f0fe', text: '#1b72ff', border: '#1b72ff' },
  return_approved: { bg: '#d7f4e3', text: '#145c3a', border: '#6fd19f' },
  return_rejected: { bg: '#fde2e1', text: '#b91c1c', border: '#f5a9a7' },
};

const STATUS_LABELS = {
  pending: 'Pending',
  processing: 'Processing',
  shipped: 'On the Way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  returned: 'Returned',
  complaint: 'Complaint',
  return_requested: 'Return Requested',
  return_approved: 'Return Approved',
  return_rejected: 'Return Rejected',
};

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'On the Way' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'returned', label: 'Returned' },
  { key: 'complaint', label: 'Complaints' },
];

export default function Orders() {
  const navigation = useNavigation();
  const { orders, ordersByStatus, refreshOrders } = useOrder();
  const [activeFilter, setActiveFilter] = useState('all');
  const { width: windowWidth } = useWindowDimensions();

  // Refresh orders whenever this screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      refreshOrders?.();
    }, [refreshOrders])
  );

  const filteredOrders = activeFilter === 'all' ? orders : ordersByStatus[activeFilter] || [];

  // Responsive calculations
  const responsiveStyles = useMemo(() => {
    const isSmallScreen = windowWidth < 360;
    const isMediumScreen = windowWidth >= 360 && windowWidth < 768;
    const isLargeScreen = windowWidth >= 768;

    return {
      filterFontSize: isSmallScreen ? 12 : isMediumScreen ? 13 : 14,
      filterPaddingHorizontal: isSmallScreen ? 12 : isMediumScreen ? 14 : 16,
      filterPaddingVertical: isSmallScreen ? 6 : isMediumScreen ? 7 : 8,
      filterGap: isSmallScreen ? 6 : isMediumScreen ? 7 : 8,
      filterMarginRight: isSmallScreen ? 6 : isMediumScreen ? 7 : 8,
      headerFontSize: isSmallScreen ? 18 : isMediumScreen ? 20 : 22,
      orderCountFontSize: isSmallScreen ? 12 : isMediumScreen ? 13 : 14,
      headerPadding: isSmallScreen ? 12 : isMediumScreen ? 14 : 16,
    };
  }, [windowWidth]);

  const formatDate = (dateString) => {
    if (!dateString) return 'Date not available';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return 'Date not available';
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const renderOrderItem = ({ item }) => {
    const statusStyle = STATUS_COLORS[item.status] || STATUS_COLORS.pending;
    const itemCount = item.items.reduce((sum, i) => sum + (i.quantity || 0), 0);
    const orderNumber = item.orderNumber || item.id || item._id;
    const orderDate = item.createdAt || item.date || item.orderedAt;

    return (
      <Pressable
        style={styles.orderCard}
        onPress={() => navigation.navigate('OrderDetail', { order: item })}
      >
        <View style={styles.orderHeader}>
          <View>
            <Text style={styles.orderId}>Order #{orderNumber}</Text>
            <Text style={styles.orderDate}>{formatDate(orderDate)}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg, borderColor: statusStyle.border }]}>
            <Text style={[styles.statusText, { color: statusStyle.text }]}>
              {STATUS_LABELS[item.status] || 'Pending'}
            </Text>
          </View>
        </View>

        <View style={styles.orderItemsPreview}>
          {item.items.slice(0, 3).map((product, idx) => (
            <View key={idx} style={styles.previewItem}>
              {(() => {
                const previewImage =
                  product.image ||
                  product.imageUrl ||
                  (product.productId?.images && product.productId.images[0]) ||
                  product.productId?.image ||
                  product.productId?.imageUrl;
                if (previewImage) {
                  return (
                    <Image
                      source={{ uri: previewImage }}
                      style={styles.previewImage}
                      resizeMode="cover"
                    />
                  );
                }
                return (
                  <Text style={styles.previewEmoji}>
                    {product.emoji || product.productId?.emoji || '🌾'}
                  </Text>
                );
              })()}
              <Text style={styles.previewName}>
                {product.productName || product.name || product.productId?.name || 'Product'}
              </Text>
              <Text style={styles.previewQty}>x{product.quantity || 0}</Text>
            </View>
          ))}
          {item.items.length > 3 && (
            <Text style={styles.moreItems}>+{item.items.length - 3} more</Text>
          )}
        </View>

        <View style={styles.orderFooter}>
          <Text style={styles.itemCount}>{itemCount} items</Text>
          <Text style={styles.orderTotal}>Rs {item.total.toFixed(2)}</Text>
        </View>
      </Pressable>
    );
  };

  if (orders.length === 0) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📦</Text>
          <Text style={styles.emptyTitle}>No Orders Yet</Text>
          <Text style={styles.emptySubtitle}>
            Your order history will appear here
          </Text>
          <Pressable
            style={styles.refreshBtn}
            onPress={() => refreshOrders?.()}
          >
            <Text style={styles.refreshBtnText}>🔄 Refresh</Text>
          </Pressable>
          <Pressable
            style={styles.shopBtn}
            onPress={() => navigation.navigate('ProductList')}
          >
            <Text style={styles.shopBtnText}>Start Shopping</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.header, { paddingHorizontal: responsiveStyles.headerPadding, paddingVertical: responsiveStyles.headerPadding }]}>
        <Text style={[styles.headerTitle, { fontSize: responsiveStyles.headerFontSize }]}>My Orders</Text>
        <Text style={[styles.orderCount, { fontSize: responsiveStyles.orderCountFontSize }]}>{orders.length} orders</Text>
      </View>

      <View style={styles.filtersContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[
            styles.filtersContent,
            {
              paddingHorizontal: responsiveStyles.headerPadding,
              paddingVertical: responsiveStyles.filterGap,
            },
          ]}
        >
          {FILTERS.map(filter => (
            <Pressable
              key={filter.key}
              style={[
                styles.filterBtn,
                {
                  paddingHorizontal: responsiveStyles.filterPaddingHorizontal,
                  paddingVertical: responsiveStyles.filterPaddingVertical,
                  marginRight: responsiveStyles.filterMarginRight,
                },
                activeFilter === filter.key && styles.filterBtnActive,
              ]}
              onPress={() => setActiveFilter(filter.key)}
            >
              <Text
                style={[
                  styles.filterText,
                  { fontSize: responsiveStyles.filterFontSize },
                  activeFilter === filter.key && styles.filterTextActive,
                ]}
              >
                {filter.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filteredOrders}
        renderItem={renderOrderItem}
        keyExtractor={(item) => item._id || item.id || item.orderNumber}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={8}
        windowSize={5}
        maxToRenderPerBatch={8}
        removeClippedSubviews
        ListEmptyComponent={
          <View style={styles.emptyFilterContainer}>
            <Text style={styles.emptyFilterText}>
              No {(STATUS_LABELS[activeFilter] || activeFilter).toLowerCase()} orders
            </Text>
            <Pressable
              style={styles.refreshBtnSmall}
              onPress={() => refreshOrders?.()}
            >
              <Text style={styles.refreshBtnSmallText}>🔄 Refresh</Text>
            </Pressable>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f6fff8',
  },
  header: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e4e4e4',
  },
  headerTitle: {
    fontWeight: 'bold',
    color: '#145c3a',
  },
  orderCount: {
    color: '#6c757d',
    marginTop: 4,
  },
  filtersContainer: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e4e4e4',
  },
  filtersContent: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  filterBtn: {
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtnActive: {
    backgroundColor: '#289672',
  },
  filterText: {
    fontWeight: '600',
    color: '#6c757d',
    // Dynamic fontSize applied via inline styles
  },
  filterTextActive: {
    color: '#fff',
  },
  listContent: {
    padding: 16,
    paddingBottom: 120,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderId: {
    fontSize: 16,
    fontWeight: '700',
    color: '#145c3a',
  },
  orderDate: {
    fontSize: 13,
    color: '#6c757d',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  orderItemsPreview: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f1',
  },
  previewItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
    marginBottom: 4,
  },
  previewEmoji: {
    fontSize: 16,
    marginRight: 4,
  },
  previewImage: {
    width: 18,
    height: 18,
    borderRadius: 9,
    marginRight: 4,
  },
  previewName: {
    fontSize: 13,
    color: '#4a4a4a',
    marginRight: 4,
  },
  previewQty: {
    fontSize: 12,
    color: '#6c757d',
    fontWeight: '600',
  },
  moreItems: {
    fontSize: 12,
    color: '#289672',
    fontWeight: '600',
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemCount: {
    fontSize: 13,
    color: '#6c757d',
  },
  orderTotal: {
    fontSize: 18,
    fontWeight: '700',
    color: '#289672',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyIcon: {
    fontSize: 80,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#145c3a',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6c757d',
    textAlign: 'center',
    marginBottom: 24,
  },
  shopBtn: {
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#289672',
  },
  shopBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  emptyFilterContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyFilterText: {
    fontSize: 16,
    color: '#6c757d',
    marginBottom: 16,
  },
  refreshBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#289672',
    marginBottom: 12,
  },
  refreshBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  refreshBtnSmall: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#289672',
    marginTop: 8,
  },
  refreshBtnSmallText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
});

