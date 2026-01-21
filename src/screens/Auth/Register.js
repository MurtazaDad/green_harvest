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
  ScrollView,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuthContext } from '../../context/AuthContext';

export default function Register() {
  const navigation = useNavigation();
  const { register } = useAuthContext();
  const AUTH_BG = { uri: 'https://i.pinimg.com/736x/9b/23/92/9b2392238f4543eff5c9faae54928be4.jpg' }; // provided plant image
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('');
  const [securityQuestionId, setSecurityQuestionId] = useState('');
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const SECURITY_QUESTIONS = [
    { id: 'nickname', question: 'What is your nickname?', placeholder: 'Enter your nickname' },
    { id: 'bestFriend', question: 'What is your best friend’s name?', placeholder: 'Enter best friend name' },
    { id: 'oldSchool', question: 'What is your old school name?', placeholder: 'Enter old school name' },
    { id: 'birthPlace', question: 'Where were you born?', placeholder: 'Enter birth place' },
    { id: 'favoriteFood', question: 'What is your favorite food?', placeholder: 'Enter favorite food' },
    { id: 'petName', question: 'What is your pet’s name? (if any)', placeholder: 'Enter pet name' },
  ];

  const onRegister = async () => {
    setError('');
    if (!name || !email || !password || !phone || !gender) {
      setError('All fields are required');
      return;
    }
    if (!securityQuestionId || !securityAnswer.trim()) {
      setError('Please select and answer a security question');
      return;
    }
    try {
      setLoading(true);
      // Registration will be completed after role selection
      // Store registration data temporarily
      navigation.navigate('RoleSelect', { 
        registrationData: { 
          name, 
          email, 
          password, 
          phone, 
          gender,
          securityQuestion: {
            questionId: securityQuestionId,
            answer: securityAnswer.trim()
          }
        } 
      });
    } catch (e) {
      setError(e?.message || 'Registration failed');
    } finally {
      setLoading(false);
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
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
          <Text style={styles.title}>Create your account</Text>
          {!!error && <Text style={styles.error}>{error}</Text>}

          <TextInput
            placeholder="Full Name"
            placeholderTextColor="#e7e7e7"
            style={styles.input}
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
          />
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

          <TextInput
            placeholder="Phone Number"
            placeholderTextColor="#e7e7e7"
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          <View style={styles.genderRow}>
            {['Male', 'Female', 'Other'].map(option => {
              const isActive = gender === option;
              return (
                <TouchableOpacity
                  key={option}
                  style={[styles.genderChip, isActive && styles.genderChipActive]}
                  onPress={() => setGender(option)}
                  disabled={loading}
                >
                  <Text style={[styles.genderText, isActive && styles.genderTextActive]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.securitySection}>
            <Text style={styles.securityTitle}>Security Question</Text>
            <Text style={styles.securitySubtitle}>
              Select a question for password recovery
            </Text>
            
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              style={styles.questionsScroll}
              contentContainerStyle={styles.questionsContainer}
            >
              {SECURITY_QUESTIONS.map(q => {
                const isSelected = securityQuestionId === q.id;
                return (
                  <TouchableOpacity
                    key={q.id}
                    style={[styles.questionChip, isSelected && styles.questionChipActive]}
                    onPress={() => setSecurityQuestionId(q.id)}
                    disabled={loading}
                  >
                    <Text style={[styles.questionChipText, isSelected && styles.questionChipTextActive]} numberOfLines={2}>
                      {q.question}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {securityQuestionId && (
              <View style={styles.answerContainer}>
                <Text style={styles.answerLabel}>
                  {SECURITY_QUESTIONS.find(q => q.id === securityQuestionId)?.question}
                </Text>
                <TextInput
                  placeholder={SECURITY_QUESTIONS.find(q => q.id === securityQuestionId)?.placeholder}
                  placeholderTextColor="#e7e7e7"
                  style={styles.input}
                  value={securityAnswer}
                  onChangeText={setSecurityAnswer}
                  autoCapitalize="words"
                />
              </View>
            )}
          </View>

          <TouchableOpacity style={[styles.button, loading && styles.buttonDisabled]} onPress={onRegister} disabled={loading}>
            <Text style={styles.buttonText}>{loading ? 'Creating...' : 'Register'}</Text>
          </TouchableOpacity>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Already have an account?</Text>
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
  container: { flex: 1, padding: 24 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', paddingBottom: 20 },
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
  genderRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
    justifyContent: 'space-between',
  },
  genderChip: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  genderChipActive: {
    backgroundColor: '#198754',
    borderColor: '#198754',
  },
  genderText: {
    color: '#f2f2f2',
    fontWeight: '600',
  },
  genderTextActive: {
    color: '#fff',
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
  securitySection: {
    marginTop: 12,
    marginBottom: 12,
  },
  securityTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    marginBottom: 4,
  },
  securitySubtitle: {
    fontSize: 12,
    color: '#f2f2f2',
    marginBottom: 12,
  },
  questionsScroll: {
    marginBottom: 12,
  },
  questionsContainer: {
    paddingRight: 10,
  },
  questionChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginRight: 10,
    minWidth: 140,
    maxWidth: 180,
  },
  questionChipActive: {
    backgroundColor: 'rgba(25, 135, 84, 0.5)',
    borderColor: 'rgba(25, 135, 84, 0.8)',
  },
  questionChipText: {
    fontSize: 12,
    color: '#f2f2f2',
    textAlign: 'center',
  },
  questionChipTextActive: {
    color: 'white',
    fontWeight: '600',
  },
  answerContainer: {
    marginTop: 8,
  },
  answerLabel: {
    fontSize: 13,
    color: '#f2f2f2',
    marginBottom: 6,
    fontWeight: '600',
  },
});


