import { useState, useEffect } from 'react';
import { Bell, Settings as SettingsIcon, CheckSquare, Users, Calendar, Save } from 'lucide-react';
import { getUserSettings, updateUserSettings, updateUserProfile, UserProfile, UserSettings } from '../lib/database';
import { supabase } from '../lib/supabase';

interface SettingsPageProps {
  onNavigate: (page: string) => void;
}

export function SettingsPage({ onNavigate }: SettingsPageProps) {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    loadCurrentUserAndSettings();
  }, []);

  const loadCurrentUserAndSettings = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      onNavigate('login');
      return;
    }

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    setCurrentUser(profile);
    if (profile) {
      setName(profile.name);
      setEmail(profile.email);

      const userSettings = await getUserSettings(profile.id);
      setSettings(userSettings);
    }
  };

  const getEmployeeInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    const updated = await updateUserProfile(currentUser.id, {
      name: name.trim(),
      email: email.toLowerCase(),
    });

    if (updated) {
      setSaveMessage('Profile updated successfully!');
      setTimeout(() => setSaveMessage(''), 3000);
      setCurrentUser(updated);
      localStorage.setItem('user', JSON.stringify({
        name: updated.name,
        email: updated.email
      }));
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setSaveMessage('Passwords do not match!');
      setTimeout(() => setSaveMessage(''), 3000);
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (!error) {
      setSaveMessage('Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setSaveMessage(''), 3000);
    } else {
      setSaveMessage('Failed to change password!');
      setTimeout(() => setSaveMessage(''), 3000);
    }
  };

  const handleToggleSetting = async (key: keyof UserSettings) => {
    if (!settings || !currentUser) return;

    const newValue = !settings[key];
    const updated = await updateUserSettings(currentUser.id, {
      [key]: newValue,
    });

    if (updated) {
      setSettings(updated);
    }
  };

  if (!currentUser || !settings) {
    return <div>Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-[#F1F3F7] flex" style={{ fontFamily: 'Inter, Roboto, sans-serif' }}>
      <div className="w-64 bg-white rounded-r-3xl shadow-lg p-6 flex flex-col gap-8">
        <div className="flex items-center gap-2">
          <CheckSquare size={32} className="text-[#004CFF]" />
          <h1 className="text-xl font-[800] text-[#1A1A1A]">Task Manager</h1>
        </div>

        <nav className="flex flex-col gap-3">
          <div
            onClick={() => onNavigate('dashboard')}
            className="px-4 py-3 rounded-2xl text-[#6D6D6D] font-[500] flex items-center gap-3 hover:bg-[#F1F3F7] transition-colors cursor-pointer"
          >
            <CheckSquare size={20} />
            Dashboard
          </div>
          <div
            onClick={() => onNavigate('mytasks')}
            className="px-4 py-3 rounded-2xl text-[#6D6D6D] font-[500] flex items-center gap-3 hover:bg-[#F1F3F7] transition-colors cursor-pointer"
          >
            <CheckSquare size={20} />
            My Tasks
          </div>
          <div
            onClick={() => onNavigate('employees')}
            className="px-4 py-3 rounded-2xl text-[#6D6D6D] font-[500] flex items-center gap-3 hover:bg-[#F1F3F7] transition-colors cursor-pointer"
          >
            <Users size={20} />
            Employees
          </div>
          <div
            onClick={() => onNavigate('calendar')}
            className="px-4 py-3 rounded-2xl text-[#6D6D6D] font-[500] flex items-center gap-3 hover:bg-[#F1F3F7] transition-colors cursor-pointer"
          >
            <Calendar size={20} />
            Calendar
          </div>
          <div className="px-4 py-3 rounded-2xl bg-[#004CFF] text-white font-[600] flex items-center gap-3">
            <SettingsIcon size={20} />
            Settings
          </div>
        </nav>
      </div>

      <div className="flex-1 flex flex-col">
        <div className="bg-white border-b border-[#E5E7EB] px-8 py-5 flex items-center justify-between">
          <h2 className="text-3xl font-[800] text-[#1A1A1A]">Settings</h2>
          <div className="flex items-center gap-6">
            <Bell size={24} className="text-[#6D6D6D] cursor-pointer hover:text-[#004CFF] transition-colors" />
            <div
              className="w-10 h-10 rounded-full bg-[#004CFF] text-white flex items-center justify-center font-[700] cursor-pointer"
              title={currentUser.name}
            >
              {getEmployeeInitials(currentUser.name)}
            </div>
          </div>
        </div>

        <div className="px-8 py-8 overflow-y-auto">
          {saveMessage && (
            <div className="mb-6 p-4 bg-green-50 border-2 border-green-200 rounded-2xl">
              <p className="text-sm font-[500] text-green-700">{saveMessage}</p>
            </div>
          )}

          <div className="max-w-3xl space-y-6">
            <div className="bg-white rounded-3xl shadow-[0_8px_24px_rgba(0,0,0,0.05)] p-8">
              <h3 className="text-xl font-[700] text-[#1A1A1A] mb-6">Profile Information</h3>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-sm font-[500] text-[#1A1A1A] mb-2">Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border-2 border-[#D0D4DC] focus:outline-none focus:border-[#004CFF] transition-colors"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-[500] text-[#1A1A1A] mb-2">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border-2 border-[#D0D4DC] focus:outline-none focus:border-[#004CFF] transition-colors"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="flex items-center gap-2 bg-[#004CFF] text-white font-[600] px-6 py-3 rounded-2xl hover:bg-[#0040CC] transition-colors"
                >
                  <Save size={20} />
                  Save Profile
                </button>
              </form>
            </div>

            <div className="bg-white rounded-3xl shadow-[0_8px_24px_rgba(0,0,0,0.05)] p-8">
              <h3 className="text-xl font-[700] text-[#1A1A1A] mb-6">Change Password</h3>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-[500] text-[#1A1A1A] mb-2">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border-2 border-[#D0D4DC] focus:outline-none focus:border-[#004CFF] transition-colors"
                    required
                    minLength={6}
                  />
                </div>
                <div>
                  <label className="block text-sm font-[500] text-[#1A1A1A] mb-2">Confirm Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border-2 border-[#D0D4DC] focus:outline-none focus:border-[#004CFF] transition-colors"
                    required
                    minLength={6}
                  />
                </div>
                <button
                  type="submit"
                  className="flex items-center gap-2 bg-[#004CFF] text-white font-[600] px-6 py-3 rounded-2xl hover:bg-[#0040CC] transition-colors"
                >
                  <Save size={20} />
                  Change Password
                </button>
              </form>
            </div>

            <div className="bg-white rounded-3xl shadow-[0_8px_24px_rgba(0,0,0,0.05)] p-8">
              <h3 className="text-xl font-[700] text-[#1A1A1A] mb-6">Notification Settings</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-[600] text-[#1A1A1A]">Task Assigned</p>
                    <p className="text-sm text-[#6D6D6D]">Get notified when a task is assigned to you</p>
                  </div>
                  <button
                    onClick={() => handleToggleSetting('notify_task_assigned')}
                    className={`relative w-14 h-8 rounded-full transition-colors ${
                      settings.notify_task_assigned ? 'bg-[#004CFF]' : 'bg-[#D0D4DC]'
                    }`}
                  >
                    <div
                      className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white transition-transform ${
                        settings.notify_task_assigned ? 'translate-x-6' : ''
                      }`}
                    ></div>
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-[600] text-[#1A1A1A]">Task Completed</p>
                    <p className="text-sm text-[#6D6D6D]">Get notified when a task is completed</p>
                  </div>
                  <button
                    onClick={() => handleToggleSetting('notify_task_completed')}
                    className={`relative w-14 h-8 rounded-full transition-colors ${
                      settings.notify_task_completed ? 'bg-[#004CFF]' : 'bg-[#D0D4DC]'
                    }`}
                  >
                    <div
                      className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white transition-transform ${
                        settings.notify_task_completed ? 'translate-x-6' : ''
                      }`}
                    ></div>
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-[600] text-[#1A1A1A]">Mentions</p>
                    <p className="text-sm text-[#6D6D6D]">Get notified when someone mentions you</p>
                  </div>
                  <button
                    onClick={() => handleToggleSetting('notify_mentions')}
                    className={`relative w-14 h-8 rounded-full transition-colors ${
                      settings.notify_mentions ? 'bg-[#004CFF]' : 'bg-[#D0D4DC]'
                    }`}
                  >
                    <div
                      className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white transition-transform ${
                        settings.notify_mentions ? 'translate-x-6' : ''
                      }`}
                    ></div>
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-[600] text-[#1A1A1A]">Chat Messages</p>
                    <p className="text-sm text-[#6D6D6D]">Get notified when you receive a chat message</p>
                  </div>
                  <button
                    onClick={() => handleToggleSetting('notify_chat_messages')}
                    className={`relative w-14 h-8 rounded-full transition-colors ${
                      settings.notify_chat_messages ? 'bg-[#004CFF]' : 'bg-[#D0D4DC]'
                    }`}
                  >
                    <div
                      className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white transition-transform ${
                        settings.notify_chat_messages ? 'translate-x-6' : ''
                      }`}
                    ></div>
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl shadow-[0_8px_24px_rgba(0,0,0,0.05)] p-8">
              <h3 className="text-xl font-[700] text-[#1A1A1A] mb-6">Sound Settings</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-[600] text-[#1A1A1A]">Notification Sound</p>
                    <p className="text-sm text-[#6D6D6D]">Play sound for notifications</p>
                  </div>
                  <button
                    onClick={() => handleToggleSetting('sound_notifications')}
                    className={`relative w-14 h-8 rounded-full transition-colors ${
                      settings.sound_notifications ? 'bg-[#004CFF]' : 'bg-[#D0D4DC]'
                    }`}
                  >
                    <div
                      className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white transition-transform ${
                        settings.sound_notifications ? 'translate-x-6' : ''
                      }`}
                    ></div>
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-[600] text-[#1A1A1A]">Chat Message Sound</p>
                    <p className="text-sm text-[#6D6D6D]">Play sound when receiving chat messages</p>
                  </div>
                  <button
                    onClick={() => handleToggleSetting('sound_chat')}
                    className={`relative w-14 h-8 rounded-full transition-colors ${
                      settings.sound_chat ? 'bg-[#004CFF]' : 'bg-[#D0D4DC]'
                    }`}
                  >
                    <div
                      className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white transition-transform ${
                        settings.sound_chat ? 'translate-x-6' : ''
                      }`}
                    ></div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
