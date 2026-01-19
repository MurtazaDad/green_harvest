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

export default function ComplaintForm() {
  const navigation = useNavigation();
  const route = useRoute();
  const order = route.params?.order;
  const { submitComplaint } = useOrder();
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');

  if (!order) {
    return null;
  }

  const handleSubmit = async () => {
    if (!subject.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Subject required',
        text2: 'Please enter a short subject for your complaint.',
        position: 'top',
      });
      return;
    }

    try {
      const orderId = order._id || order.id;
      await submitComplaint(orderId, {
        subject: subject.trim(),
        details: details.trim(),
        category: 'other',
        priority: 'medium'
      });
      Toast.show({
        type: 'success',
        text1: 'Complaint Submitted',
        text2: 'Your complaint has been sent to the seller. They will contact you soon.',
        position: 'top',
      });
      setTimeout(() => navigation.goBack(), 2000);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to submit complaint',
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
        <Text style={styles.headerTitle}>Raise a Complaint</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.orderId}>Order #{order.id}</Text>
        <Text style={styles.subtitle}>
          Describe the issue with your order so the seller can help you quickly.
        </Text>

        <View style={styles.field}>
          <Text style={styles.label}>Complaint subject</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Damaged package, wrong quantity..."
            value={subject}
            onChangeText={setSubject}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Details</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Explain what went wrong and what you expect as a resolution."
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
          <Text style={styles.submitText}>Submit Complaint</Text>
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
    height: 130,
    textAlignVertical: 'top',
  },
  submitBtn: {
    marginTop: 8,
    backgroundColor: '#d32f2f',
    borderRadius: 20,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  submitPressed: { opacity: 0.9 },
});


