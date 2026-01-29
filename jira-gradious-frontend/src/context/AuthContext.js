import React, { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);


  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");

  if (storedToken && storedUser) {
    try {
      const parsedUser = JSON.parse(storedUser);
    setUser(parsedUser);
    setToken(storedToken);
  } catch {
    setUser(null);
    setToken(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
  }
}
  setLoadingAuth(false);
}, []);


  const login = (userObj, token) => {
    setUser(userObj);
    setToken(token);
    localStorage.setItem("user", JSON.stringify(userObj));
    localStorage.setItem("token", token);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
  };

  return <AuthContext.Provider value={{ user, token, login, logout, loadingAuth }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
