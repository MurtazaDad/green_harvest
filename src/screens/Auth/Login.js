import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ImageBackground,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuthContext } from '../../context/AuthContext';
import { openSupportWhatsApp } from '../../utils/support';

export default function Login() {
  const navigation = useNavigation();
  const { login } = useAuthContext();
  const AUTH_BG = { uri: 'https://i.pinimg.com/736x/9b/23/92/9b2392238f4543eff5c9faae54928be4.jpg' }; // provided plant image
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const onLogin = async () => {
    setError('');
    if (!email || !password) {
      setError('Email and password are required');
      return;
    }
    try {
      setLoading(true);
      const response = await login({ email, password });
      
      // Navigate based on user role
      if (response.user.role === 'farmer') {
        navigation.reset({ index: 0, routes: [{ name: 'FarmerDashboard' }] });
      } else if (response.user.role === 'seller') {
        navigation.reset({ index: 0, routes: [{ name: 'SellerDashboard' }] });
      } else if (response.user.role === 'mentor') {
        navigation.reset({ index: 0, routes: [{ name: 'MentorDashboard' }] });
      } else {
        navigation.navigate('RoleSelect');
      }
    } catch (e) {
      setError(e?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
            <StatusBar translucent={true} barStyle={'light-content'} backgroundColor={'transparent'} />

      <ImageBackground source={AUTH_BG} style={styles.bg} resizeMode="cover" imageStyle={styles.bgImage}>
        <View style={styles.overlay} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.container}
        >
          <Text style={styles.title}>Welcome back</Text>
          {!!error && <Text style={styles.error}>{error}</Text>}

          <TextInput
            placeholder="Email"
            placeholderTextColor="#e7e7e7"
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <View style={styles.passwordContainer}>
            <TextInput
              placeholder="Password"
              placeholderTextColor="#e7e7e7"
              style={styles.passwordInput}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setShowPassword(!showPassword)}
            >
              <Text style={styles.eyeText}>{showPassword ? '👁️' : '👁️‍🗨️'}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={onLogin}
            disabled={loading}
          >
            <Text style={styles.buttonText}>{loading ? 'Signing in...' : 'Login'}</Text>
          </TouchableOpacity>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>New here?</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={styles.link}> Create an account</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.forgotPasswordBtn}
            onPress={() => navigation.navigate('ForgotPassword')}
          >
            <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.supportBtn}
            onPress={openSupportWhatsApp}
          >
            <Text style={styles.supportText}>Contact Support on WhatsApp</Text>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'white' },
  bg: { flex: 1 },
  bgImage: { opacity: 0.60 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 24, color: 'white' },
  error: { color: '#ffb3b3', marginBottom: 12 },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 12,
    color: '#fff', // White text color
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#fff', // White text color
  },
  eyeButton: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  eyeText: {
    fontSize: 20,
  },
  button: {
    backgroundColor: 'rgba(25, 135, 84, 0.72)',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: '700' },
  footerRow: { flexDirection: 'row', marginTop: 16, justifyContent: 'center' },
  footerText: { color: '#f2f2f2' },
  link: { color: '#8ad6ff', fontWeight: '600' },
  forgotPasswordBtn: {
    marginTop: 16,
    alignItems: 'center',
  },
  forgotPasswordText: {
    color: '#8ad6ff',
    fontWeight: '600',
    fontSize: 14,
  },
  supportBtn: {
    marginTop: 12,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  supportText: {
    color: '#e2ffef',
    fontWeight: '600',
    fontSize: 14,
  },
});


