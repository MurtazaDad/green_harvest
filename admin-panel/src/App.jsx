import React, { useEffect, useState } from 'react';
import Login from './pages/Login.jsx';
import Users from './pages/Users.jsx';

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('adminToken'));
  const [adminUser, setAdminUser] = useState(() => {
    const stored = localStorage.getItem('adminUser');
    return stored ? JSON.parse(stored) : null;
  });

  useEffect(() => {
    if (!token) {
      setAdminUser(null);
    }
  }, [token]);

  const handleLoginSuccess = (data) => {
    if (!data?.user || !data?.token) {
      alert('Unexpected login response from server');
      return;
    }

    if (data.user.role !== 'admin') {
      alert('This panel is only for admin accounts.');
      return;
    }

    localStorage.setItem('adminToken', data.token);
    localStorage.setItem('adminUser', JSON.stringify(data.user));
    setToken(data.token);
    setAdminUser(data.user);
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    setToken(null);
    setAdminUser(null);
  };

  if (!token || !adminUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return <Users adminUser={adminUser} onLogout={handleLogout} />;
}

