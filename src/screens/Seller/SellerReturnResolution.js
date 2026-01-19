import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  Pressable,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useOrder } from '../../context/OrderContext';

export default function SellerReturnResolution() {
  const navigation = useNavigation();
  const route = useRoute();
  const order = route.params?.order;
  const { updateReturnStatus } = useOrder();
  const [note, setNote] = useState('');

  if (!order) {
    return null;
  }

  const handleApprove = async () => {
    try {
      const orderId = order._id || order.id;
      await updateReturnStatus(orderId, 'approved');
      Toast.show({
        type: 'success',
        text1: 'Return Approved',
        text2: 'The return request has been approved. The farmer will be notified.',
        position: 'top',
      });
      setTimeout(() => navigation.goBack(), 2000);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to approve return',
        position: 'top',
      });
    }
  };

  const handleReject = async () => {
    if (!note.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Note required',
        text2: 'Please add a note explaining why the return is rejected.',
        position: 'top',
      });
      return;
    }
    
    try {
      const orderId = order._id || order.id;
      await updateReturnStatus(orderId, 'rejected', note.trim());
      Toast.show({
        type: 'success',
        text1: 'Return Rejected',
        text2: 'The return request has been rejected. The farmer will be notified.',
        position: 'top',
      });
      setTimeout(() => navigation.goBack(), 2000);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to reject return',
        position: 'top',
      });
    }
  };

  const orderNumber = order.orderNumber || order.id || order._id;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.headerBtnText}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Return Request (Seller)</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.orderId}>Order #{orderNumber}</Text>
        
        {order.returnRequest && (
          <View style={styles.returnInfo}>
            <Text style={styles.returnLabel}>Return Reason:</Text>
            <Text style={styles.returnText}>{order.returnRequest.reason}</Text>
            
            {order.returnRequest.details && (
              <>
                <Text style={[styles.returnLabel, { marginTop: 12 }]}>Additional Details:</Text>
                <Text style={styles.returnText}>{order.returnRequest.details}</Text>
              </>
            )}
            
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>
                Status: {order.returnRequest.status === 'pending' ? 'Pending Review' : 
                         order.returnRequest.status === 'approved' ? 'Approved' : 'Rejected'}
              </Text>
            </View>
          </View>
        )}

        <Text style={styles.subtitle}>
          Review the return request and approve or reject it.
        </Text>

        <View style={styles.field}>
          <Text style={styles.label}>Note (required for rejection)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Add notes about your decision..."
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={4}
          />
        </View>

        {order.returnRequest && order.returnRequest.status === 'pending' && (
          <View style={styles.buttonRow}>
            <Pressable
              style={({ pressed }) => [styles.rejectBtn, pressed && styles.btnPressed]}
              onPress={handleReject}
            >
              <Text style={styles.rejectText}>Reject Return</Text>
            </Pressable>
            
            <Pressable
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.btnPressed]}
              onPress={handleApprove}
            >
              <Text style={styles.primaryText}>Approve Return</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f7f9fb' },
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
  headerBtnText: { fontSize: 20, color: '#1b72ff' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1b365d' },
  headerSpacer: { width: 40, height: 40 },
  scroll: { flex: 1 },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  orderId: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1b365d',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: '#6c7c89',
    marginBottom: 20,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    color: '#6c7c89',
    marginBottom: 6,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d7dde4',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#000',
  },
  textArea: {
    height: 130,
    textAlignVertical: 'top',
  },
  returnInfo: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e4e4e4',
  },
  returnLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6c7c89',
    marginBottom: 4,
  },
  returnText: {
    fontSize: 14,
    color: '#1b365d',
    lineHeight: 20,
  },
  statusBadge: {
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f0f4f8',
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1b365d',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#1b72ff',
    borderRadius: 22,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  rejectBtn: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 22,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#dc3545',
  },
  rejectText: {
    color: '#dc3545',
    fontWeight: '700',
    fontSize: 15,
  },
  btnPressed: { opacity: 0.9 },
});


