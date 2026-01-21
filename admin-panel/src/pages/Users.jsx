import React, { useEffect, useState } from 'react';
import api from '../api/client.js';

const roles = [
  { value: '', label: 'All roles' },
  { value: 'farmer', label: 'Farmer' },
  { value: 'seller', label: 'Seller' },
  { value: 'mentor', label: 'Mentor' },
];

export default function Users({ adminUser, onLogout }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('all');
  const [error, setError] = useState('');

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError('');

      const params = {};
      if (search) params.search = search;
      if (role) params.role = role;
      if (status === 'active') params.isActive = true;
      if (status === 'blocked') params.isActive = false;

      const response = await api.get('/admin/users', { params });
      const data = response?.data || response;
      setUsers(data.users || []);
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.error || err?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleBlock = async (user) => {
    try {
      const nextActive = !user.isActive;
      await api.patch(`/admin/users/${user._id}/status`, { isActive: nextActive });
      setUsers((prev) =>
        prev.map((u) => (u._id === user._id ? { ...u, isActive: nextActive } : u))
      );
    } catch (err) {
      alert(err?.response?.data?.error || err?.message || 'Failed to update user status');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/10 border border-emerald-500/40 flex items-center justify-center">
              <span className="text-xl">🌱</span>
            </div>
            <div>
              <p className="text-sm font-semibold">Admin Panel</p>
              <p className="text-xs text-slate-400">
                Signed in as <span className="font-medium">{adminUser?.email}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="text-xs rounded-full border border-slate-700 px-3 py-1.5 text-slate-200 hover:bg-slate-800"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Users</h2>
            <p className="text-xs text-slate-400">
              Block / unblock farmers, sellers and mentors.
            </p>
          </div>

          <div className="flex flex-col gap-2 md:flex-row md:items-center">
            <div className="flex gap-2">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email or phone"
                className="w-52 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500/70"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1.5 text-xs"
              >
                {roles.map((r) => (
                  <option key={r.value || 'all'} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1.5 text-xs"
              >
                <option value="all">All status</option>
                <option value="active">Active</option>
                <option value="blocked">Blocked</option>
              </select>
            </div>
            <button
              onClick={fetchUsers}
              disabled={loading}
              className="rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-xs font-semibold text-slate-950 px-3 py-1.5"
            >
              {loading ? 'Loading...' : 'Refresh'}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-100">
            {error}
          </div>
        )}

        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60">
          <table className="min-w-full text-xs">
            <thead className="bg-slate-900/80">
              <tr className="text-left text-slate-400">
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium">Email</th>
                <th className="px-3 py-2 font-medium">Phone</th>
                <th className="px-3 py-2 font-medium">Role</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 && !loading && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-3 py-5 text-center text-slate-400"
                  >
                    No users found.
                  </td>
                </tr>
              )}
              {users.map((u) => (
                <tr
                  key={u._id}
                  className="border-t border-slate-800/80 hover:bg-slate-800/40"
                >
                  <td className="px-3 py-2">
                    <div className="flex flex-col">
                      <span className="font-medium text-slate-50">{u.name}</span>
                      <span className="text-[10px] text-slate-500">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-slate-200">{u.email}</td>
                  <td className="px-3 py-2 text-slate-200">{u.phone}</td>
                  <td className="px-3 py-2 capitalize">{u.role}</td>
                  <td className="px-3 py-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        u.isActive
                          ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/40'
                          : 'bg-red-500/10 text-red-200 border border-red-500/40'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Blocked'}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      onClick={() => toggleBlock(u)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold border ${
                        u.isActive
                          ? 'border-red-500/50 text-red-300 hover:bg-red-500/10'
                          : 'border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/10'
                      }`}
                    >
                      {u.isActive ? 'Block' : 'Unblock'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

