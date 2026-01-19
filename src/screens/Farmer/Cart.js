import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  Pressable,
  Alert,
  ScrollView,
  Image,
  Platform,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation } from '@react-navigation/native';
import { useCart } from '../../context/CartContext';
import { useOrder } from '../../context/OrderContext';

const DELIVERY_CHARGES_PER_ITEM = 50;

export default function Cart() {
  const navigation = useNavigation();
  const { cartItems, updateQuantity, removeFromCart, clearCart, totalPrice, totalItems, refreshCart } = useCart();
  const { createOrder } = useOrder();
  
  const bottomBarHeight = useMemo(() => (Platform.OS === 'ios' ? 92 : 78), []);
  
  // Form state
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Calculate delivery charges based on number of items in cart
  const deliveryCharges = useMemo(() => {
    return totalItems * DELIVERY_CHARGES_PER_ITEM;
  }, [totalItems]);
  
  // Calculate grand total including delivery charges
  const grandTotal = useMemo(() => {
    return totalPrice + deliveryCharges;
  }, [totalPrice, deliveryCharges]);

  const handleCheckout = async () => {
    if (cartItems.length === 0) {
      Toast.show({
        type: 'error',
        text1: 'Cart Empty',
        text2: 'Please add items to cart first.',
        position: 'top',
      });
      return;
    }
    
    // Refresh cart to ensure we have latest data with populated sellerId
    try {
      await refreshCart();
    } catch (error) {
      console.error('Error refreshing cart:', error);
    }
    
    setShowCheckoutModal(true);
  };

  const handleSubmitOrder = async () => {
    // Validate form fields
    if (!fullName.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Validation Error',
        text2: 'Please enter your full name',
        position: 'top',
      });
      return;
    }
    if (!phone.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Validation Error',
        text2: 'Please enter your phone number',
        position: 'top',
      });
      return;
    }
    if (!city.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Validation Error',
        text2: 'Please enter your city',
        position: 'top',
      });
      return;
    }
    if (!address.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Validation Error',
        text2: 'Please enter your address',
        position: 'top',
      });
      return;
    }
    if (!landmark.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Validation Error',
        text2: 'Please enter a landmark',
        position: 'top',
      });
      return;
    }

    try {
      setIsSubmitting(true);
      
              // Get seller ID from first item (assuming all items from same seller)
      // Check multiple possible locations for sellerId
      const firstItem = cartItems[0];
      const sellerId = firstItem?.sellerId?._id 
        || firstItem?.sellerId?.id 
        || firstItem?.sellerId
        || firstItem?.productId?.sellerId?._id
        || firstItem?.productId?.sellerId?.id
        || firstItem?.productId?.sellerId
        || firstItem?.productId?.seller?._id
        || firstItem?.productId?.seller?.id
        || firstItem?.productId?.seller;
      
      console.log('🔍 Seller ID extraction:', {
        sellerId,
        firstItem: firstItem ? {
          hasSellerId: !!firstItem.sellerId,
          hasProductId: !!firstItem.productId,
          productIdSellerId: firstItem.productId?.sellerId,
          productIdSeller: firstItem.productId?.seller,
        } : 'No items',
      });
              
              if (!sellerId) {
                Toast.show({
                  type: 'error',
                  text1: 'Error',
                  text2: 'Unable to determine seller. Please try again.',
                  position: 'top',
                });
        setIsSubmitting(false);
                return;
              }

              // Create order from cart items
              const newOrder = await createOrder({
                sellerId,
                items: cartItems.map(item => ({
                  productId: item.productId?._id || item.productId?.id || item.productId || item.id,
                  quantity: item.quantity,
                  price: item.price || item.productId?.price,
                })),
        deliveryCharges: deliveryCharges,
                deliveryAddress: {
          addressLine1: address.trim(),
          city: city.trim(),
          landmark: landmark.trim(),
          contactPhone: phone.trim(),
          fullName: fullName.trim(),
                },
        note: note.trim() || undefined,
                paymentMethod: 'cash_on_delivery',
                fromCart: true,
              });
              
              await clearCart();
      
      // Reset form
      setFullName('');
      setPhone('');
      setCity('');
      setAddress('');
      setLandmark('');
      setNote('');
      setShowCheckoutModal(false);
              
              Toast.show({
                type: 'success',
                text1: 'Success',
                text2: `Order #${newOrder.orderNumber || newOrder._id || newOrder.id} placed successfully!`,
                position: 'top',
              });
              setTimeout(() => navigation.navigate('Orders'), 2000);
            } catch (error) {
              Toast.show({
                type: 'error',
                text1: 'Error',
                text2: error.message || 'Failed to create order',
                position: 'top',
              });
    } finally {
      setIsSubmitting(false);
            }
  };

  const handleRemove = (item) => {
    // Get the correct product ID for removal
    const productId = item.productId?._id 
      || item.productId?.id 
      || item.productId 
      || item._id 
      || item.id;
    const product = item.productId || item;
    const itemName = item.productName || item.name || product.name || 'this item';
    
    Alert.alert('Remove Item', `Remove ${itemName} from cart?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => removeFromCart(productId),
      },
    ]);
  };

  const renderCartItem = ({ item }) => {
    const itemTotal = ((item.price || 0) * (item.quantity || 1)).toFixed(2);
    // Get image from item or productId (nested product object)
    const product = item.productId || item;
    const productImage = (product.images && product.images.length > 0 && product.images[0]) 
      || product.image 
      || product.imageUrl 
      || (item.images && item.images.length > 0 && item.images[0])
      || item.image 
      || item.imageUrl;
    const productEmoji = product.emoji || item.emoji;
    
    // Get the correct product ID - check multiple possible locations
    const productId = item.productId?._id 
      || item.productId?.id 
      || item.productId 
      || item._id 
      || item.id;
    
    const currentQuantity = item.quantity || 1;
    
    return (
      <View style={styles.cartItem}>
        <View style={styles.itemLeft}>
          <View style={styles.emojiBox}>
            {productImage ? (
              <Image
                source={{ uri: productImage }}
                style={styles.productImage}
                resizeMode="cover"
              />
            ) : (
              <Text style={styles.emoji}>{productEmoji || '🌾'}</Text>
            )}
          </View>
          <View style={styles.itemInfo}>
            <Text style={styles.itemName}>{item.productName || item.name || product.name || 'Product'}</Text>
            <Text style={styles.itemPrice}>
              Rs {item.price || product.price || 0} / {item.unit || product.unit || 'unit'}
            </Text>
            <Text style={styles.itemTotal}>Rs {itemTotal}</Text>
          </View>
        </View>

        <View style={styles.itemRight}>
          <View style={styles.quantityControls}>
            <Pressable
              style={styles.qtyBtn}
              onPress={() => {
                const newQty = Math.max(0, currentQuantity - 1);
                if (newQty === 0) {
                  handleRemove(item);
                } else {
                  updateQuantity(productId, newQty);
                }
              }}
            >
              <Text style={styles.qtyBtnText}>−</Text>
            </Pressable>
            <Text style={styles.quantity}>{currentQuantity}</Text>
            <Pressable
              style={styles.qtyBtn}
              onPress={() => {
                updateQuantity(productId, currentQuantity + 1);
              }}
            >
              <Text style={styles.qtyBtnText}>+</Text>
            </Pressable>
          </View>
          <Pressable
            style={styles.removeBtn}
            onPress={() => handleRemove(item)}
          >
            <Text style={styles.removeBtnText}>Remove</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  if (cartItems.length === 0) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🛒</Text>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptySubtitle}>
            Add products to your cart to get started
          </Text>
          <Pressable
            style={styles.shopBtn}
            onPress={() => navigation.navigate('ProductList')}
          >
            <Text style={styles.shopBtnText}>Browse Products</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Shopping Cart</Text>
        <Text style={styles.itemCount}>{totalItems} items</Text>
      </View>

      <FlatList
        data={cartItems}
        renderItem={renderCartItem}
        keyExtractor={(item) => item._id || item.id || item.productId?._id || item.productId?.id || String(Math.random())}
        contentContainerStyle={[styles.listContent, { paddingBottom: bottomBarHeight + 200 }]}
        showsVerticalScrollIndicator={false}
      />

      <View style={[styles.footer, { bottom: 0 }]}>
        <View style={styles.summary}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>Rs {totalPrice.toFixed(2)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Delivery ({totalItems} {totalItems === 1 ? 'item' : 'items'})</Text>
            <Text style={styles.summaryValue}>Rs {deliveryCharges.toFixed(2)}</Text>
          </View>
          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>Rs {grandTotal.toFixed(2)}</Text>
          </View>
        </View>

        <View style={styles.actionButtons}>
          <Pressable
            style={styles.clearBtn}
            onPress={() => {
              Alert.alert(
                'Clear Cart',
                'Are you sure you want to clear all items?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Clear', style: 'destructive', onPress: clearCart },
                ]
              );
            }}
          >
            <Text style={styles.clearBtnText}>Clear Cart</Text>
          </Pressable>
          <Pressable style={styles.checkoutBtn} onPress={handleCheckout}>
            <Text style={styles.checkoutBtnText}>Checkout</Text>
          </Pressable>
        </View>
      </View>

      {/* Checkout Modal */}
      <Modal
        visible={showCheckoutModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCheckoutModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Delivery Details</Text>
              <Pressable
                onPress={() => setShowCheckoutModal(false)}
                style={styles.closeButton}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </Pressable>
            </View>

            <ScrollView 
              style={styles.modalScrollView}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.formGroup}>
                <Text style={styles.label}>Full Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your full name"
                  placeholderTextColor="#999"
                  value={fullName}
                  onChangeText={setFullName}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Phone Number *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your phone number"
                  placeholderTextColor="#999"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>City *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your city"
                  placeholderTextColor="#999"
                  value={city}
                  onChangeText={setCity}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Address *</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Enter your complete address"
                  placeholderTextColor="#999"
                  value={address}
                  onChangeText={setAddress}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Landmark *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter a nearby landmark"
                  placeholderTextColor="#999"
                  value={landmark}
                  onChangeText={setLandmark}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Note (Optional)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Add any additional notes for delivery..."
                  placeholderTextColor="#999"
                  value={note}
                  onChangeText={setNote}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View style={styles.orderSummaryBox}>
                <Text style={styles.orderSummaryTitle}>Order Summary</Text>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Subtotal</Text>
                  <Text style={styles.summaryValue}>Rs {totalPrice.toFixed(2)}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Delivery ({totalItems} {totalItems === 1 ? 'item' : 'items'})</Text>
                  <Text style={styles.summaryValue}>Rs {deliveryCharges.toFixed(2)}</Text>
                </View>
                <View style={[styles.summaryRow, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalValue}>Rs {grandTotal.toFixed(2)}</Text>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <Pressable
                style={[styles.modalCancelBtn, isSubmitting && styles.modalBtnDisabled]}
                onPress={() => setShowCheckoutModal(false)}
                disabled={isSubmitting}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalSubmitBtn, isSubmitting && styles.modalBtnDisabled]}
                onPress={handleSubmitOrder}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.modalSubmitBtnText}>Place Order</Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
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
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e4e4e4',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#145c3a',
  },
  itemCount: {
    fontSize: 14,
    color: '#6c757d',
    marginTop: 4,
  },
  listContent: {
    padding: 16,
    paddingBottom: 200,
    
  },
  cartItem: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  itemLeft: {
    flexDirection: 'row',
    flex: 1,
  },
  emojiBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#e0ffe9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    overflow: 'hidden',
  },
  emoji: {
    fontSize: 28,
  },
  productImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#145c3a',
    marginBottom: 4,
  },
  itemDescription: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 4,
    lineHeight: 16,
  },
  itemPrice: {
    fontSize: 13,
    color: '#6c757d',
    marginBottom: 4,
  },
  itemTotal: {
    fontSize: 15,
    fontWeight: '700',
    color: '#289672',
  },
  itemRight: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 20,
    marginBottom: 8,
  },
  qtyBtn: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyBtnText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#289672',
  },
  quantity: {
    width: 40,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
    color: '#145c3a',
    
  },
  removeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#fee',
  },
  removeBtnText: {
    color: '#d32f2f',
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e4e4e4',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    marginBottom: 0,
  },
  summary: {
    marginBottom: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6c757d',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#145c3a',
  },
  totalRow: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e4e4e4',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#145c3a',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#289672',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    
  },
  clearBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  clearBtnText: {
    color: '#6c757d',
    fontWeight: '700',
    fontSize: 15,
  },
  checkoutBtn: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#289672',
    alignItems: 'center',
  },
  checkoutBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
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
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e4e4e4',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#145c3a',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#666',
    fontWeight: 'bold',
  },
  modalScrollView: {
    maxHeight: '70%',
  },
  formGroup: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#145c3a',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e4e4e4',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#fff',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  orderSummaryBox: {
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 20,
    padding: 16,
    backgroundColor: '#f6fff8',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0ffe9',
  },
  orderSummaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#145c3a',
    marginBottom: 12,
  },
  modalFooter: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 10,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#e4e4e4',
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  modalCancelBtnText: {
    color: '#6c757d',
    fontWeight: '700',
    fontSize: 16,
  },
  modalSubmitBtn: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#289672',
    alignItems: 'center',
  },
  modalSubmitBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  modalBtnDisabled: {
    opacity: 0.6,
  },
});

