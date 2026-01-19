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

export default function SellerComplaintResolution() {
  const navigation = useNavigation();
  const route = useRoute();
  const order = route.params?.order;
  const { resolveComplaint } = useOrder();
  const [note, setNote] = useState('');

  if (!order) {
    return null;
  }

  const handleResolve = async () => {
    if (!note.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Resolution required',
        text2: 'Please provide a resolution note.',
        position: 'top',
      });
      return;
    }

    try {
      const orderId = order._id || order.id;
      await resolveComplaint(orderId, note.trim());
      Toast.show({
        type: 'success',
        text1: 'Complaint Resolved',
        text2: 'Your response to the complaint has been recorded. The farmer will be notified.',
        position: 'top',
      });
      setTimeout(() => navigation.goBack(), 2000);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to resolve complaint',
        position: 'top',
      });
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.headerBtnText}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Complaint (Seller)</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.orderId}>Order #{order.id}</Text>
        <Text style={styles.subtitle}>
          Write how you will resolve the buyer&apos;s complaint (replacement, refund, support call, etc.).
        </Text>

        <View style={styles.field}>
          <Text style={styles.label}>Resolution / Response</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Example: We will send a replacement tomorrow and arrange pickup for the damaged items..."
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={4}
          />
        </View>

        <Pressable
          style={({ pressed }) => [styles.primaryBtn, pressed && styles.btnPressed]}
          onPress={handleResolve}
        >
          <Text style={styles.primaryText}>Save Complaint Response</Text>
        </Pressable>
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
  primaryBtn: {
    marginTop: 8,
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
  btnPressed: { opacity: 0.9 },
});


