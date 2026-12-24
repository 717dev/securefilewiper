import React, { useState } from 'react';
import { UserCircle, KeyRound, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, extractApiError } from '../api/client';
import { formatDateTime } from '../utils/format';

export function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const { notify } = useToast();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.put('/auth/profile', { fullName });
      await refreshProfile();
      notify('success', 'Profile updated', 'Your display name has been saved.');
    } catch (err) {
      notify('error', 'Update failed', extractApiError(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPwd(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      notify('success', 'Password changed', 'Your account password has been securely updated with BCrypt.');
    } catch (err) {
      notify('error', 'Password change failed', extractApiError(err));
    } finally {
      setChangingPwd(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <UserCircle className="h-6 w-6 text-cyan-400" /> User Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage your account details and authentication credentials.
        </p>
      </div>

      <form onSubmit={handleSaveProfile} className="card-panel p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Account Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <span className="text-slate-500">Username</span>
            <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">{user?.username}</p>
          </div>
          <div>
            <span className="text-slate-500">Email</span>
            <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">{user?.email}</p>
          </div>
          <div>
            <span className="text-slate-500">Roles</span>
            <p className="font-mono text-cyan-500 mt-0.5">{user?.roles?.join(', ') || 'ROLE_USER'}</p>
          </div>
          <div>
            <span className="text-slate-500">Member Since</span>
            <p className="text-slate-900 dark:text-white mt-0.5">{formatDateTime(user?.createdAt)}</p>
          </div>
        </div>

        <div className="pt-2">
          <label htmlFor="fullName" className="block text-xs font-semibold text-slate-500 mb-1">
            Full Name
          </label>
          <input
            id="fullName"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="input-field max-w-md"
            required
          />
        </div>

        <button type="submit" disabled={savingProfile} className="btn-primary">
          <Save className="h-4 w-4" /> {savingProfile ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

      <form onSubmit={handleChangePassword} className="card-panel p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-amber-400" /> Change Password
        </h2>
        <div className="space-y-3 max-w-md">
          <div>
            <label htmlFor="currentPwd" className="block text-xs font-semibold text-slate-500 mb-1">
              Current Password
            </label>
            <input
              id="currentPwd"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input-field"
              required
            />
          </div>
          <div>
            <label htmlFor="newPwd" className="block text-xs font-semibold text-slate-500 mb-1">
              New Password (min 8 chars, upper, lower, digit)
            </label>
            <input
              id="newPwd"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input-field"
              required
            />
          </div>
        </div>
        <button type="submit" disabled={changingPwd} className="btn-secondary">
          {changingPwd ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}
