import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  Pressable,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useOrder } from '../../context/OrderContext';

const STATUS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'On the Way' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'returned', label: 'Returned' },
  { key: 'complaint', label: 'Complaints' },
];

const STATUS_LABELS = {
  pending: 'Pending',
  processing: 'Processing',
  shipped: 'On the Way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  returned: 'Returned',
  complaint: 'Complaint',
  return_approved: 'Return Approved',
  return_requested: 'Return Requested',
  return_rejected: 'Return Rejected',
};

export default function SellerOrders() {
  const { orders, ordersByStatus, refreshOrders } = useOrder();

  console.log('orders', orders);
  const { width } = useWindowDimensions();
  const isCompact = width < 360;
  const [activeFilter, setActiveFilter] = useState('all');
  const [startDateObj, setStartDateObj] = useState(null);
  const [endDateObj, setEndDateObj] = useState(null);
  const [showPicker, setShowPicker] = useState(null);
  const navigation = useNavigation();

  useFocusEffect(useCallback(() => {
    refreshOrders();
  }, [refreshOrders]));

  const filteredOrders = useMemo(() => {
    if (activeFilter === 'all') return orders;
    return ordersByStatus[activeFilter] || [];
  }, [orders, ordersByStatus, activeFilter]);

  const headerStats = useMemo(() => {
    const today = new Date().toDateString();
    const todayOrders = orders.filter(o => {
      const orderDate = o.createdAt || o.date || o.orderedAt;
      const parsed = new Date(orderDate);
      return !Number.isNaN(parsed.getTime()) && parsed.toDateString() === today;
    });
    const todayRevenue = todayOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const avgValue = orders.length
      ? orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0) / orders.length
      : 0;

    return {
      total: orders.length,
      todayCount: todayOrders.length,
      todayRevenue,
      avgValue,
    };
  }, [orders]);

  const formatDate = iso => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatTime = iso => {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  const formatPayment = method => {
    if (!method) return 'Payment';
    const map = {
      cash_on_delivery: 'COD',
      upi: 'UPI',
      card: 'Card',
      wallet: 'Wallet',
    };
    return map[method] || method;
  };

  const formatAddress = address => {
    if (!address) return 'Address not available';
    if (typeof address === 'string') return address;
    const parts = [
      address.addressLine1,
      address.addressLine2,
      address.address,
      address.landmark,
      address.city,
      address.state,
      address.pincode,
    ].filter(Boolean);
    return parts.length ? parts.join(', ') : 'Address not available';
  };

  const formatISODate = date => {
    if (!date) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const applyDateFilter = () => {
    const params = {};
    if (startDateObj) params.startDate = formatISODate(startDateObj);
    if (endDateObj) params.endDate = formatISODate(endDateObj);
    refreshOrders(params);
  };

  const clearDateFilter = () => {
    setStartDateObj(null);
    setEndDateObj(null);
    refreshOrders();
  };

  const handleDateChange = (event, selectedDate) => {
    // On Android, event.type can be 'dismissed' or 'set'
    if (Platform.OS === 'android' && event?.type === 'dismissed') {
      setShowPicker(null);
      return;
    }

    const nextDate =
      selectedDate ||
      (event?.nativeEvent?.timestamp ? new Date(event.nativeEvent.timestamp) : null);

    if (nextDate) {
      if (showPicker === 'start') {
        setStartDateObj(nextDate);
      } else if (showPicker === 'end') {
        setEndDateObj(nextDate);
      }
    }

    if (Platform.OS !== 'ios') {
      setShowPicker(null);
    }
  };

  const renderOrder = ({ item }) => {
    const chipStyle = styles[`statusChip_${item.status}`] || styles.statusChip_default;
    const chipTextStyle =
      styles[`statusChipText_${item.status}`] || styles.statusChipText_default;
    const orderNumber = item.orderNumber || item.orderNo || item.id || item._id;
    const orderDate = item.createdAt || item.date || item.orderedAt;
    const paymentLabel = formatPayment(item.paymentMethod);
    const addressText = formatAddress(item.deliveryAddress);
    const orderTotal = Number(item.total) || 0;
    const itemCount = item.items?.length || 0;
    return (
      <Pressable
        style={styles.orderCard}
        onPress={() => navigation.navigate('SellerOrderDetail', { order: item })}
      >
        <View style={styles.orderRowTop}>
          <View>
            <Text style={styles.orderId}>{orderNumber}</Text>
            <Text style={styles.orderDate}>
              {formatDate(orderDate)} • {formatTime(orderDate)}
            </Text>
          </View>
          <View style={[styles.statusChip, chipStyle]}>
            <Text style={[styles.statusChipText, chipTextStyle]}>
              {STATUS_LABELS[item.status] || item.status}
            </Text>
          </View>
        </View>
        <View style={styles.orderRowMid}>
          <Text style={styles.orderMetaLeft}>{itemCount} items</Text>
          <Text style={styles.orderTotal}>Rs {orderTotal.toFixed(0)}</Text>
        </View>
        <View style={styles.orderRowBottom}>
          <Text style={styles.orderMetaRight}>
            {paymentLabel} • {addressText}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>All Orders</Text>
          <Text style={styles.summaryValue}>{headerStats.total}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Today</Text>
          <Text style={styles.summaryValue}>{headerStats.todayCount}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Today Rev.</Text>
          <Text style={styles.summaryValue}>Rs {headerStats.todayRevenue.toFixed(0)}</Text>
        </View>
      </View>

      <View style={styles.dateFilterRow}>
        <Pressable
          style={[styles.dateInput, isCompact && styles.dateInputCompact]}
          onPress={() => setShowPicker('start')}
        >
          <Text style={[styles.dateInputText, !startDateObj && styles.datePlaceholder]}>
            {startDateObj ? formatISODate(startDateObj) : 'From (YYYY-MM-DD)'}
          </Text>
        </Pressable>
        <Pressable
          style={[styles.dateInput, isCompact && styles.dateInputCompact]}
          onPress={() => setShowPicker('end')}
        >
          <Text style={[styles.dateInputText, !endDateObj && styles.datePlaceholder]}>
            {endDateObj ? formatISODate(endDateObj) : 'To (YYYY-MM-DD)'}
          </Text>
        </Pressable>
        <Pressable style={styles.dateBtn} onPress={applyDateFilter}>
          <Text style={styles.dateBtnText}>Apply</Text>
        </Pressable>
        <Pressable style={[styles.dateBtn, styles.dateBtnSecondary]} onPress={clearDateFilter}>
          <Text style={[styles.dateBtnText, styles.dateBtnTextSecondary]}>Clear</Text>
        </Pressable>
      </View>

      {showPicker && (
        <DateTimePicker
          value={
            showPicker === 'start'
              ? startDateObj || new Date()
              : endDateObj || new Date()
          }
          mode="date"
          display="default"
          onChange={handleDateChange}
        />
      )}

      <View style={styles.filterRow}>
        {STATUS_FILTERS.map(f => {
          const isActive = f.key === activeFilter;
          return (
            <Pressable
              key={f.key}
              style={[styles.filterChip, isActive && styles.filterChipActive]}
              onPress={() => setActiveFilter(f.key)}
            >
              <Text
                style={[styles.filterChipText, isActive && styles.filterChipTextActive]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={filteredOrders}
        renderItem={renderOrder}
        keyExtractor={item => item._id || item.id || item.orderNumber}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyIcon}>🧾</Text>
            <Text style={styles.emptyTitle}>No {activeFilter} orders</Text>
            <Text style={styles.emptyText}>
              New orders will appear here as customers place them.
            </Text>
            <Pressable
              style={styles.refreshBtn}
              onPress={() => refreshOrders()}
            >
              <Text style={styles.refreshBtnText}>🔄 Refresh</Text>
            </Pressable>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  summaryRow: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    marginTop: 6,
    gap: 10,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#f3f6fb',
    borderRadius: 14,
    padding: 10,
  },
  summaryLabel: { fontSize: 11, color: '#6c7c89', marginBottom: 4 },
  summaryValue: { fontSize: 18, fontWeight: '800', color: '#1b365d' },
  dateFilterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 18,
    marginTop: 12,
  },
  dateInput: {
    flex: 1,
    minWidth: 140,
    borderWidth: 1,
    borderColor: '#d7dde4',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: '#1b365d',
    backgroundColor: '#fff',
  },
  dateInputText: { fontSize: 12, color: '#1b365d' },
  datePlaceholder: { color: '#9aa6b2' },
  dateInputCompact: {
    minWidth: 120,
  },
  dateBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#1b72ff',
  },
  dateBtnSecondary: {
    backgroundColor: '#eef2f7',
  },
  dateBtnText: { fontSize: 12, color: '#fff', fontWeight: '700' },
  dateBtnTextSecondary: { color: '#1b365d' },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 18,
    marginTop: 14,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#d7dde4',
    backgroundColor: '#fff',
  },
  filterChipActive: {
    backgroundColor: '#1b72ff',
    borderColor: '#1b72ff',
  },
  filterChipText: { fontSize: 12, color: '#6c7c89', fontWeight: '600' },
  filterChipTextActive: { color: '#fff' },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 140,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  orderRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderId: { fontSize: 15, fontWeight: '800', color: '#1b365d' },
  orderDate: { fontSize: 11, color: '#6c7c89', marginTop: 2 },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusChipText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  statusChip_pending: { backgroundColor: '#fff3cd' },
  statusChip_processing: { backgroundColor: '#d1ecf1' },
  statusChip_shipped: { backgroundColor: '#e8f0fe' },
  statusChip_delivered: { backgroundColor: '#d4edda' },
  statusChip_cancelled: { backgroundColor: '#f8d7da' },
  statusChip_return_approved: { backgroundColor: '#d7f4e3' },
  statusChip_return_requested: { backgroundColor: '#e8f0fe' },
  statusChip_return_rejected: { backgroundColor: '#fde2e1' },
  statusChip_default: { backgroundColor: '#e9ecef' },
  statusChipText_default: { color: '#1b365d' },
  statusChipText_return_approved: { color: '#145c3a' },
  statusChipText_return_requested: { color: '#1b72ff' },
  statusChipText_return_rejected: { color: '#b91c1c' },
  orderRowMid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  orderMetaLeft: { fontSize: 13, color: '#6c7c89' },
  orderTotal: { fontSize: 17, fontWeight: '800', color: '#1b365d' },
  orderRowBottom: { marginTop: 6 },
  orderMetaRight: { fontSize: 11, color: '#6c7c89' },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: { fontSize: 40, marginBottom: 10 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#1b365d', marginBottom: 4 },
  emptyText: { fontSize: 13, color: '#6c7c89', textAlign: 'center', paddingHorizontal: 20, marginBottom: 20 },
  refreshBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#1b72ff',
    marginTop: 8,
  },
  refreshBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
});


