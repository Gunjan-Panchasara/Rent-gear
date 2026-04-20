import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { loginUser, registerUser, logoutUser, getProfile } from '../services/authApiService';
import { initializeFirebaseMessaging, teardownFirebaseMessaging } from '../services/pushMessaging';
import { LOCAL_STORAGE_KEYS } from '../utils/apiConstants';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // On mount: restore session from localStorage and validate with server
  useEffect(() => {
    const initializeAuth = async () => {
      const accessToken = localStorage.getItem(LOCAL_STORAGE_KEYS.ACCESS_TOKEN);
      const storedUser = localStorage.getItem(LOCAL_STORAGE_KEYS.USER);

      if (!accessToken) {
        setIsLoading(false);
        return;
      }

      // Optimistically restore user from localStorage
      if (storedUser) {
        try {
          setCurrentUser(JSON.parse(storedUser));
          setIsAuthenticated(true);
        } catch {
          // Invalid stored user JSON — ignore
        }
      }

      // Validate token by fetching fresh profile
      try {
        const profileData = await getProfile();
        const user = profileData.data?.user || profileData.data;
        setCurrentUser(user);
        setIsAuthenticated(true);
        localStorage.setItem(LOCAL_STORAGE_KEYS.USER, JSON.stringify(user));
      } catch {
        // Token invalid or expired — clear session
        localStorage.removeItem(LOCAL_STORAGE_KEYS.ACCESS_TOKEN);
        localStorage.removeItem(LOCAL_STORAGE_KEYS.USER);
        setCurrentUser(null);
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      teardownFirebaseMessaging();
      return undefined;
    }
    initializeFirebaseMessaging();
    return () => {
      teardownFirebaseMessaging();
    };
  }, [isAuthenticated]);

  const login = useCallback(async (email, password) => {
    setAuthError(null);
    try {
      const responseData = await loginUser(email, password);
      const { accessToken, user } = responseData.data;
      localStorage.setItem(LOCAL_STORAGE_KEYS.ACCESS_TOKEN, accessToken);
      localStorage.setItem(LOCAL_STORAGE_KEYS.USER, JSON.stringify(user));
      setCurrentUser(user);
      setIsAuthenticated(true);
      return { success: true, user };
    } catch (error) {
      const message =
        error.response?.data?.message || 'Login failed. Please try again.';
      setAuthError(message);
      return { success: false, message };
    }
  }, []);

  const register = useCallback(async (firstName, lastName, email, password, confirmPassword) => {
    setAuthError(null);
    try {
      const responseData = await registerUser(firstName, lastName, email, password, confirmPassword);
      return { success: true, data: responseData };
    } catch (error) {
      const message =
        error.response?.data?.message || 'Registration failed. Please try again.';
      setAuthError(message);
      return { success: false, message };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await teardownFirebaseMessaging();
    } catch {
      /* ignore */
    }
    try {
      await logoutUser();
    } catch {
      // Ignore logout API errors — clear session regardless
    } finally {
      localStorage.removeItem(LOCAL_STORAGE_KEYS.ACCESS_TOKEN);
      localStorage.removeItem(LOCAL_STORAGE_KEYS.USER);
      setCurrentUser(null);
      setIsAuthenticated(false);
    }
  }, []);

  const updateCurrentUser = useCallback((userData) => {
    setCurrentUser(userData);
    localStorage.setItem(LOCAL_STORAGE_KEYS.USER, JSON.stringify(userData));
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const value = {
    currentUser,
    isAuthenticated,
    isLoading,
    authError,
    login,
    register,
    logout,
    updateCurrentUser,
    clearAuthError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
