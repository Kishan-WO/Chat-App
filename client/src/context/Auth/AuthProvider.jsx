import { useState, useEffect, useCallback } from "react";
import { AuthContext } from "./AuthContext";
import { getMeApi, loginApi, registerApi, logoutApi } from "../../api/auth.api";

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await getMeApi();
        setUser(res.data.data);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, []);

  const register = useCallback(async (data) => {
    const res = await registerApi(data);
    setUser(res.data.data);
    return res.data.data;
  }, []);

  const login = useCallback(async (data) => {
    const res = await loginApi(data);
    setUser(res.data.data);
    return res.data.data;
  }, []);

  const logout = useCallback(async () => {
    await logoutApi();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;