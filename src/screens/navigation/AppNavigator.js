// AppNavigator serves as the entry point for all your navigators and can be extended to handle theming or context.
// It should only wrap NavigationContainer ONCE in the whole app. As used, App.js is the true entry and already wraps StackNavigator+AuthProvider.
// DO NOT add a second NavigationContainer here.
import React from 'react';
import StackNavigator from '../../navigation/StackNavigator';

export default function AppNavigator() {
  return <StackNavigator />;
}
