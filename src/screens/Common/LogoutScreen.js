import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Pressable,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuthContext } from '../../context/AuthContext';

// role prop (farmer | seller | mentor) will just change the label text
export default function LogoutScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { logout } = useAuthContext();

  const role = route.params?.role || 'user';

  const roleLabel =
    role === 'farmer' ? 'Farmer' : role === 'seller' ? 'Seller' : role === 'mentor' ? 'Mentor' : 'User';

  const handleLogout = () => {
    logout();
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.card}>
        <Text style={styles.icon}>🔒</Text>
        <Text style={styles.title}>Logout from {roleLabel} account?</Text>
        <Text style={styles.subtitle}>
          You will be taken back to the login screen. You can log in again anytime.
        </Text>

        <Pressable
          style={({ pressed }) => [styles.primaryBtn, pressed && styles.btnPressed]}
          onPress={handleLogout}
        >
          <Text style={styles.primaryText}>Yes, Logout</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.secondaryBtn, pressed && styles.btnPressed]}
          onPress={handleCancel}
        >
          <Text style={styles.secondaryText}>Cancel</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f7f9fb',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
  },
  icon: {
    fontSize: 50,
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1b365d',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13,
    color: '#6c7c89',
    textAlign: 'center',
    marginBottom: 24,
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: '#d32f2f',
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  primaryText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  secondaryBtn: {
    width: '100%',
    backgroundColor: '#f5f7fb',
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryText: {
    color: '#1b365d',
    fontWeight: '700',
    fontSize: 15,
  },
  btnPressed: { opacity: 0.9 },
});


