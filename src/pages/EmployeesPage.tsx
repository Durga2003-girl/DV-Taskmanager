import { useState, useEffect } from 'react';
import { MessageCircle, Bell, Settings, CheckSquare } from 'lucide-react';
import { getAllUserProfiles, UserProfile, getUserSettings } from '../lib/database';
import { ChatWindow } from '../components/ChatWindow';
import { supabase } from '../lib/supabase';

interface EmployeesPageProps {
  onNavigate: (page: string) => void;
}

export function EmployeesPage({ onNavigate }: EmployeesPageProps) {
  const [employees, setEmployees] = useState<UserProfile[]>([]);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [chatWithUser, setChatWithUser] = useState<UserProfile | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);

  useEffect(() => {
    loadEmployees();
    loadCurrentUser();
    loadSettings();

    const channel = supabase
      .channel('user_profiles_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_profiles',
        },
        () => {
          loadEmployees();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadEmployees = async () => {
    const profiles = await getAllUserProfiles();
    setEmployees(profiles);
  };

  const loadCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();
      setCurrentUser(data);
    }
  };

  const loadSettings = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const settings = await getUserSettings(user.id);
      if (settings) {
        setSoundEnabled(settings.sound_chat);
      }
    }
  };

  const formatLastActive = (lastActive: string) => {
    const date = new Date(lastActive);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minutes ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hours ago`;

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Yesterday';
    return `${diffDays} days ago`;
  };

  const getEmployeeInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase();
  };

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
          <div className="px-4 py-3 rounded-2xl bg-[#004CFF] text-white font-[600] flex items-center gap-3">
            <MessageCircle size={20} />
            Employees
          </div>
          <div
            onClick={() => onNavigate('calendar')}
            className="px-4 py-3 rounded-2xl text-[#6D6D6D] font-[500] flex items-center gap-3 hover:bg-[#F1F3F7] transition-colors cursor-pointer"
          >
            <CheckSquare size={20} />
            Calendar
          </div>
          <div
            onClick={() => onNavigate('settings')}
            className="px-4 py-3 rounded-2xl text-[#6D6D6D] font-[500] flex items-center gap-3 hover:bg-[#F1F3F7] transition-colors cursor-pointer"
          >
            <Settings size={20} />
            Settings
          </div>
        </nav>
      </div>

      <div className="flex-1 flex flex-col">
        <div className="bg-white border-b border-[#E5E7EB] px-8 py-5 flex items-center justify-between">
          <h2 className="text-3xl font-[800] text-[#1A1A1A]">Employees</h2>
          <div className="flex items-center gap-6">
            <Bell size={24} className="text-[#6D6D6D] cursor-pointer hover:text-[#004CFF] transition-colors" />
            <div
              className="w-10 h-10 rounded-full bg-[#004CFF] text-white flex items-center justify-center font-[700] cursor-pointer"
              title={currentUser?.name || 'User'}
            >
              {currentUser ? getEmployeeInitials(currentUser.name) : 'U'}
            </div>
          </div>
        </div>

        <div className="px-8 py-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {employees.map((employee) => (
              <div
                key={employee.id}
                className="bg-white rounded-3xl shadow-[0_8px_24px_rgba(0,0,0,0.05)] p-6 hover:shadow-[0_12px_32px_rgba(0,0,0,0.1)] transition-all"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-16 h-16 rounded-full bg-[#004CFF] text-white flex items-center justify-center font-[700] text-xl">
                        {getEmployeeInitials(employee.name)}
                      </div>
                      <div
                        className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-white ${
                          employee.is_online ? 'bg-green-500' : 'bg-red-500'
                        }`}
                      ></div>
                    </div>
                  </div>
                  {currentUser && employee.id !== currentUser.id && (
                    <button
                      onClick={() => setChatWithUser(employee)}
                      className="p-2 rounded-full hover:bg-[#F1F3F7] transition-colors"
                    >
                      <MessageCircle size={20} className="text-[#004CFF]" />
                    </button>
                  )}
                </div>

                <h3 className="text-lg font-[700] text-[#1A1A1A] mb-2">{employee.name}</h3>
                <p className="text-sm text-[#6D6D6D] mb-3">{employee.email}</p>

                <div className="flex items-center gap-2">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      employee.is_online ? 'bg-green-500' : 'bg-red-500'
                    }`}
                  ></div>
                  <span className="text-sm font-[500] text-[#1A1A1A]">
                    {employee.is_online ? 'Online' : 'Offline'}
                  </span>
                </div>

                {!employee.is_online && (
                  <p className="text-xs text-[#6D6D6D] mt-2">
                    Last active {formatLastActive(employee.last_active)}
                  </p>
                )}
              </div>
            ))}
          </div>

          {employees.length === 0 && (
            <div className="flex items-center justify-center h-64">
              <p className="text-[#6D6D6D] text-lg">No employees found</p>
            </div>
          )}
        </div>
      </div>

      {chatWithUser && currentUser && (
        <ChatWindow
          currentUserId={currentUser.id}
          otherUser={chatWithUser}
          onClose={() => setChatWithUser(null)}
          soundEnabled={soundEnabled}
        />
      )}
    </div>
  );
}
