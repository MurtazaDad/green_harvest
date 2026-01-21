import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Pressable,
  Alert,
  Image,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useOrder } from '../../context/OrderContext';

const STATUS_COLORS = {
  pending: { bg: '#fff3cd', text: '#856404', border: '#ffc107' },
  processing: { bg: '#d1ecf1', text: '#0c5460', border: '#17a2b8' },
  shipped: { bg: '#e8f0fe', text: '#1b72ff', border: '#1b72ff' },
  delivered: { bg: '#d4edda', text: '#155724', border: '#28a745' },
  cancelled: { bg: '#f8d7da', text: '#721c24', border: '#dc3545' },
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
  return_requested: 'Return Requested',
  return_approved: 'Return Approved',
  return_rejected: 'Return Rejected',
};

export default function OrderDetail() {
  const navigation = useNavigation();
  const route = useRoute();
  const order = route.params?.order;
  const { updateOrderStatus, getOrderById, cancelOrder } = useOrder();
  const [localOrder, setLocalOrder] = useState(order || null);

  useEffect(() => {
    if (order) {
      setLocalOrder(order);
    }
  }, [order]);

  useFocusEffect(
    useCallback(() => {
      const orderId = (localOrder && (localOrder._id || localOrder.id)) || (order && (order._id || order.id));
      if (!orderId) return;
      getOrderById(orderId)
        .then(updated => {
          if (updated) {
            setLocalOrder(updated);
          }
        })
        .catch(() => {});
    }, [getOrderById, localOrder?._id, localOrder?.id, order?._id, order?.id])
  );

  if (!localOrder) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.emptyText}>Order details unavailable.</Text>
          <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const statusStyle = STATUS_COLORS[localOrder.status] || STATUS_COLORS.pending;
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-PK', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatAddress = (address) => {
    if (!address) return null;
    if (typeof address === 'string') {
      return {
        fullName: '',
        contactPhone: address,
        addressLine1: '',
        addressLine2: '',
        landmark: '',
        city: '',
        state: '',
        pincode: '',
      };
    }
    return {
      fullName: address.fullName || '',
      contactPhone: address.contactPhone || address.phone || '',
      addressLine1: address.addressLine1 || address.address || '',
      addressLine2: address.addressLine2 || '',
      landmark: address.landmark || '',
      city: address.city || '',
      state: address.state || '',
      pincode: address.pincode || address.zipCode || '',
    };
  };

  const handleStatusUpdate = (newStatus) => {
    Alert.alert(
      'Update Status',
      `Change order status to ${STATUS_LABELS[newStatus]}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Update',
          onPress: () => {
            updateOrderStatus(localOrder._id || localOrder.id, newStatus);
            Toast.show({
              type: 'success',
              text1: 'Success',
              text2: 'Order status updated successfully!',
              position: 'top',
            });
          },
        },
      ]
    );
  };

  const canCancel =
    localOrder.status === 'pending' || localOrder.status === 'confirmed';

  const handleCancelOrder = () => {
    if (!canCancel) {
      return;
    }

    Alert.alert(
      'Cancel Order',
      'Are you sure you want to cancel this order?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              const orderId = localOrder._id || localOrder.id;
              const updated = await cancelOrder(orderId, 'Cancelled by farmer from app');
              if (updated) {
                setLocalOrder(updated);
              }
              Toast.show({
                type: 'success',
                text1: 'Order Cancelled',
                text2: 'Your order has been cancelled successfully.',
                position: 'top',
              });
            } catch (error) {
              Toast.show({
                type: 'error',
                text1: 'Cancel Failed',
                text2: error.message || 'Unable to cancel order.',
                position: 'top',
              });
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.headerBtnText}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Order Details</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.orderHeader}>
          <View style={styles.orderInfo}>
            <Text style={styles.orderId}>
              Order #{localOrder.orderNumber || localOrder.id || localOrder._id}
            </Text>
            <Text style={styles.orderDate}>
              {formatDate(localOrder.createdAt || localOrder.date || localOrder.orderedAt)}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg, borderColor: statusStyle.border }]}>
            <Text style={[styles.statusText, { color: statusStyle.text }]}>
              {STATUS_LABELS[localOrder.status] || 'Pending'}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Order Items</Text>
          {localOrder.items.map((item, idx) => {
            const productName = item.productName || item.name || 'Product';
            const productImage = item.image || item.imageUrl || (item.productId?.images && item.productId.images.length > 0 ? item.productId.images[0] : null) || (item.productId?.image || item.productId?.imageUrl);
            const productEmoji = item.emoji || item.productId?.emoji || '🌾';
            
            return (
            <View key={idx} style={styles.orderItem}>
              <View style={styles.itemLeft}>
                <View style={styles.emojiBox}>
                    {productImage ? (
                      <Image source={{ uri: productImage }} style={styles.productImage} resizeMode="cover" />
                    ) : (
                      <Text style={styles.emoji}>{productEmoji}</Text>
                    )}
                </View>
                <View style={styles.itemInfo}>
                    <Text style={styles.itemName}>{productName}</Text>
                    <Text style={styles.itemUnit}>Rs {item.price} / {item.unit || 'unit'}</Text>
                </View>
              </View>
              <View style={styles.itemRight}>
                <Text style={styles.itemQty}>Qty: {item.quantity}</Text>
                  <Text style={styles.itemTotal}>Rs {((item.price || 0) * (item.quantity || 0)).toFixed(2)}</Text>
              </View>
            </View>
            );
          })}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Delivery Address</Text>
          {(() => {
            const addressData = formatAddress(localOrder.deliveryAddress);
            if (!addressData) {
              return <Text style={styles.addressText}>Address not available</Text>;
            }
            return (
              <View style={styles.addressContainer}>
                {addressData.fullName ? (
                  <View style={styles.addressRow}>
                    <Text style={styles.addressLabel}>Name:</Text>
                    <Text style={styles.addressValue}>{addressData.fullName}</Text>
                  </View>
                ) : null}
                {addressData.contactPhone ? (
                  <View style={styles.addressRow}>
                    <Text style={styles.addressLabel}>Phone:</Text>
                    <Text style={styles.addressValue}>{addressData.contactPhone}</Text>
                  </View>
                ) : null}
                {addressData.addressLine1 ? (
                  <View style={styles.addressRow}>
                    <Text style={styles.addressLabel}>Address:</Text>
                    <Text style={styles.addressValue}>{addressData.addressLine1}</Text>
                  </View>
                ) : null}
                {addressData.addressLine2 ? (
                  <View style={styles.addressRow}>
                    <Text style={styles.addressLabel}></Text>
                    <Text style={styles.addressValue}>{addressData.addressLine2}</Text>
                  </View>
                ) : null}
                {addressData.landmark ? (
                  <View style={styles.addressRow}>
                    <Text style={styles.addressLabel}>Landmark:</Text>
                    <Text style={styles.addressValue}>{addressData.landmark}</Text>
                  </View>
                ) : null}
                {(addressData.city || addressData.state || addressData.pincode) && (
                  <View style={styles.addressRow}>
                    <Text style={styles.addressLabel}>Location:</Text>
                    <Text style={styles.addressValue}>
                      {[addressData.city, addressData.state, addressData.pincode].filter(Boolean).join(', ')}
                    </Text>
                  </View>
                )}
              </View>
            );
          })()}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Payment Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Payment Method</Text>
            <Text style={styles.infoValue}>{localOrder.paymentMethod}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Total Amount</Text>
            <Text style={styles.totalAmount}>Rs {localOrder.total.toFixed(2)}</Text>
          </View>
        </View>

        {/* Return request status or action */}
        {localOrder.status === 'delivered' && !localOrder.returnRequest && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Need to Return this Order?</Text>
            <Pressable
              style={styles.actionBtn}
              onPress={() => {
                // Navigate to return request form
                navigation.navigate('ReturnRequest', { order: localOrder });
              }}
            >
              <Text style={styles.actionBtnText}>Request Return</Text>
            </Pressable>
          </View>
        )}

        {/* Show return request status */}
        {localOrder.returnRequest && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Return Request Status</Text>
            <View style={styles.returnStatusCard}>
              <Text style={styles.returnReasonLabel}>Reason:</Text>
              <Text style={styles.returnReasonText}>{localOrder.returnRequest.reason}</Text>
              
              {localOrder.returnRequest.details && (
                <>
                  <Text style={[styles.returnReasonLabel, { marginTop: 12 }]}>Details:</Text>
                  <Text style={styles.returnReasonText}>{localOrder.returnRequest.details}</Text>
                </>
              )}
              
              <View style={[
                styles.returnStatusBadge,
                localOrder.returnRequest.status === 'approved' && styles.statusApproved,
                localOrder.returnRequest.status === 'rejected' && styles.statusRejected,
                localOrder.returnRequest.status === 'pending' && styles.statusPending,
              ]}>
                <Text style={[
                  styles.returnStatusText,
                  localOrder.returnRequest.status === 'approved' && styles.statusTextApproved,
                  localOrder.returnRequest.status === 'rejected' && styles.statusTextRejected,
                  localOrder.returnRequest.status === 'pending' && styles.statusTextPending,
                ]}>
                  {localOrder.returnRequest.status === 'pending' && '⏳ Pending Review'}
                  {localOrder.returnRequest.status === 'approved' && '✅ Return Approved'}
                  {localOrder.returnRequest.status === 'rejected' && '❌ Return Rejected'}
                </Text>
              </View>
            </View>
          </View>
        )}

        {canCancel && (
          <View style={styles.cancelCard}>
            <View style={styles.cancelHeader}>
              <View style={styles.cancelIconBox}>
                <Text style={styles.cancelIcon}>⚠️</Text>
              </View>
              <View style={styles.cancelHeaderText}>
                <Text style={styles.cancelTitle}>Cancel Order</Text>
                <Text style={styles.cancelSubtitle}>
                  You can cancel this order only while it's pending or confirmed
                </Text>
              </View>
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && styles.cancelButtonPressed,
              ]}
              onPress={handleCancelOrder}
            >
              <Text style={styles.cancelButtonText}>Cancel This Order</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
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
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e4e4e4',
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBtnText: {
    fontSize: 20,
    color: '#289672',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#145c3a',
  },
  headerSpacer: {
    width: 40,
    height: 40,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  cancelCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: '#fee2e2',
  },
  cancelHeader: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  cancelIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fef2f2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cancelIcon: {
    fontSize: 24,
  },
  cancelHeaderText: {
    flex: 1,
  },
  cancelTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#dc2626',
    marginBottom: 4,
  },
  cancelSubtitle: {
    fontSize: 13,
    color: '#6b7280',
    lineHeight: 18,
  },
  cancelButton: {
    backgroundColor: '#dc2626',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#dc2626',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  cancelButtonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  cancelButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
    letterSpacing: 0.3,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  orderInfo: {
    flex: 1,
    marginRight: 8,
  },
  orderId: {
    fontSize: 20,
    fontWeight: '700',
    color: '#145c3a',
  },
  orderDate: {
    fontSize: 14,
    color: '#6c757d',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    marginLeft: 8,
    maxWidth: '45%',
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    flexShrink: 1,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#145c3a',
    marginBottom: 12,
  },
  orderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f1',
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  emojiBox: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#e0ffe9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    overflow: 'hidden',
  },
  emoji: {
    fontSize: 24,
  },
  productImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#145c3a',
    marginBottom: 2,
  },
  itemUnit: {
    fontSize: 13,
    color: '#6c757d',
  },
  itemRight: {
    alignItems: 'flex-end',
  },
  itemQty: {
    fontSize: 13,
    color: '#6c757d',
    marginBottom: 2,
  },
  itemTotal: {
    fontSize: 15,
    fontWeight: '700',
    color: '#289672',
  },
  addressText: {
    fontSize: 14,
    color: '#4a4a4a',
    lineHeight: 20,
  },
  addressContainer: {
    marginTop: 4,
  },
  addressRow: {
    flexDirection: 'row',
    marginBottom: 10,
    alignItems: 'flex-start',
  },
  addressLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6c757d',
    width: 70,
    marginRight: 8,
  },
  addressValue: {
    flex: 1,
    fontSize: 14,
    color: '#2d3748',
    lineHeight: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f1',
  },
  infoLabel: {
    fontSize: 14,
    color: '#6c757d',
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 14,
    color: '#145c3a',
    fontWeight: '600',
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#289672',
  },
  actionBtn: {
    backgroundColor: '#289672',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  actionBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  deliveredBtn: {
    backgroundColor: '#28a745',
  },
  deliveredBtnText: {
    color: '#fff',
  },
  cancelBtn: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#dc3545',
  },
  cancelBtnText: {
    color: '#dc3545',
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
  returnStatusCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
  },
  returnReasonLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6c757d',
    marginBottom: 4,
  },
  returnReasonText: {
    fontSize: 14,
    color: '#145c3a',
    lineHeight: 20,
  },
  returnStatusBadge: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  statusPending: {
    backgroundColor: '#fff3cd',
  },
  statusApproved: {
    backgroundColor: '#d4edda',
  },
  statusRejected: {
    backgroundColor: '#f8d7da',
  },
  returnStatusText: {
    fontSize: 14,
    fontWeight: '700',
  },
  statusTextPending: {
    color: '#856404',
  },
  statusTextApproved: {
    color: '#155724',
  },
  statusTextRejected: {
    color: '#721c24',
  },
});

