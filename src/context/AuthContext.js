import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import { DeviceEventEmitter, AppState } from 'react-native';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null); // 'farmer' | 'seller' | 'mentor'
  const [loading, setLoading] = useState(true);

  // Check if user is already logged in on app start
  useEffect(() => {
    checkAuthStatus();
  }, []);

  // Listen for blocked user event and logout
  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener('userBlocked', async (data) => {
      console.log('User blocked event received:', data);
      // Force logout when user is blocked
      await handleBlockedLogout();
    });

    return () => {
      subscription.remove();
    };
  }, []);

  // Check token validity on app state change (when app comes to foreground)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (nextAppState === 'active' && user) {
        // Check if token still exists
        const token = await authService.isAuthenticated();
        if (!token) {
          // Token was cleared (user was blocked), logout
          await handleBlockedLogout();
        }
      }
    });

    return () => {
      subscription.remove();
    };
  }, [user]);

  const handleBlockedLogout = async () => {
    try {
      // Clear all state
      setUser(null);
      setRole(null);
      // Clear storage (already cleared by api interceptor, but ensure it's cleared)
      await authService.logout().catch(() => {
        // Ignore errors, just ensure storage is cleared
      });
    } catch (error) {
      console.error('Error during blocked user logout:', error);
    }
  };

  const checkAuthStatus = async () => {
    try {
      const stored = await authService.getStoredUser();
      if (stored && stored.user) {
        setUser(stored.user);
        setRole(stored.role);
      }
    } catch (error) {
      console.error('Error checking auth status:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async ({ email, password }) => {
    try {
      if (!email || !password) {
        throw new Error('Email and password are required');
      }

      const response = await authService.login(email, password);
      
      setUser(response.user);
      setRole(response.user.role);
      
      return response;
    } catch (error) {
      throw error;
    }
  };

  const register = async ({ name, email, password, phone, gender, role, securityQuestion, ...profileData }) => {
    try {
      if (!name || !email || !password || !phone || !gender || !role) {
        throw new Error('All fields are required');
      }

      if (!securityQuestion || !securityQuestion.questionId || !securityQuestion.answer) {
        throw new Error('Security question and answer are required');
      }

      const userData = {
        name,
        email,
        password,
        phone,
        gender,
        role,
        securityQuestion: {
          questionId: securityQuestion.questionId,
          answer: securityQuestion.answer
        }
      };

      // Add role-specific profile
      if (role === 'farmer' && profileData.farmerProfile) {
        userData.farmerProfile = profileData.farmerProfile;
      } else if (role === 'seller' && profileData.sellerProfile) {
        userData.sellerProfile = profileData.sellerProfile;
      } else if (role === 'mentor' && profileData.mentorProfile) {
        userData.mentorProfile = profileData.mentorProfile;
      }

      const response = await authService.register(userData);
      
      setUser(response.user);
      setRole(response.user.role);
      
      return response;
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      setRole(null);
    }
  };

  const updateUser = (userData) => {
    setUser(userData);
    if (userData.role) {
      setRole(userData.role);
    }
  };

  const refreshUser = async () => {
    try {
      const updatedUser = await authService.getCurrentUser();
      setUser(updatedUser);
      return updatedUser;
    } catch (error) {
      console.error('Error refreshing user:', error);
      throw error;
    }
  };

  const value = useMemo(
    () => ({ 
      user, 
      role, 
      setRole, 
      login, 
      register, 
      logout, 
      loading,
      updateUser,
      refreshUser
    }),
    [user, role, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuthContext = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext must be used within AuthProvider');
  return ctx;
};
