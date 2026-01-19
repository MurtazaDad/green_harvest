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

export default function ReturnRequest() {
  const navigation = useNavigation();
  const route = useRoute();
  const order = route.params?.order;
  const { submitReturnRequest } = useOrder();
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');

  if (!order) {
    return null;
  }

  const handleSubmit = async () => {
    if (!reason.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Reason required',
        text2: 'Please enter a reason for return.',
        position: 'top',
      });
      return;
    }

    try {
      const orderId = order._id || order.id;
      await submitReturnRequest(orderId, {
        reason: reason.trim(),
        details: details.trim(),
      });
      
      Toast.show({
        type: 'success',
        text1: 'Return Request Submitted',
        text2: 'Your return request has been submitted. The seller will review and respond soon.',
        position: 'top',
      });
      setTimeout(() => navigation.goBack(), 2000);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to submit return request',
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
        <Text style={styles.headerTitle}>Return Order</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.orderId}>Order #{orderNumber}</Text>
        <Text style={styles.subtitle}>
          Tell us why you want to return this order. Your request will be shared with the seller.
        </Text>

        <View style={styles.field}>
          <Text style={styles.label}>Reason for return</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Wrong item, damaged product, quality issue..."
            value={reason}
            onChangeText={setReason}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Additional details (optional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Add any extra information that can help the seller."
            value={details}
            onChangeText={setDetails}
            multiline
            numberOfLines={4}
          />
        </View>

        <Pressable
          style={({ pressed }) => [styles.submitBtn, pressed && styles.submitPressed]}
          onPress={handleSubmit}
        >
          <Text style={styles.submitText}>Submit Return Request</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f6fff8' },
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
  headerBtnText: { fontSize: 20, color: '#289672' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#145c3a' },
  headerSpacer: { width: 40, height: 40 },
  scroll: { flex: 1 },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  orderId: {
    fontSize: 16,
    fontWeight: '700',
    color: '#145c3a',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: '#6c757d',
    marginBottom: 20,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    color: '#6c757d',
    marginBottom: 6,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d7e2d9',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#000',
  },
  textArea: {
    height: 110,
    textAlignVertical: 'top',
  },
  submitBtn: {
    marginTop: 8,
    backgroundColor: '#289672',
    borderRadius: 20,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  submitPressed: {
    opacity: 0.9,
  },
});


