import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest, getApiUrl } from "@/lib/query-client";

interface User {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  driveRootFolderId: string | null;
  driveSheetId: string | null;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const USER_STORAGE_KEY = "@receiptsnap:user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStoredUser();
  }, []);

  const loadStoredUser = async () => {
    try {
      const storedUser = await AsyncStorage.getItem(USER_STORAGE_KEY);
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error("Failed to load user:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async () => {
    try {
      const baseUrl = getApiUrl();
      const response = await fetch(new URL("/api/auth/google/url", baseUrl).href);
      const { url } = await response.json();
      
      const { WebBrowser } = await import("expo-web-browser");
      const result = await WebBrowser.openAuthSessionAsync(url, "receiptsnap://auth");
      
      if (result.type === "success" && result.url) {
        const urlParams = new URL(result.url);
        const code = urlParams.searchParams.get("code");
        
        if (code) {
          const tokenResponse = await apiRequest("POST", "/api/auth/google/callback", { code });
          const userData = await tokenResponse.json();
          
          setUser(userData.user);
          await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData.user));
        }
      }
    } catch (error) {
      console.error("Sign in failed:", error);
      throw error;
    }
  };

  const signOut = async () => {
    try {
      await AsyncStorage.removeItem(USER_STORAGE_KEY);
      setUser(null);
    } catch (error) {
      console.error("Sign out failed:", error);
    }
  };

  const refreshUser = async () => {
    if (!user) return;
    
    try {
      const baseUrl = getApiUrl();
      const response = await fetch(new URL(`/api/users/${user.id}`, baseUrl).href);
      if (response.ok) {
        const updatedUser = await response.json();
        setUser(updatedUser);
        await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
      }
    } catch (error) {
      console.error("Failed to refresh user:", error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        signIn,
        signOut,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
