import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  Pressable,
  Image,
  ActivityIndicator,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation, useRoute } from '@react-navigation/native';
import { launchImageLibrary } from 'react-native-image-picker';
import * as productService from '../../services/productService';

export default function SellerProductForm() {
  const navigation = useNavigation();
  const route = useRoute();
  const mode = route.params?.mode || 'add';
  const currentProduct = route.params?.product || {};

  const resolveInitialImage = (p) => {
    if (Array.isArray(p.images) && p.images.length > 0) return p.images[0];
    if (typeof p.images === 'string' && p.images) return p.images;
    return p.image || p.imageUrl || p.imageUri || '';
  };

  const [name, setName] = useState(currentProduct.name || '');
  const [price, setPrice] = useState(currentProduct.price ? String(currentProduct.price) : '');
  const [quantity, setQuantity] = useState(
    currentProduct.stock || currentProduct.quantity
      ? String(currentProduct.stock || currentProduct.quantity)
      : ''
  );
  const [status, setStatus] = useState(
    currentProduct.status || (currentProduct.isActive !== false ? 'active' : 'inactive')
  );
  const [description, setDescription] = useState(currentProduct.description || '');
  const [imageUri, setImageUri] = useState(resolveInitialImage(currentProduct));
  const [imageChanged, setImageChanged] = useState(false);
  const [unit, setUnit] = useState(currentProduct.unit || 'kg');
  const [stockAlert, setStockAlert] = useState(
    currentProduct.lowStockThreshold !== undefined &&
      currentProduct.lowStockThreshold !== null
      ? String(currentProduct.lowStockThreshold)
      : ''
  );
  const [product, setProduct] = useState(currentProduct);

  useEffect(() => {
    const nextProduct = route.params?.product || {};
    setProduct(nextProduct);
    setName(nextProduct.name || '');
    setPrice(nextProduct.price ? String(nextProduct.price) : '');
    setQuantity(
      nextProduct.stock || nextProduct.quantity
        ? String(nextProduct.stock || nextProduct.quantity)
        : ''
    );
    setStatus(nextProduct.status || (nextProduct.isActive !== false ? 'active' : 'inactive'));
    setDescription(nextProduct.description || '');
    setUnit(nextProduct.unit || 'kg');
    setStockAlert(
      nextProduct.lowStockThreshold !== undefined &&
        nextProduct.lowStockThreshold !== null
        ? String(nextProduct.lowStockThreshold)
        : ''
    );
    setImageUri(resolveInitialImage(nextProduct));
    setImageChanged(false);
  }, [route.params?.product]);
  const [saving, setSaving] = useState(false);

  const handlePickImage = () => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        quality: 0.5, // Reduced quality to reduce file size
        maxWidth: 800, // Limit image width
        maxHeight: 800, // Limit image height
        includeBase64: true, // Include base64 to upload image data
      },
      response => {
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
        if (asset?.uri) {
          // Check base64 size (approximately 1MB = 1,000,000 characters)
          if (asset.base64) {
            const base64Size = asset.base64.length;
            const sizeInMB = base64Size / (1024 * 1024);
            
            // If image is larger than 1MB, show warning but still allow
            if (sizeInMB > 1) {
              Toast.show({
                type: 'info',
                text1: 'Large Image',
                text2: 'Image size is large. Please use a smaller image for better performance.',
                position: 'top',
              });
            }
            
            // Store base64 data
            const imageData = `data:${asset.type || 'image/jpeg'};base64,${asset.base64}`;
            setImageUri(imageData);
            setImageChanged(true);
            console.log('📷 Image selected:', {
              uri: asset.uri,
              type: asset.type,
              size: `${sizeInMB.toFixed(2)} MB`,
              hasBase64: true,
            });
          } else {
            // Fallback to URI if base64 not available
            setImageUri(asset.uri);
            setImageChanged(true);
            console.log('📷 Image selected (URI only):', {
              uri: asset.uri,
              type: asset.type,
            });
          }
        } else {
          Toast.show({
            type: 'error',
            text1: 'Error',
            text2: 'No image selected.',
            position: 'top',
          });
        }
      },
    );
  };

  const isEdit = mode === 'edit' && product && (product._id || product.id);

  const handleSave = async () => {
    if (!name || !price || !quantity) {
      Toast.show({
        type: 'error',
        text1: 'Missing fields',
        text2: 'Please fill name, price and quantity.',
        position: 'top',
      });
      return;
    }

    // Validate numeric fields
    const priceNum = parseFloat(price);
    const quantityNum = parseInt(quantity, 10);

    if (isNaN(priceNum) || priceNum <= 0) {
      Toast.show({
        type: 'error',
        text1: 'Invalid Price',
        text2: 'Please enter a valid price greater than 0',
        position: 'top',
      });
      return;
    }

    if (isNaN(quantityNum) || quantityNum < 0) {
      Toast.show({
        type: 'error',
        text1: 'Invalid Quantity',
        text2: 'Please enter a valid quantity (0 or greater)',
        position: 'top',
      });
      return;
    }

    let stockAlertNum = null;
    if (stockAlert !== '') {
      stockAlertNum = parseInt(stockAlert, 10);
      if (isNaN(stockAlertNum) || stockAlertNum < 0) {
        Toast.show({
          type: 'error',
          text1: 'Invalid Stock Alert',
          text2: 'Please enter a valid stock alert (0 or greater)',
          position: 'top',
        });
        return;
      }
    }

    try {
      setSaving(true);
      
      // Prepare product data - ensure all fields are properly formatted
      const productData = {
        name: name.trim(),
        price: priceNum,
        quantity: quantityNum,
        unit: unit || 'kg',
        description: description.trim() || '',
        status: quantityNum === 0 ? 'inactive' : (status || 'active'), // Auto-set inactive if quantity is 0
        lowStockThreshold: stockAlertNum,
      };

      // Handle images - send as array
      if (imageChanged) {
        if (imageUri) {
          productData.images = [imageUri];
          productData.image = imageUri; // Also send as single image for compatibility
        } else {
          productData.images = [];
        }
      }

      console.log('📦 Saving product:', isEdit ? 'UPDATE' : 'CREATE', productData);

      if (isEdit) {
        const productId = product._id || product.id;
        if (!productId) {
          throw new Error('Product ID is missing');
        }
        
        console.log('🔄 Updating product with ID:', productId);
        const updatedProduct = await productService.updateProduct(productId, productData);
        console.log('✅ Product updated successfully:', updatedProduct);
        
        Toast.show({
          type: 'success',
          text1: 'Success',
          text2: 'Product updated successfully',
          position: 'top',
        });
        setTimeout(() => navigation.goBack(), 1500);
      } else {
        console.log('➕ Creating new product');
        const newProduct = await productService.createProduct(productData);
        console.log('✅ Product created successfully:', newProduct);
        
        Toast.show({
          type: 'success',
          text1: 'Success',
          text2: 'Product created successfully',
          position: 'top',
        });
        setTimeout(() => navigation.goBack(), 1500);
      }
    } catch (error) {
      console.error('❌ Error saving product:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response || error.data,
        status: error.status,
      });
      
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || error.response?.message || 'Failed to save product. Please try again.',
        position: 'top',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{isEdit ? 'Edit Product' : 'Add New Product'}</Text>
        <Text style={styles.subtitle}>
          Update pricing, stock and visibility for this item.
        </Text>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Product Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter product name"
            value={name}
            onChangeText={setName}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Unit</Text>
          <View style={styles.unitRow}>
            {['kg', 'litre', 'piece', 'pack'].map(u => (
              <Pressable
                key={u}
                style={[styles.unitChip, unit === u && styles.unitChipActive]}
                onPress={() => setUnit(u)}
              >
                <Text style={[styles.unitChipText, unit === u && styles.unitChipTextActive]}>
                  {u}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Product Image</Text>
          <View style={styles.imageRow}>
            <Pressable
              style={({ pressed }) => [styles.imagePickerBtn, pressed && styles.btnPressed]}
              onPress={handlePickImage}
            >
              <Text style={styles.imagePickerText}>Choose from Gallery</Text>
            </Pressable>
          </View>
          {imageUri ? (
            <View style={styles.imagePreviewBox}>
              <Image 
                source={{ uri: imageUri }} 
                style={styles.imagePreview}
                resizeMode="cover"
              />
            </View>
          ) : (
            <Text style={styles.imageHint}>No image selected yet.</Text>
          )}
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Short details about this product (quality, variety, etc.)"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.fieldGroup, styles.rowItem]}>
            <Text style={styles.label}>Price (Rs)</Text>
            <TextInput
              style={styles.input}
              placeholder="0"
              value={price}
              onChangeText={setPrice}
              keyboardType="numeric"
            />
          </View>
          <View style={[styles.fieldGroup, styles.rowItem]}>
            <Text style={styles.label}>Available Units</Text>
            <TextInput
              style={styles.input}
              placeholder="0"
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="numeric"
            />
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Stock Inventory Alert</Text>
          <TextInput
            style={styles.input}
            placeholder="Alert when stock is at or below..."
            value={stockAlert}
            onChangeText={setStockAlert}
            keyboardType="numeric"
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Status</Text>
          <View style={styles.statusRow}>
            <Pressable
              style={[
                styles.statusChip,
                status === 'active' && styles.statusChipActive,
              ]}
              onPress={() => setStatus('active')}
            >
              <Text
                style={[
                  styles.statusChipText,
                  status === 'active' && styles.statusChipTextActive,
                ]}
              >
                Active
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.statusChip,
                status === 'inactive' && styles.statusChipActive,
              ]}
              onPress={() => setStatus('inactive')}
            >
              <Text
                style={[
                  styles.statusChipText,
                  status === 'inactive' && styles.statusChipTextActive,
                ]}
              >
                Inactive
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.footerButtons}>
          <Pressable
            style={({ pressed }) => [styles.secondaryBtn, pressed && styles.btnPressed]}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.secondaryTxt}>Cancel</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.btnPressed, saving && styles.btnDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryTxt}>{isEdit ? 'Save Changes' : 'Create Product'}</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f7f9fb',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: '#1b365d',
  },
  subtitle: {
    marginTop: 4,
    fontSize: 13,
    color: '#6c7c89',
    marginBottom: 20,
  },
  fieldGroup: {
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
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#fff',
    color: '#000',
  },
  textArea: {
    minHeight: 90,
  },
  imageRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  imagePickerBtn: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1b72ff',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#eaf2ff',
  },
  imagePickerText: {
    color: '#1b72ff',
    fontWeight: '700',
    fontSize: 13,
  },
  imagePreviewBox: {
    marginTop: 10,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#d7dde4',
    alignSelf: 'flex-start',
  },
  imagePreview: {
    width: 140,
    height: 140,
    resizeMode: 'cover',
  },
  imageHint: {
    marginTop: 6,
    fontSize: 12,
    color: '#9ca3af',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  rowItem: {
    flex: 1,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statusChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#d7dde4',
    backgroundColor: '#fff',
  },
  statusChipActive: {
    backgroundColor: '#1b72ff',
    borderColor: '#1b72ff',
  },
  statusChipText: {
    fontSize: 13,
    color: '#6c7c89',
    fontWeight: '600',
  },
  statusChipTextActive: {
    color: '#fff',
  },
  footerButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 24,
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#1b72ff',
    borderRadius: 24,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryBtn: {
    flex: 1,
    borderRadius: 24,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d7dde4',
    backgroundColor: '#fff',
  },
  primaryTxt: {
    color: '#fff',
    fontWeight: '700',
  },
  secondaryTxt: {
    color: '#1b365d',
    fontWeight: '700',
  },
  btnPressed: {
    opacity: 0.85,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  unitRow: {
    flexDirection: 'row',
    gap: 10,
  },
  unitChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#d7dde4',
    backgroundColor: '#fff',
  },
  unitChipActive: {
    backgroundColor: '#1b72ff',
    borderColor: '#1b72ff',
  },
  unitChipText: {
    fontSize: 13,
    color: '#6c7c89',
    fontWeight: '600',
  },
  unitChipTextActive: {
    color: '#fff',
  },
});


