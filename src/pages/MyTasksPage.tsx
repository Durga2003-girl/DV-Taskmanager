import { useState, useEffect } from 'react';
import { Bell, Settings, CheckSquare, MoreVertical, Calendar, Users } from 'lucide-react';
import { getMyTasks, Task, UserProfile } from '../lib/database';
import { supabase } from '../lib/supabase';

interface MyTasksPageProps {
  onNavigate: (page: string, taskId?: string) => void;
}

export function MyTasksPage({ onNavigate }: MyTasksPageProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    loadCurrentUserAndTasks();
  }, []);

  const loadCurrentUserAndTasks = async () => {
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
      const myTasks = await getMyTasks(profile.id);
      setTasks(myTasks);
    }
  };

  const getEmployeeInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase();
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High':
        return 'bg-red-100 text-red-700';
      case 'Medium':
        return 'bg-yellow-100 text-yellow-700';
      case 'Low':
        return 'bg-green-100 text-green-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const categorizeTask = (dueDate: string): 'Today' | 'Next' | 'Overdue' => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);

    if (due < today) return 'Overdue';
    if (due.getTime() === today.getTime()) return 'Today';
    return 'Next';
  };

  const tasksByCategory = {
    Today: tasks.filter((t) => categorizeTask(t.due_date) === 'Today'),
    Next: tasks.filter((t) => categorizeTask(t.due_date) === 'Next'),
    Overdue: tasks.filter((t) => categorizeTask(t.due_date) === 'Overdue'),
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
          <div className="px-4 py-3 rounded-2xl bg-[#004CFF] text-white font-[600] flex items-center gap-3">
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
          <h2 className="text-3xl font-[800] text-[#1A1A1A]">My Tasks</h2>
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

        <div className="px-8 py-8 flex flex-col gap-6 overflow-y-auto">
          {tasks.length === 0 ? (
            <div className="flex items-center justify-center h-64">
              <p className="text-[#6D6D6D] text-lg">No tasks assigned to you</p>
            </div>
          ) : (
            Object.entries(tasksByCategory).map(([category, categoryTasks]) => (
              categoryTasks.length > 0 && (
                <div key={category}>
                  <div className="flex items-center gap-2 mb-4">
                    <h3 className="text-lg font-[700] text-[#1A1A1A]">{category}</h3>
                    <span className="text-sm font-[600] text-[#6D6D6D] bg-[#F1F3F7] px-3 py-1 rounded-full">
                      {categoryTasks.length}
                    </span>
                  </div>
                  <div className="flex flex-col gap-3">
                    {categoryTasks.map((task) => (
                      <div
                        key={task.id}
                        onClick={() => onNavigate('taskDetails', task.id)}
                        className="bg-white rounded-2xl shadow-[0_8px_24px_rgba(0,0,0,0.05)] p-5 hover:shadow-[0_12px_32px_rgba(0,0,0,0.1)] transition-all cursor-pointer border-l-4 border-[#004CFF]"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <h4 className="font-[600] text-[#1A1A1A] text-base flex-1">{task.title}</h4>
                          <MoreVertical size={18} className="text-[#6D6D6D] hover:text-[#004CFF] transition-colors" />
                        </div>
                        <p className="text-sm text-[#6D6D6D] mb-4">{task.description}</p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-[600] px-3 py-1 rounded-full ${getPriorityColor(task.priority)}`}>
                              {task.priority}
                            </span>
                          </div>
                          <span className="text-xs text-[#6D6D6D]">{task.due_date}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            ))
          )}
        </div>
      </div>
    </div>
  );
}
