import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Pressable,
  Alert,
  Image,
  Dimensions,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation, useRoute } from '@react-navigation/native';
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

export default function SellerOrderDetail() {
  const navigation = useNavigation();
  const route = useRoute();
  const [localOrder, setLocalOrder] = useState(route.params?.order || null);
  const { updateOrderStatus, cancelOrder } = useOrder();
  const { width } = Dimensions.get('window');
  const isCompact = width < 360;

  useEffect(() => {
    if (route.params?.order) {
      setLocalOrder(route.params.order);
    }
  }, [route.params?.order]);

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

  const formatDate = iso => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleStatusUpdate = newStatus => {
    Alert.alert(
      'Update Status',
      `Change order status to ${STATUS_LABELS[newStatus]}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Update',
          onPress: async () => {
            try {
              const updated = await updateOrderStatus(
                localOrder._id || localOrder.id,
                newStatus
              );
              if (updated) {
                setLocalOrder(updated);
              }
              Toast.show({
                type: 'success',
                text1: 'Success',
                text2: 'Order status updated successfully!',
                position: 'top',
              });
            } catch (error) {
              Toast.show({
                type: 'error',
                text1: 'Error',
                text2: error.message || 'Failed to update order status',
                position: 'top',
              });
            }
          },
        },
      ],
    );
  };

  const handleCancel = () => {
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
              const updated = await cancelOrder(
                localOrder._id || localOrder.id,
                'Cancelled by seller'
              );
              if (updated) {
                setLocalOrder(updated);
              }
              Toast.show({
                type: 'success',
                text1: 'Cancelled',
                text2: 'Order cancelled successfully.',
                position: 'top',
              });
            } catch (error) {
              Toast.show({
                type: 'error',
                text1: 'Error',
                text2: error.message || 'Failed to cancel order',
                position: 'top',
              });
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.headerBtnText}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Seller Order View</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.orderHeader, isCompact && styles.orderHeaderCompact]}>
          <View>
            <Text style={styles.orderId}>
              Order #{localOrder.orderNumber || localOrder.id || localOrder._id}
            </Text>
            <Text style={styles.orderDate}>
              {formatDate(localOrder.createdAt || localOrder.date || localOrder.orderedAt)}
            </Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              isCompact && styles.statusBadgeCompact,
              { backgroundColor: statusStyle.bg, borderColor: statusStyle.border },
            ]}
          >
            <Text style={[styles.statusText, { color: statusStyle.text }]}>
              {STATUS_LABELS[localOrder.status] || 'Pending'}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Items in this Order</Text>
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
                    <Text style={styles.itemUnit}>
                      Rs {item.price} / {item.unit || 'unit'}
                    </Text>
                  </View>
                </View>
                <View style={styles.itemRight}>
                  <Text style={styles.itemQty}>Qty: {item.quantity}</Text>
                  <Text style={styles.itemTotal}>
                    Rs {((item.price || 0) * (item.quantity || 0)).toFixed(2)}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Delivery & Buyer</Text>
          {localOrder.deliveryAddress && typeof localOrder.deliveryAddress === 'object' ? (
            <View>
              {localOrder.deliveryAddress.fullName && (
                <Text style={styles.addressText}>
                  <Text style={styles.addressLabel}>Name: </Text>
                  {localOrder.deliveryAddress.fullName}
                </Text>
              )}
              {localOrder.deliveryAddress.contactPhone && (
                <Text style={styles.addressText}>
                  <Text style={styles.addressLabel}>Phone: </Text>
                  {localOrder.deliveryAddress.contactPhone}
                </Text>
              )}
              {localOrder.deliveryAddress.addressLine1 && (
                <Text style={styles.addressText}>
                  <Text style={styles.addressLabel}>Address: </Text>
                  {localOrder.deliveryAddress.addressLine1}
                </Text>
              )}
              {localOrder.deliveryAddress.landmark && (
                <Text style={styles.addressText}>
                  <Text style={styles.addressLabel}>Landmark: </Text>
                  {localOrder.deliveryAddress.landmark}
                </Text>
              )}
              {(localOrder.deliveryAddress.city ||
                localOrder.deliveryAddress.state ||
                localOrder.deliveryAddress.pincode) && (
                <Text style={styles.addressText}>
                  {[
                    localOrder.deliveryAddress.city,
                    localOrder.deliveryAddress.state,
                    localOrder.deliveryAddress.pincode,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
              )}
            </View>
          ) : (
            <Text style={styles.addressText}>
              {typeof localOrder.deliveryAddress === 'string'
                ? localOrder.deliveryAddress
                : 'Address not available'}
            </Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Payment Summary</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Method</Text>
              <Text style={styles.infoValue}>{localOrder.paymentMethod}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Total Amount</Text>
              <Text style={styles.totalAmount}>Rs {localOrder.total.toFixed(2)}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Seller Actions</Text>

          {/* Normal fulfilment flow */}
          {localOrder.status === 'pending' && (
            <Pressable
              style={styles.actionBtn}
              onPress={() => handleStatusUpdate('processing')}
            >
              <Text style={styles.actionBtnText}>Accept & Mark Processing</Text>
            </Pressable>
          )}

          {localOrder.status === 'processing' && (
            <Pressable
              style={[styles.actionBtn, styles.deliveredBtn]}
              onPress={() => handleStatusUpdate('shipped')}
            >
              <Text style={[styles.actionBtnText, styles.deliveredBtnText]}>
                Mark as On the Way
              </Text>
            </Pressable>
          )}

          {localOrder.status === 'shipped' && (
            <Pressable
              style={[styles.actionBtn, styles.deliveredBtn]}
              onPress={() => handleStatusUpdate('delivered')}
            >
              <Text style={[styles.actionBtnText, styles.deliveredBtnText]}>
                Mark as Delivered
              </Text>
            </Pressable>
          )}

          {/* When buyer has requested return */}
          {(localOrder.status === 'return_requested' || localOrder.returnRequest) && (
            <Pressable
              style={[styles.actionBtn, styles.secondaryBtn]}
              onPress={() => navigation.navigate('SellerReturnResolution', { order: localOrder })}
            >
              <Text style={styles.secondaryText}>
                {localOrder.returnRequest?.status === 'pending'
                  ? 'Review Return Request'
                  : 'View Return Details'}
              </Text>
            </Pressable>
          )}
          {localOrder.status === 'complaint' && (
            <Pressable
              style={[styles.actionBtn, styles.secondaryBtn]}
              onPress={() => navigation.navigate('SellerComplaintResolution', { order: localOrder })}
            >
              <Text style={styles.secondaryText}>Open Complaint Details</Text>
            </Pressable>
          )}

          {/* Cancel from seller side while open */}
          {(localOrder.status === 'pending' ||
            localOrder.status === 'processing' ||
            localOrder.status === 'shipped') && (
            <Pressable
              style={[styles.actionBtn, styles.cancelBtn]}
              onPress={handleCancel}
            >
              <Text style={[styles.actionBtnText, styles.cancelBtnText]}>
                Cancel Order
              </Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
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
    color: '#1b72ff',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1b365d',
  },
  headerSpacer: {
    width: 40,
    height: 40,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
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
  orderHeaderCompact: {
    flexDirection: 'column',
    gap: 10,
  },
  orderId: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1b365d',
  },
  orderDate: {
    fontSize: 13,
    color: '#6c7c89',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    alignSelf: 'flex-start',
    marginLeft: 12,
  },
  statusBadgeCompact: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statusText: {
    fontSize: 12,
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
    color: '#1b365d',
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
    backgroundColor: '#eef4ff',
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
    color: '#1b365d',
    marginBottom: 2,
  },
  itemUnit: {
    fontSize: 13,
    color: '#6c7c89',
  },
  itemRight: {
    alignItems: 'flex-end',
  },
  itemQty: {
    fontSize: 13,
    color: '#6c7c89',
    marginBottom: 2,
  },
  itemTotal: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1b72ff',
  },
  addressText: {
    fontSize: 14,
    color: '#4a4a4a',
    lineHeight: 22,
    marginBottom: 6,
  },
  addressLabel: {
    fontWeight: '600',
    color: '#1b365d',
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
    color: '#6c7c89',
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 14,
    color: '#1b365d',
    fontWeight: '600',
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1b72ff',
  },
  actionBtn: {
    backgroundColor: '#1b72ff',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  secondaryBtn: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d7dde4',
  },
  secondaryText: {
    color: '#1b365d',
    fontWeight: '700',
    fontSize: 15,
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
    backgroundColor: '#1b72ff',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 16,
  },
  backBtnText: {
    color: '#fff',
    fontWeight: '600',
  },
});


