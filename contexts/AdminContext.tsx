import React, { createContext, useState, useContext, useEffect } from 'react';
import { API_URL } from '../constants';

interface Admin {
  id: number;
  nom_complet: string;
  email: string;
  role: 'super_admin' | 'admin' | 'validateur';
}

interface AdminContextType {
  admin: Admin | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  hasRole: (roles: string[]) => boolean;
}

const AdminContext = createContext<AdminContextType | undefined>(undefined);

export const useAdmin = () => {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
};

export const AdminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Vérifier le token au chargement
    const storedToken = localStorage.getItem('admin_token');
    const storedAdmin = localStorage.getItem('admin');

    if (storedToken && storedAdmin) {
      setToken(storedToken);
      setAdmin(JSON.parse(storedAdmin));
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await fetch(`${API_URL}/admin/login.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (data.success) {
        setAdmin(data.admin);
        setToken(data.token);
        localStorage.setItem('admin_token', data.token);
        localStorage.setItem('admin', JSON.stringify(data.admin));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Erreur login:', error);
      return false;
    }
  };

  const logout = () => {
    setAdmin(null);
    setToken(null);
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin');
  };

  const hasRole = (roles: string[]) => {
    if (!admin) return false;
    return roles.includes(admin.role);
  };

  return (
    <AdminContext.Provider value={{
      admin,
      token,
      loading,
      login,
      logout,
      isAuthenticated: !!admin,
      hasRole
    }}>
      {children}
    </AdminContext.Provider>
  );
};