import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator } from 'react-native';
import Register from '../screens/Auth/Register';
import Login from '../screens/Auth/Login';
import RoleSelect from '../screens/Auth/RoleSelect';
import ForgotPassword from '../screens/Auth/ForgotPassword';
import PasswordChange from '../screens/Common/PasswordChange';
import FarmerDashboard from '../screens/Farmer/FarmerDashboard';
import ProductDetail from '../screens/Farmer/ProductDetail';
import ProductList from '../screens/Farmer/ProductList';
import SellerProfileView from '../screens/Farmer/SellerProfileView';
import OrderDetail from '../screens/Farmer/OrderDetail';
import ReturnRequest from '../screens/Farmer/ReturnRequest';
import ComplaintForm from '../screens/Farmer/ComplaintForm';
import MessageDetail from '../screens/Farmer/MessageDetail';
import SellerDashboard from '../screens/Seller/SellerDashboard';
import ProductManagement from '../screens/Seller/ProductManagement';
import SellerProductForm from '../screens/Seller/SellerProductForm';
import SellerOrderDetail from '../screens/Seller/SellerOrderDetail';
import SellerReturnResolution from '../screens/Seller/SellerReturnResolution';
import SellerComplaintResolution from '../screens/Seller/SellerComplaintResolution';
import SellerProductReviews from '../screens/Seller/SellerProductReviews';
import MentorList from '../screens/Mentor/MentorList';
import MentorProfile from '../screens/Mentor/MentorProfile';
import MentorDashboard from '../screens/Mentor/MentorDashboard';
import LogoutScreen from '../screens/Common/LogoutScreen';
import { useAuthContext } from '../context/AuthContext';

const Stack = createNativeStackNavigator();

const AuthLoadingScreen = () => (
  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}>
    <ActivityIndicator size="large" color="#289672" />
  </View>
);

export default function StackNavigator() {
  const { user, role, loading } = useAuthContext();
  const effectiveRole = role || user?.role;
  const initialRouteName = user
    ? effectiveRole === 'seller'
      ? 'SellerDashboard'
      : effectiveRole === 'mentor'
        ? 'MentorDashboard'
        : 'FarmerDashboard'
    : 'Login';

  return (
    <NavigationContainer>
      {loading ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="AuthLoading" component={AuthLoadingScreen} />
        </Stack.Navigator>
      ) : user ? (
        <Stack.Navigator
          key={`authed-${effectiveRole || 'user'}`}
          initialRouteName={initialRouteName}
          screenOptions={{ headerShown: false }}
        >
          <Stack.Screen name="FarmerDashboard" component={FarmerDashboard} />
          <Stack.Screen name="ProductList" component={ProductList} />
          <Stack.Screen name="ProductDetail" component={ProductDetail} />
          <Stack.Screen name="SellerProfileView" component={SellerProfileView} />
          <Stack.Screen name="OrderDetail" component={OrderDetail} />
          <Stack.Screen name="ReturnRequest" component={ReturnRequest} />
          <Stack.Screen name="ComplaintForm" component={ComplaintForm} />
          <Stack.Screen name="MessageDetail" component={MessageDetail} />
          <Stack.Screen name="PasswordChange" component={PasswordChange} />
          <Stack.Screen name="SellerDashboard" component={SellerDashboard} />
          <Stack.Screen name="ProductManagement" component={ProductManagement} />
          <Stack.Screen name="SellerProductForm" component={SellerProductForm} />
          <Stack.Screen name="SellerOrderDetail" component={SellerOrderDetail} />
          <Stack.Screen name="SellerReturnResolution" component={SellerReturnResolution} />
          <Stack.Screen name="SellerComplaintResolution" component={SellerComplaintResolution} />
          <Stack.Screen name="SellerProductReviews" component={SellerProductReviews} />
          <Stack.Screen name="Logout" component={LogoutScreen} />
          <Stack.Screen name="MentorDashboard" component={MentorDashboard} />
          <Stack.Screen name="MentorList" component={MentorList} />
          <Stack.Screen name="MentorProfile" component={MentorProfile} />
        </Stack.Navigator>
      ) : (
        <Stack.Navigator key="guest" initialRouteName="Login" screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={Login} />
          <Stack.Screen name="Register" component={Register} />
          <Stack.Screen name="RoleSelect" component={RoleSelect} />
          <Stack.Screen name="ForgotPassword" component={ForgotPassword} />
          <Stack.Screen name="PasswordChange" component={PasswordChange} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}


