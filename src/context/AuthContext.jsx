
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  loginUser as apiLogin,
  registerUser as apiRegister,
  getCurrentUser,
  logoutUser as apiLogout,
  getToken,
} from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      if (!getToken()) {
        if (active) setAuthLoading(false);
        return;
      }

      try {
        const data = await getCurrentUser();

        if (active) {
          setUser(data.user || data);
        }
      } catch (error) {
        apiLogout();

        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  const login = async (credentials) => {
    const data = await apiLogin(credentials);
    const authenticatedUser = data.user;

    if (!authenticatedUser) {
      throw new Error("User information missing from login response");
    }

    setUser(authenticatedUser);
    return authenticatedUser;
  };

  const register = async (userData) => {
    const data = await apiRegister(userData);
    const authenticatedUser = data.user;

    if (!authenticatedUser) {
      throw new Error("User information missing from registration response");
    }

    setUser(authenticatedUser);
    return authenticatedUser;
  };

  const logout = () => {
    apiLogout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === "admin",
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
