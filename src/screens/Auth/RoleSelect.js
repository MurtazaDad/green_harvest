import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, ImageBackground, ActivityIndicator, StatusBar } from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuthContext } from '../../context/AuthContext';

export default function RoleSelect() {
  const navigation = useNavigation();
  const route = useRoute();
  const { setRole, register, user } = useAuthContext();
  const registrationData = route.params?.registrationData;
  const [loading, setLoading] = useState(false);
  const AUTH_BG = { uri: 'https://i.pinimg.com/1200x/51/bc/9d/51bc9d25441a347e54b45d82b1b10d6a.jpg' };

  const choose = async (value) => {
    try {
      setLoading(true);
      
      // If user is already logged in, just set role and navigate
      if (user) {
        setRole(value);
        navigateToDashboard(value);
        return;
      }

      // If registration data exists, complete registration
      if (registrationData) {
        await register({ ...registrationData, role: value });
        navigateToDashboard(value);
      } else {
        // Just set role for existing user
        setRole(value);
        navigateToDashboard(value);
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to set role',
        position: 'top',
      });
    } finally {
      setLoading(false);
    }
  };

  const navigateToDashboard = (role) => {
    if (role === 'farmer') {
      navigation.reset({ index: 0, routes: [{ name: 'FarmerDashboard' }] });
    } else if (role === 'seller') {
      navigation.reset({ index: 0, routes: [{ name: 'SellerDashboard' }] });
    } else if (role === 'mentor') {
      navigation.reset({ index: 0, routes: [{ name: 'MentorDashboard' }] });
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
            <StatusBar translucent={true} barStyle={'light-content'} backgroundColor={'transparent'} />

      <ImageBackground
        source={AUTH_BG}
        style={styles.bg}
        resizeMode="cover"
        imageStyle={styles.bgImage}
      >
        <View style={styles.overlay} />
        <View style={styles.container}>
          <Text style={styles.title}>Your Role</Text>
          <Text style={styles.subtitle}>Choose whether you are a Farmer, Seller or Mentor</Text>

          <TouchableOpacity 
            style={[styles.card, styles.farmer, loading && styles.cardDisabled]} 
            onPress={() => choose('farmer')}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.cardText}>Farmer</Text>}
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.card, styles.seller, loading && styles.cardDisabled]} 
            onPress={() => choose('seller')}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.cardText}>Seller</Text>}
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.card, styles.mentor, loading && styles.cardDisabled]} 
            onPress={() => choose('mentor')}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.cardText}>Mentor</Text>}
          </TouchableOpacity>
        </View>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'white' },
  bg: { flex: 1 },
  bgImage: { opacity: 0.6 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '800', color: 'white', marginBottom: 4 },
  subtitle: { color: '#f2f2f2', marginBottom: 16 },
  card: {
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    marginVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  farmer: {},
  seller: {},
  mentor: {},
  cardText: { fontSize: 18, fontWeight: '700', color: '#ffffff' },
  cardDisabled: { opacity: 0.6 },
});


