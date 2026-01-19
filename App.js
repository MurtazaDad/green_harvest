
import 'react-native-gesture-handler'
import React, { useEffect, useState } from 'react';
import { LogBox, StatusBar, View, Text, Image, StyleSheet } from "react-native";
import Toast from 'react-native-toast-message';
import StackNavigator from "./src/navigation/StackNavigator";
import { AuthProvider } from "./src/context/AuthContext";
import { CartProvider } from "./src/context/CartContext";
import { OrderProvider } from "./src/context/OrderContext";
import { MessageProvider } from "./src/context/MessageContext";
import { ReviewProvider } from "./src/context/ReviewContext";

export default function App() {
  LogBox.ignoreAllLogs(true); // or LogBox.ignoreAllLogs();
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  if (showSplash) {
    return (
      <View style={styles.splash}>
        <StatusBar barStyle="light-content" backgroundColor="#000" />
        <View style={styles.logoWrap}>
          <Image source={require('./src/assets/logo.png')} style={styles.logo} resizeMode="contain" />
        </View>
        <Text style={styles.splashText}>Green Harvest</Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar barStyle={'dark-content'} backgroundColor={'white'} />
      <AuthProvider>
        <CartProvider>
          <OrderProvider>
            <MessageProvider>
              <ReviewProvider>
                <StackNavigator />
                <Toast />
              </ReviewProvider>
            </MessageProvider>
          </OrderProvider>
        </CartProvider>
      </AuthProvider>
    </>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  logo: {
    width: 400,
    height: 400,
  },
  splashText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    paddingBottom: 28,
    letterSpacing: 1,
  },
});