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
  ActivityIndicator,
  ScrollView,
  StatusBar,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation } from '@react-navigation/native';
import * as authService from '../../services/authService';

const SECURITY_QUESTIONS = [
  { id: 'nickname', question: 'What is your nickname?', placeholder: 'Enter your nickname' },
  { id: 'bestFriend', question: 'What is your best friend’s name?', placeholder: 'Enter best friend name' },
  { id: 'oldSchool', question: 'What is the name of your old (previous) school?', placeholder: 'Enter old school name' },
  { id: 'birthPlace', question: 'Where were you born?', placeholder: 'Enter birth place' },
  { id: 'favoriteFood', question: 'What is your favorite food?', placeholder: 'Enter favorite food' },
  { id: 'petName', question: 'What is your pet’s name? (if you have one)', placeholder: 'Enter pet name' },
];

export default function ForgotPassword() {
  const navigation = useNavigation();
  const AUTH_BG = { uri: 'https://i.pinimg.com/736x/9b/23/92/9b2392238f4543eff5c9faae54928be4.jpg' };
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: email, 2: security question, 3: new password
  const [securityQuestion, setSecurityQuestion] = useState(null);
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleSendEmail = async () => {
    if (!email.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Please enter your email address',
        position: 'top',
      });
      return;
    }

    try {
      setLoading(true);
      const response = await authService.forgotPassword(email.trim());
      setSecurityQuestion(response.securityQuestion);
      setStep(2);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to verify email',
        position: 'top',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAnswer = async () => {
    if (!securityAnswer.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Please enter your answer',
        position: 'top',
      });
      return;
    }

    try {
      setLoading(true);
      const response = await authService.verifySecurityAnswer(
        email.trim(), 
        securityQuestion.id, 
        securityAnswer.trim()
      );
      setResetToken(response.resetToken);
      setStep(3);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Incorrect answer. Please try again.',
        position: 'top',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword || !confirmPassword) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Please fill all fields',
        position: 'top',
      });
      return;
    }

    if (newPassword.length < 8) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Password must be at least 8 characters long',
        position: 'top',
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Passwords do not match',
        position: 'top',
      });
      return;
    }

    try {
      setLoading(true);
      await authService.resetPassword(
        email.trim(), 
        securityQuestion.id, 
        securityAnswer.trim(), 
        newPassword,
        resetToken
      );
      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: 'Password reset successfully! You can now login with your new password.',
        position: 'top',
      });
      setTimeout(() => navigation.navigate('Login'), 2000);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to reset password',
        position: 'top',
      });
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <>
      <Text style={styles.title}>Forgot Password?</Text>
      <Text style={styles.subtitle}>
        Enter your email address and we'll ask you a security question to verify your identity.
      </Text>

      <TextInput
        placeholder="Email"
        placeholderTextColor="#e7e7e7"
        style={[styles.input, { color: '#000' }]}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleSendEmail}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Continue</Text>
        )}
      </TouchableOpacity>
    </>
  );

  const renderStep2 = () => (
    <>
      <Text style={styles.title}>Security Question</Text>
      <Text style={styles.subtitle}>
        Please answer the security question you set during registration.
      </Text>

      <View style={styles.questionBox}>
        <Text style={styles.questionText}>{securityQuestion?.question}</Text>
      </View>

      <TextInput
        placeholder="Enter your answer"
        placeholderTextColor="#e7e7e7"
        style={[styles.input, { color: '#000' }]}
        value={securityAnswer}
        onChangeText={setSecurityAnswer}
        autoCapitalize="words"
      />

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleVerifyAnswer}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Verify Answer</Text>
        )}
      </TouchableOpacity>
    </>
  );

  const renderStep3 = () => (
    <>
      <Text style={styles.title}>Reset Password</Text>
      <Text style={styles.subtitle}>Enter your new password below.</Text>

      <View style={styles.passwordContainer}>
        <TextInput
          placeholder="New Password (min 8 characters)"
          placeholderTextColor="#e7e7e7"
          style={styles.passwordInput}
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry={!showNewPassword}
          autoCapitalize="none"
        />
        <TouchableOpacity
          style={styles.eyeButton}
          onPress={() => setShowNewPassword(!showNewPassword)}
        >
          <Text style={styles.eyeText}>{showNewPassword ? '👁️' : '👁️‍🗨️'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.passwordContainer}>
        <TextInput
          placeholder="Confirm New Password"
          placeholderTextColor="#e7e7e7"
          style={styles.passwordInput}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry={!showConfirmPassword}
          autoCapitalize="none"
        />
        <TouchableOpacity
          style={styles.eyeButton}
          onPress={() => setShowConfirmPassword(!showConfirmPassword)}
        >
          <Text style={styles.eyeText}>{showConfirmPassword ? '👁️' : '👁️‍🗨️'}</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleResetPassword}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Reset Password</Text>
        )}
      </TouchableOpacity>
    </>
  );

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
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.container}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Remember your password?</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.link}> Log in</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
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
  scrollContent: { flexGrow: 1, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 8, color: 'white' },
  subtitle: {
    fontSize: 14,
    color: '#f2f2f2',
    marginBottom: 24,
    lineHeight: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 12,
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
    color: '#fff', // White text for visibility on dark background
  },
  eyeButton: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  eyeText: {
    fontSize: 20,
  },
  questionBox: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  questionText: {
    fontSize: 16,
    color: 'white',
    fontWeight: '600',
    lineHeight: 22,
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
  footerRow: { flexDirection: 'row', marginTop: 24, justifyContent: 'center' },
  footerText: { color: '#f2f2f2' },
  link: { color: '#8ad6ff', fontWeight: '600' },
});

