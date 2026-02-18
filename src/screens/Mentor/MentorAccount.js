import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Pressable,
  Modal,
  Switch,
  TextInput,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { launchImageLibrary } from 'react-native-image-picker';
import Toast from 'react-native-toast-message';
import * as userService from '../../services/userService';
import { useAuthContext } from '../../context/AuthContext';
import { openSupportWhatsApp } from '../../utils/support';

export default function MentorAccount() {
  const navigation = useNavigation();
  const { user, updateUser } = useAuthContext();
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);

  const mentor = useMemo(
    () => ({
      name: user?.name || '',
      photo: user?.avatar || '',
      phone: user?.phone || '',
      whatsapp: user?.mentorProfile?.whatsapp || '',
      location: user?.mentorProfile?.location || '',
      email: user?.email || '',
      description: user?.mentorProfile?.bio || '',
      category: user?.mentorProfile?.serviceCategory || '',
      isAvailable: user?.mentorProfile?.isAvailable ?? true,
    }),
    [user]
  );

  const [form, setForm] = useState(mentor);
  const [savedForm, setSavedForm] = useState(mentor);

  const onEditToggle = () => {
    if (isEditing) {
      setForm(savedForm);
      setIsEditing(false);
    } else {
      setIsEditing(true);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const loadProfile = async () => {
      try {
        setLoading(true);
        const profile = await userService.getProfile();
        if (!isMounted) return;
        const nextForm = {
          name: profile?.name || '',
          photo: profile?.avatar || '',
          phone: profile?.phone || '',
          whatsapp: profile?.mentorProfile?.whatsapp || '',
          location: profile?.mentorProfile?.location || '',
          email: profile?.email || '',
          description: profile?.mentorProfile?.bio || '',
          category: profile?.mentorProfile?.serviceCategory || '',
          isAvailable: profile?.mentorProfile?.isAvailable ?? true,
        };
        setForm(nextForm);
        setSavedForm(nextForm);
      } catch (error) {
        Toast.show({
          type: 'error',
          text1: 'Profile Error',
          text2: error.message || 'Failed to load profile.',
          position: 'top',
        });
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  const onSave = async () => {
    try {
      setLoading(true);
      const payload = {
        name: form.name?.trim(),
        phone: form.phone?.trim(),
        email: form.email?.trim(),
        avatar: form.photo || '',
        mentorProfile: {
          whatsapp: form.whatsapp?.trim(),
          location: form.location?.trim(),
          serviceCategory: form.category?.trim(),
          bio: form.description?.trim(),
          isAvailable: !!form.isAvailable,
        },
      };
      const updated = await userService.updateProfile(payload);
      updateUser(updated);
      setSavedForm({
        ...form,
        photo: updated?.avatar || form.photo,
      });
      setIsEditing(false);
      Toast.show({
        type: 'success',
        text1: 'Profile Updated',
        text2: 'Your mentor profile has been saved.',
        position: 'top',
      });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Update Failed',
        text2: error.message || 'Could not save changes.',
        position: 'top',
      });
    } finally {
      setLoading(false);
    }
  };

  const onChangePhoto = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        includeBase64: true,
        quality: 0.8,
        selectionLimit: 1,
      });

      if (result.didCancel) return;
      if (result.errorCode) {
        Toast.show({
          type: 'error',
          text1: 'Image Error',
          text2: result.errorMessage || 'Failed to pick image.',
          position: 'top',
        });
        return;
      }

      const asset = result.assets?.[0];
      if (!asset?.uri) {
        Toast.show({
          type: 'error',
          text1: 'Image Error',
          text2: 'Unable to read image file. Please try another photo.',
          position: 'top',
        });
        return;
      }

      const base64 = asset.base64;
      if (!base64) {
        Toast.show({
          type: 'error',
          text1: 'Image Error',
          text2: 'Image data missing. Please pick another image.',
          position: 'top',
        });
        return;
      }

      const mimeType = asset.type || 'image/jpeg';
      const dataUri = `data:${mimeType};base64,${base64}`;

      setLoading(true);
      await userService.updateAvatar(dataUri);
      setForm((prev) => ({ ...prev, photo: dataUri }));
      setSavedForm((prev) => ({ ...prev, photo: dataUri }));
      updateUser({ ...user, avatar: dataUri });
      Toast.show({
        type: 'success',
        text1: 'Photo Updated',
        text2: 'Profile photo saved successfully.',
        position: 'top',
      });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Image Error',
        text2: error.message || 'Failed to pick image.',
        position: 'top',
      });
    } finally {
      setLoading(false);
    }
  };

  const onAvailabilityToggle = async (value) => {
    setForm((prev) => ({ ...prev, isAvailable: value }));
    try {
      setAvailabilityLoading(true);
      const updated = await userService.updateProfile({
        mentorProfile: { isAvailable: !!value },
      });
      updateUser(updated);
      setSavedForm((prev) => ({ ...prev, isAvailable: !!value }));
      Toast.show({
        type: 'success',
        text1: 'Availability Updated',
        text2: value ? 'You are now available.' : 'You are now unavailable.',
        position: 'top',
      });
    } catch (error) {
      setForm((prev) => ({ ...prev, isAvailable: !value }));
      Toast.show({
        type: 'error',
        text1: 'Update Failed',
        text2: error.message || 'Could not update availability.',
        position: 'top',
      });
    } finally {
      setAvailabilityLoading(false);
    }
  };

  const displayPhoto = form.photo
    ? { uri: form.photo }
    : {
        uri: `https://ui-avatars.com/api/?background=24607a&color=fff&name=${encodeURIComponent(
          form.name || 'Mentor'
        )}`,
      };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {loading && (
          <View style={styles.loadingRow}>
            <ActivityIndicator color="#24607a" />
            <Text style={styles.loadingText}>Loading profile...</Text>
          </View>
        )}
        <View style={styles.card}>
          <Pressable onPress={() => setShowPreview(true)} style={styles.avatarRing}>
            <Image source={displayPhoto} style={styles.avatarImage} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.photoBtn, pressed && styles.btnPressed]}
            onPress={onChangePhoto}
          >
            <Text style={styles.photoText}>Change Photo</Text>
          </Pressable>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Profile Details</Text>

          <View style={styles.field}>
            <Text style={styles.label}>Name</Text>
            <TextInput
              value={form.name}
              onChangeText={(text) => setForm((prev) => ({ ...prev, name: text }))}
              editable={isEditing}
              style={[styles.input, !isEditing && styles.inputDisabled]}
              placeholder="Enter full name"
              placeholderTextColor="#94a3b8"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Phone Number</Text>
            <TextInput
              value={form.phone}
              onChangeText={(text) => setForm((prev) => ({ ...prev, phone: text }))}
              editable={isEditing}
              keyboardType="phone-pad"
              style={[styles.input, !isEditing && styles.inputDisabled]}
              placeholder="e.g. +92 300 1234567"
              placeholderTextColor="#94a3b8"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>WhatsApp Number</Text>
            <TextInput
              value={form.whatsapp}
              onChangeText={(text) => setForm((prev) => ({ ...prev, whatsapp: text }))}
              editable={isEditing}
              keyboardType="phone-pad"
              style={[styles.input, !isEditing && styles.inputDisabled]}
              placeholder="e.g. +92 300 1234567"
              placeholderTextColor="#94a3b8"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Location</Text>
            <TextInput
              value={form.location}
              onChangeText={(text) => setForm((prev) => ({ ...prev, location: text }))}
              editable={isEditing}
              style={[styles.input, !isEditing && styles.inputDisabled]}
              placeholder="City, Country"
              placeholderTextColor="#94a3b8"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              value={form.email}
              onChangeText={(text) => setForm((prev) => ({ ...prev, email: text }))}
              editable={isEditing}
              keyboardType="email-address"
              autoCapitalize="none"
              style={[styles.input, !isEditing && styles.inputDisabled]}
              placeholder="example@domain.com"
              placeholderTextColor="#94a3b8"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Service Category</Text>
            <TextInput
              value={form.category}
              onChangeText={(text) => setForm((prev) => ({ ...prev, category: text }))}
              editable={isEditing}
              style={[styles.input, !isEditing && styles.inputDisabled]}
              placeholder="e.g. Soil Health, Crop Planning"
              placeholderTextColor="#94a3b8"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              value={form.description}
              onChangeText={(text) => setForm((prev) => ({ ...prev, description: text }))}
              editable={isEditing}
              multiline
              style={[styles.textarea, !isEditing && styles.inputDisabled]}
              placeholder="Write about your services and experience"
              placeholderTextColor="#94a3b8"
            />
          </View>

          <View style={styles.actionsRow}>
            <Pressable
              style={({ pressed }) => [
                styles.actionBtn,
                styles.editBtn,
                pressed && styles.btnPressed,
              ]}
              onPress={onEditToggle}
            >
              <Text style={styles.editText}>{isEditing ? 'Cancel' : 'Edit Profile'}</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.actionBtn,
                styles.saveBtn,
                (!isEditing || loading) && styles.btnDisabled,
                pressed && styles.btnPressed,
              ]}
              disabled={!isEditing || loading}
              onPress={onSave}
            >
              <Text style={styles.saveText}>Save</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.settingsCard}>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingTitle}>Availability</Text>
              <Text style={styles.settingSub}>
                Switch on to show you are available for new requests.
              </Text>
            </View>
            <Switch
              value={!!form.isAvailable}
              onValueChange={onAvailabilityToggle}
              disabled={availabilityLoading}
              trackColor={{ false: '#cbd5e1', true: '#93c5fd' }}
              thumbColor={form.isAvailable ? '#2563eb' : '#94a3b8'}
            />
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [styles.changePassBtn, pressed && styles.btnPressed]}
          onPress={() => navigation.navigate('PasswordChange')}
        >
          <Text style={styles.changePassText}>Change Password</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.supportBtn, pressed && styles.btnPressed]}
          onPress={openSupportWhatsApp}
        >
          <Text style={styles.supportText}>Contact Support</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.logoutBtn, pressed && styles.btnPressed]}
          onPress={() => navigation.navigate('Logout', { role: 'mentor' })}
        >
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={showPreview}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPreview(false)}
      >
        <Pressable style={styles.previewBackdrop} onPress={() => setShowPreview(false)}>
          <Image source={displayPhoto} style={styles.previewImage} resizeMode="contain" />
          <Text style={styles.previewHint}>Tap anywhere to close</Text>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f5fbff' },
  scroll: { padding: 14, paddingBottom: 30 },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#e0f2fe',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  loadingText: { color: '#075985', fontWeight: '700' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 22,
    padding: 18,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#24607a',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  avatarRing: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#e0f2fe',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    overflow: 'hidden',
  },
  avatarImage: { width: '100%', height: '100%' },
  photoBtn: {
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 14,
  },
  photoText: { color: '#075985', fontWeight: '800', fontSize: 12 },
  btnPressed: { opacity: 0.9 },
  formCard: {
    marginTop: 12,
    backgroundColor: '#fff',
    borderRadius: 22,
    padding: 16,
    elevation: 2,
    shadowColor: '#24607a',
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: '#0f172a', marginBottom: 12 },
  field: { marginBottom: 12 },
  label: { fontSize: 12, color: '#64748b', fontWeight: '800', marginBottom: 6 },
  input: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  textarea: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    fontSize: 14,
    color: '#0f172a',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    minHeight: 90,
    textAlignVertical: 'top',
  },
  inputDisabled: { opacity: 0.7 },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  actionBtn: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  editBtn: { backgroundColor: '#2563eb' },
  saveBtn: { backgroundColor: '#0f172a' },
  editText: { color: '#fff', fontWeight: '900' },
  saveText: { color: '#fff', fontWeight: '900' },
  btnDisabled: { opacity: 0.5 },
  settingsCard: {
    marginTop: 12,
    backgroundColor: '#fff',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    elevation: 2,
    shadowColor: '#24607a',
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 10,
  },
  settingTitle: { fontWeight: '900', color: '#0f172a', fontSize: 14 },
  settingSub: { marginTop: 3, color: '#64748b', fontSize: 12 },
  changePassBtn: {
    marginTop: 12,
    backgroundColor: '#0ea5e9',
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center',
  },
  changePassText: { color: '#fff', fontWeight: '900', fontSize: 14 },
  supportBtn: {
    marginTop: 10,
    backgroundColor: '#145c3a',
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center',
  },
  supportText: { color: '#fff', fontWeight: '900', fontSize: 14 },
  logoutBtn: {
    marginTop: 12,
    backgroundColor: '#d32f2f',
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  previewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewHint: {
    marginTop: 16,
    color: '#e2e8f0',
    fontWeight: '700',
  },
});
