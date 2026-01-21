import { Alert, Linking } from 'react-native';

// TODO: Change this to your real support WhatsApp number (with country code)
const SUPPORT_WHATSAPP_NUMBER = '+911234567890';
const DEFAULT_MESSAGE = 'Hello, I need help with my Green Harvest account.';

export const openSupportWhatsApp = async () => {
  try {
    const digits = String(SUPPORT_WHATSAPP_NUMBER).replace(/\D/g, '');
    if (!digits) {
      Alert.alert('Support', 'Support number is not configured.');
      return;
    }

    const encodedMessage = encodeURIComponent(DEFAULT_MESSAGE);
    const appUrl = `whatsapp://send?phone=${digits}&text=${encodedMessage}`;
    const webUrl = `https://wa.me/${digits}?text=${encodedMessage}`;

    const canOpen = await Linking.canOpenURL(appUrl);
    await Linking.openURL(canOpen ? appUrl : webUrl);
  } catch (error) {
    console.error('Error opening WhatsApp support:', error);
    Alert.alert(
      'Support',
      'Unable to open WhatsApp. Please contact support manually from our website or helpline.'
    );
  }
};

