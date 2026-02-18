import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Image,
  Switch,
  ActivityIndicator,
  Modal,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation } from '@react-navigation/native';
import { launchImageLibrary } from 'react-native-image-picker';
import { useAuthContext } from '../../context/AuthContext';
import * as userService from '../../services/userService';
import * as sellerService from '../../services/sellerService';
import { openSupportWhatsApp } from '../../utils/support';

export default function SellerProfile() {
  const navigation = useNavigation();
  const { user, refreshUser } = useAuthContext();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [sellerStats, setSellerStats] = useState(null);
  const [showAvatarPreview, setShowAvatarPreview] = useState(false);

  const [profile, setProfile] = useState({
    shop: '',
    name: '',
    email: '',
    phone: '',
    location: '',
    gender: '',
    avatar: '',
  });

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile);

  useEffect(() => {
    fetchProfile();
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      const stats = await sellerService.getDashboardStats();
      setSellerStats(stats || null);
    } catch (error) {
      console.error('Error fetching seller stats:', error);
      setSellerStats(null);
    } finally {
      setStatsLoading(false);
    }
  };

  const [existingSellerProfile, setExistingSellerProfile] = useState(null);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const fetchedProfile = await userService.getProfile();
      const sellerProfile = fetchedProfile.sellerProfile || {};
      
      // Preserve existing sellerProfile data including bankDetails
      setExistingSellerProfile(sellerProfile);
      
      const profileData = {
        shop: sellerProfile.shopName || sellerProfile.shop || '',
        name: fetchedProfile.name || '',
        email: fetchedProfile.email || '',
        phone: fetchedProfile.phone || '',
        location: sellerProfile.location || sellerProfile.address || '',
        gender: fetchedProfile.gender || '',
        avatar: fetchedProfile.avatar || sellerProfile.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(fetchedProfile.name || 'S'),
      };
      setProfile(profileData);
      setDraft(profileData);
    } catch (error) {
      console.error('Error fetching profile:', error);
      // Use user from context as fallback
      if (user) {
        const sellerProfile = user.sellerProfile || {};
        setExistingSellerProfile(sellerProfile);
        setProfile({
          shop: sellerProfile.shopName || sellerProfile.shop || '',
          name: user.name || '',
          email: user.email || '',
          phone: user.phone || '',
          location: sellerProfile.location || sellerProfile.address || '',
          gender: user.gender || '',
          avatar: user.avatar || sellerProfile.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user.name || 'S'),
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      
      // Preserve existing sellerProfile fields (especially bankDetails)
      const sellerProfileData = {
        shopName: draft.shop,
        location: draft.location,
        // Preserve existing fields
        ...(existingSellerProfile || {}),
        // Override with new values
        shopName: draft.shop,
        location: draft.location,
      };
      
      // Ensure bankDetails is an object if it exists
      if (existingSellerProfile?.bankDetails) {
        sellerProfileData.bankDetails = existingSellerProfile.bankDetails;
      } else if (!sellerProfileData.bankDetails) {
        // If bankDetails doesn't exist, set it to empty object to avoid undefined
        sellerProfileData.bankDetails = {};
      }
      
      const profileData = {
        name: draft.name,
        phone: draft.phone,
        gender: draft.gender,
        avatar: draft.avatar,
        sellerProfile: sellerProfileData,
      };
      
      await userService.updateProfile(profileData);
      await refreshUser();
      setProfile(draft);
      setEditing(false);
      Toast.show({
        type: 'success',
        text1: 'Profile updated',
        text2: 'Your seller profile has been saved.',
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

  const handleCancel = () => {
    setDraft(profile);
    setEditing(false);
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
          setDraft((prev) => ({ ...prev, avatar: dataUri }));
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

  const renderField = (label, key, placeholder = '') => {
    return (
      <View style={styles.fieldRow}>
        <Text style={styles.label}>{label}</Text>
        {editing ? (
          <TextInput
            style={styles.input}
            placeholder={placeholder || label}
            value={draft[key] || ''}
            onChangeText={text => setDraft(prev => ({ ...prev, [key]: text }))}
          />
        ) : (
          <Text style={styles.value}>{profile[key]}</Text>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#1b72ff" />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <View style={styles.avatarRow}>
          <View style={styles.avatarContainer}>
            <Pressable onPress={() => setShowAvatarPreview(true)}>
              <Image
                source={{ uri: editing ? (draft.avatar || profile.avatar) : profile.avatar }}
                style={styles.avatar}
              />
            </Pressable>
            {editing && (
              <Pressable style={styles.avatarEditBtn} onPress={handlePickImage}>
                <Text style={styles.avatarEditText}>📷</Text>
              </Pressable>
            )}
          </View>
          <View style={{ flex: 1 }}>
            {renderField('Shop Name', 'shop', 'Shop name')}
            {renderField('Owner Name', 'name', 'Owner name')}
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.statPill}>
            <Text style={styles.statValue}>
              {statsLoading ? '—' : (sellerStats?.reviews?.avgRating ?? 0).toFixed(1)}
            </Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statValue}>
              {statsLoading ? '—' : sellerStats?.orders?.total ?? 0}
            </Text>
            <Text style={styles.statLabel}>Orders</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Contact</Text>
        {renderField('Email', 'email', 'Email')}
        {renderField('Phone', 'phone', 'Phone')}
        {renderField('Location', 'location', 'Location')}
        {renderField('Gender', 'gender', 'Gender')}
      </View>

      {!editing && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Privacy & Security</Text>
          <Pressable
            style={[styles.actionBtn, styles.secondaryBtn]}
            onPress={() => navigation.navigate('PasswordChange')}
          >
            <Text style={styles.secondaryText}>Change Password</Text>
          </Pressable>

          <Pressable
            style={[styles.actionBtn, styles.supportBtn]}
            onPress={openSupportWhatsApp}
          >
            <Text style={styles.supportText}>Contact Support</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Profile Actions</Text>
        {!editing ? (
          <Pressable style={styles.actionBtn} onPress={() => setEditing(true)}>
            <Text style={styles.actionText}>Edit Profile</Text>
          </Pressable>
        ) : (
          <View style={styles.editRow}>
            <Pressable style={[styles.actionBtn, styles.saveBtn]} onPress={handleSave} disabled={saving}>
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.actionText}>Save</Text>
              )}
            </Pressable>
            <Pressable
              style={[styles.actionBtn, styles.cancelBtn]}
              onPress={handleCancel}
            >
              <Text style={[styles.actionText, styles.cancelText]}>Cancel</Text>
            </Pressable>
          </View>
        )}

        {!editing && (
          <Pressable
            style={[styles.actionBtn, styles.logout]}
            onPress={() => navigation.navigate('Logout', { role: 'seller' })}
          >
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>
        )}
      </View>

      <Modal
        visible={showAvatarPreview}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAvatarPreview(false)}
      >
        <View style={styles.previewBackdrop}>
          <Pressable style={styles.previewClose} onPress={() => setShowAvatarPreview(false)}>
            <Text style={styles.previewCloseText}>✕</Text>
          </Pressable>
          <Image
            source={{ uri: editing ? (draft.avatar || profile.avatar) : profile.avatar }}
            style={styles.previewImage}
            resizeMode="contain"
          />
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fb' },
  content: { padding: 16, paddingBottom: 28 },

  headerCard: {
    backgroundColor: '#fff',
    padding: 18,
    borderRadius: 18,
    marginBottom: 14,
    elevation: 2,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 14,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#e6efff',
  },
  avatarEditBtn: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#1b72ff',
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  avatarEditText: {
    fontSize: 14,
  },

  row: {
    flexDirection: 'row',
    gap: 10,
  },
  statPill: {
    flex: 1,
    backgroundColor: '#f2f6ff',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  statValue: { fontSize: 16, fontWeight: '800', color: '#1b72ff' },
  statLabel: { fontSize: 12, color: '#5a6b7c', marginTop: 2 },

  section: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 18,
    marginBottom: 14,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1b365d',
    marginBottom: 10,
  },

  fieldRow: {
    marginBottom: 12,
  },
  label: { fontWeight: '700', color: '#4a5568', marginBottom: 4 },
  value: { color: '#1b365d', fontSize: 14 },
  input: {
    backgroundColor: '#f5f7fb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#dde3ed',
    color: '#000',
  },

  actionBtn: {
    backgroundColor: '#1b72ff',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  actionText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  editRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  saveBtn: { flex: 1 },
  cancelBtn: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#d9dde5' },
  cancelText: { color: '#1b365d' },

  secondaryBtn: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d7dde4',
    marginTop: 14,
  },
  secondaryText: { color: '#1b365d', fontWeight: '700', fontSize: 14 },

  supportBtn: {
    marginTop: 10,
    backgroundColor: '#145c3a',
  },
  supportText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },

  logout: {
    backgroundColor: '#d32f2f',
  },
  logoutText: { color: '#fff', fontWeight: '700' },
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
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#6c7c89',
    fontSize: 14,
  },
});
