import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  Modal,
  TextInput,
  Switch,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Modal as RNModal,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation } from '@react-navigation/native';
import { launchImageLibrary } from 'react-native-image-picker';
import { useAuthContext } from '../../context/AuthContext';
import * as userService from '../../services/userService';
import { openSupportWhatsApp } from '../../utils/support';

export default function FarmerProfile() {
  const navigation = useNavigation();
  const { user, refreshUser } = useAuthContext();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [orderContact, setOrderContact] = useState('');
  const [gender, setGender] = useState('');
  const [avatar, setAvatar] = useState('');
  const [phone, setPhone] = useState('');
  const [farmerProfile, setFarmerProfile] = useState(null);
  const [showAvatarPreview, setShowAvatarPreview] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const profile = await userService.getProfile();
      setName(profile.name || '');
      setPhone(profile.phone || '');
      setOrderContact(profile.phone || '');
      setGender(profile.gender || '');
      setAvatar(profile.avatar || profile.farmerProfile?.avatar || 'https://ui-avatars.com/api/?background=145c3a&color=fff&name=' + encodeURIComponent(profile.name || 'F'));
      setBio(profile.farmerProfile?.bio || profile.bio || '');
      setFarmerProfile(profile.farmerProfile || {});
    } catch (error) {
      console.error('Error fetching profile:', error);
      // Use user from context as fallback
      if (user) {
        setName(user.name || '');
        setPhone(user.phone || '');
        setGender(user.gender || '');
        setAvatar(user.avatar || 'https://ui-avatars.com/api/?background=145c3a&color=fff&name=' + encodeURIComponent(user.name || 'F'));
        setBio(user.farmerProfile?.bio || '');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePickImage = () => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        quality: 0.7,
        includeBase64: true,
      },
      async response => {
        if (response.didCancel) {
          return;
        }
        if (response.errorCode) {
          Toast.show({
            type: 'error',
            text1: 'Error',
            text2: response.errorMessage || 'Failed to open image picker. Please check app permissions.',
            position: 'top',
          });
          return;
        }
        const asset = response.assets && response.assets[0];
        if (!asset?.uri) {
          Toast.show({
            type: 'error',
            text1: 'Error',
            text2: 'No image selected.',
            position: 'top',
          });
          return;
        }

        try {
          setAvatarUploading(true);
          const base64 = asset.base64;
          if (!base64) {
            Toast.show({
              type: 'error',
              text1: 'Error',
              text2: 'Image data missing. Please pick another image.',
              position: 'top',
            });
            return;
          }
          const mimeType = asset.type || 'image/jpeg';
          const dataUri = `data:${mimeType};base64,${base64}`;
          await userService.updateAvatar(dataUri);
          setAvatar(dataUri);
          Toast.show({
            type: 'success',
            text1: 'Photo Updated',
            text2: 'Profile photo saved successfully.',
            position: 'top',
          });
        } catch (error) {
          Toast.show({
            type: 'error',
            text1: 'Upload Failed',
            text2: error.message || 'Failed to upload image.',
            position: 'top',
          });
        } finally {
          setAvatarUploading(false);
        }
      },
    );
  };

  const handleCancel = () => {
    fetchProfile(); // Reset to original values
    setIsEditing(false);
  };

  const saveProfile = async () => {
    try {
      setSaving(true);
      const profileData = {
        name,
        phone,
        gender,
        avatar,
        farmerProfile: {
          ...farmerProfile,
          bio,
          orderContact: phone,
        },
      };
      await userService.updateProfile(profileData);
      await refreshUser();
      setOrderContact(phone);
      setIsEditing(false);
      Toast.show({
        type: 'success',
        text1: 'Saved',
        text2: 'Farmer profile updated',
        position: 'top',
      });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to update profile',
        position: 'top',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#289672" />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Hero card */}
      <View style={styles.card}>
        <Pressable style={styles.editBtn} onPress={() => setIsEditing(true)}>
          <Text style={styles.editText}>Edit Profile</Text>
        </Pressable>

        <Pressable onPress={() => setShowAvatarPreview(true)}>
          <Image source={{ uri: avatar }} style={styles.avatar} />
        </Pressable>
        <Text style={styles.name}>{name || 'Farmer'}</Text>
        {farmerProfile?.farmName ? (
          <Text style={styles.role}>{farmerProfile.farmName}</Text>
        ) : null}

        <View style={styles.chipRow}>
          {farmerProfile?.experienceYears && (
            <View style={styles.chip}>
              <Text style={styles.chipText}>{farmerProfile.experienceYears}+ yrs experience</Text>
            </View>
          )}
          {farmerProfile?.landSize && (
            <View style={styles.chip}>
              <Text style={styles.chipText}>{farmerProfile.landSize}</Text>
            </View>
          )}
          {farmerProfile?.irrigation && (
            <View style={styles.chip}>
              <Text style={styles.chipText}>{farmerProfile.irrigation}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Profile details */}
      <View style={styles.section}>
        <Text style={styles.title}>Profile Details</Text>
        <Text style={styles.bodyText}>Name: {name}</Text>
        <Text style={styles.bodyText}>Phone: {phone}</Text>
        <Text style={styles.bodyText}>Gender: {gender || '—'}</Text>
      </View>

      {/* About */}
      <View style={styles.section}>
        <Text style={styles.title}>About Farmer</Text>
        <Text style={styles.bodyText}>{bio}</Text>
      </View>

      {/* Security */}
      <View style={styles.section}>
        <Text style={styles.title}>Security</Text>
        <Pressable
          style={styles.orderBtn}
          onPress={() => navigation.navigate('PasswordChange')}
        >
          <Text style={styles.orderBtnText}>Change Password</Text>
        </Pressable>

        <Pressable
          style={styles.supportBtn}
          onPress={openSupportWhatsApp}
        >
          <Text style={styles.supportBtnText}>Contact Support</Text>
        </Pressable>
      </View>

      {/* Logout */}
      <Pressable
        style={styles.logout}
        onPress={() => navigation.navigate('Logout', { role: 'farmer' })}
      >
        <Text style={styles.logoutText}>Logout</Text>
      </Pressable>

      {/* EDIT MODAL */}
      <Modal visible={isEditing} animationType="slide" onRequestClose={handleCancel}>
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <Pressable onPress={handleCancel}>
              <Text style={styles.modalCancelText}>Cancel</Text>
            </Pressable>
            <Text style={styles.modalTitle}>Edit Profile</Text>
              <Pressable onPress={saveProfile} disabled={saving}>
                <Text style={styles.modalSaveText}>{saving ? 'Saving...' : 'Save'}</Text>
              </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.modalContent}>
            {/* Profile Photo */}
            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>Profile Photo</Text>
              <View style={styles.photoContainer}>
                <Pressable onPress={() => setShowAvatarPreview(true)}>
                  <Image source={{ uri: avatar }} style={styles.editAvatar} />
                </Pressable>
                <Pressable style={styles.photoPickerBtn} onPress={handlePickImage}>
                  <Text style={styles.photoPickerText}>Choose from Gallery</Text>
                </Pressable>
              </View>
            </View>

            {/* Profile Details */}
            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>Profile Details</Text>
              
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Name</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter your name"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Phone Number</Text>
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="Enter phone number"
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Gender</Text>
                <View style={styles.genderRow}>
                  {['Male', 'Female', 'Other'].map(option => {
                    const isActive = gender === option;
                    return (
                      <TouchableOpacity
                        key={option}
                        style={[styles.genderChip, isActive && styles.genderChipActive]}
                        onPress={() => setGender(option)}
                      >
                        <Text style={[styles.genderText, isActive && styles.genderTextActive]}>
                          {option}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

            </View>

            {/* About */}
            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>About Farmer</Text>
              <TextInput
                style={[styles.input, styles.multiline]}
                value={bio}
                onChangeText={setBio}
                multiline
                numberOfLines={4}
                placeholder="Write a short description about your farm and practices"
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <RNModal
        visible={showAvatarPreview}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAvatarPreview(false)}
      >
        <View style={styles.previewBackdrop}>
          <Pressable style={styles.previewClose} onPress={() => setShowAvatarPreview(false)}>
            <Text style={styles.previewCloseText}>✕</Text>
          </Pressable>
          <Image source={{ uri: avatar }} style={styles.previewImage} resizeMode="contain" />
        </View>
      </RNModal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f6fff8' },
  content: { padding: 16, paddingBottom: 32 },
  center: { justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: '#6c757d', fontSize: 14 },

  card: {
    backgroundColor: '#e9f8f0',
    borderRadius: 24,
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
    marginBottom: 18,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    position: 'relative',
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    marginBottom: 10,
    borderWidth: 3,
    borderColor: '#fff',
  },
  name: { fontSize: 22, fontWeight: 'bold', color: '#145c3a' },
  role: { color: '#289672', fontWeight: '700', marginTop: 4 },
  location: { color: '#4a6b58', marginTop: 2 },

  editBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: '#145c3a',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  editText: { color: '#fff', fontWeight: '700', fontSize: 13 },

  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 10,
  },
  chip: {
    backgroundColor: '#ffffffaa',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    marginHorizontal: 4,
    marginTop: 4,
  },
  chipText: {
    fontSize: 11,
    color: '#145c3a',
    fontWeight: '600',
  },

  section: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 18,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  title: {
    fontWeight: '800',
    marginBottom: 8,
    fontSize: 16,
    color: '#145c3a',
  },
  bodyText: {
    fontSize: 13,
    color: '#4b4b4b',
    lineHeight: 20,
  },

  tags: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
  tag: {
    backgroundColor: '#e3f6ef',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    marginRight: 8,
    marginBottom: 8,
  },
  tagText: { color: '#289672', fontWeight: '600', fontSize: 12 },
  certTag: { backgroundColor: '#f4f1ff' },
  certText: { color: '#5a48a7' },
  specialTag: { backgroundColor: '#fff4e5' },
  specialText: { color: '#c05621' },

  logout: {
    backgroundColor: '#d32f2f',
    paddingVertical: 14,
    borderRadius: 18,
    alignItems: 'center',
    marginTop: 4,
  },
  logoutText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  orderBtn: {
    marginTop: 12,
    backgroundColor: '#289672',
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  orderBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  supportBtn: {
    marginTop: 10,
    backgroundColor: '#145c3a',
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  supportBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },

  modal: { flex: 1, backgroundColor: '#f6fff8' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e4e4e4',
  },
  modalCancelText: {
    fontSize: 16,
    color: '#6c757d',
    fontWeight: '600',
  },
  modalTitle: {
    fontWeight: '700',
    fontSize: 18,
    color: '#145c3a',
  },
  modalSaveText: {
    color: '#289672',
    fontWeight: '700',
    fontSize: 16,
  },
  modalContent: {
    padding: 16,
    paddingBottom: 32,
  },
  modalSection: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 18,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  modalSectionTitle: {
    fontWeight: '800',
    marginBottom: 12,
    fontSize: 16,
    color: '#145c3a',
  },
  photoContainer: {
    alignItems: 'center',
    marginBottom: 8,
  },
  editAvatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 12,
    borderWidth: 3,
    borderColor: '#e4e4e4',
  },
  photoPickerBtn: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#289672',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#e9f8f0',
  },
  photoPickerText: {
    color: '#289672',
    fontWeight: '700',
    fontSize: 13,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 13,
    color: '#6c757d',
    marginBottom: 6,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d8efe4',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#000',
  },
  multiline: {
    height: 120,
    textAlignVertical: 'top',
  },
  genderRow: {
    flexDirection: 'row',
    gap: 10,
  },
  genderChip: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d8efe4',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  genderChipActive: {
    backgroundColor: '#289672',
    borderColor: '#289672',
  },
  genderText: {
    color: '#6c757d',
    fontWeight: '600',
    fontSize: 14,
  },
  genderTextActive: {
    color: '#fff',
  },
  securityBtn: {
    marginTop: 8,
    backgroundColor: '#289672',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  securityBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  previewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: '92%',
    height: '80%',
  },
  previewClose: {
    position: 'absolute',
    top: 28,
    right: 20,
    zIndex: 2,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 18,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewCloseText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
});
