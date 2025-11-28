import { useState, useEffect } from 'react';
import { Bell, Settings, Users, Calendar, CheckSquare, MoreVertical, Paperclip, X } from 'lucide-react';
import { getAllUserProfiles, getAllTasks, createTask, Task, UserProfile } from '../lib/database';
import { supabase } from '../lib/supabase';

interface DashboardPageProps {
  onNavigate: (page: string, taskId?: string) => void;
}

type FilterType = 'Today' | 'Next' | 'Overdue';

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [employees, setEmployees] = useState<UserProfile[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeFilter, setActiveFilter] = useState<FilterType>('Today');
  const [attachments, setAttachments] = useState<File[]>([]);

  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    dueDate: '',
    assignedTo: '',
    priority: 'Medium' as 'Low' | 'Medium' | 'High',
  });

  useEffect(() => {
    loadData();

    const tasksChannel = supabase
      .channel('tasks_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
        },
        () => {
          loadTasks();
        }
      )
      .subscribe();

    const profilesChannel = supabase
      .channel('profiles_changes')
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
      supabase.removeChannel(tasksChannel);
      supabase.removeChannel(profilesChannel);
    };
  }, []);

  const loadData = async () => {
    await loadCurrentUser();
    await loadEmployees();
    await loadTasks();
  };

  const loadCurrentUser = async () => {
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
  };

  const loadEmployees = async () => {
    const profiles = await getAllUserProfiles();
    setEmployees(profiles);
  };

  const loadTasks = async () => {
    const allTasks = await getAllTasks();
    setTasks(allTasks);
  };

  const categorizeTask = (dueDate: string): FilterType => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);

    if (due < today) return 'Overdue';
    if (due.getTime() === today.getTime()) return 'Today';
    return 'Next';
  };

  const filteredTasks = tasks.filter(task => {
    const category = categorizeTask(task.due_date);
    return category === activeFilter;
  });

  const todayCount = tasks.filter(t => categorizeTask(t.due_date) === 'Today').length;
  const nextCount = tasks.filter(t => categorizeTask(t.due_date) === 'Next').length;
  const overdueCount = tasks.filter(t => categorizeTask(t.due_date) === 'Overdue').length;

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newTask.title || !newTask.dueDate || !newTask.assignedTo) return;

    await createTask(
      newTask.title,
      newTask.description,
      newTask.assignedTo,
      currentUser.id,
      newTask.priority,
      newTask.dueDate
    );

    setNewTask({ title: '', description: '', dueDate: '', assignedTo: '', priority: 'Medium' });
    setAttachments([]);
    loadTasks();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachments([...attachments, ...Array.from(e.target.files)]);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(attachments.filter((_, i) => i !== index));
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

  return (
    <div className="min-h-screen bg-[#F1F3F7] flex" style={{ fontFamily: 'Inter, Roboto, sans-serif' }}>
      <div className="w-64 bg-white rounded-r-3xl shadow-lg p-6 flex flex-col gap-8">
        <div className="flex items-center gap-2">
          <CheckSquare size={32} className="text-[#004CFF]" />
          <h1 className="text-xl font-[800] text-[#1A1A1A]">Task Manager</h1>
        </div>

        <nav className="flex flex-col gap-3">
          <div className="px-4 py-3 rounded-2xl bg-[#004CFF] text-white font-[600] flex items-center gap-3">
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
          <h2 className="text-3xl font-[800] text-[#1A1A1A]">Dashboard</h2>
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

        <div className="px-8 py-8 grid grid-cols-3 gap-6">
          <div
            onClick={() => setActiveFilter('Today')}
            className={`rounded-3xl shadow-[0_8px_24px_rgba(0,0,0,0.05)] p-6 border-l-4 cursor-pointer transition-all hover:shadow-[0_12px_32px_rgba(0,0,0,0.1)] ${
              activeFilter === 'Today' ? 'bg-[#004CFF] border-[#004CFF]' : 'bg-white border-[#004CFF]'
            }`}
          >
            <p className={`font-[500] text-sm ${activeFilter === 'Today' ? 'text-blue-100' : 'text-[#6D6D6D]'}`}>
              Today
            </p>
            <p className={`text-4xl font-[800] mt-2 ${activeFilter === 'Today' ? 'text-white' : 'text-[#1A1A1A]'}`}>
              {todayCount}
            </p>
          </div>
          <div
            onClick={() => setActiveFilter('Next')}
            className={`rounded-3xl shadow-[0_8px_24px_rgba(0,0,0,0.05)] p-6 border-l-4 cursor-pointer transition-all hover:shadow-[0_12px_32px_rgba(0,0,0,0.1)] ${
              activeFilter === 'Next' ? 'bg-[#FF8A34] border-[#FF8A34]' : 'bg-white border-[#FF8A34]'
            }`}
          >
            <p className={`font-[500] text-sm ${activeFilter === 'Next' ? 'text-orange-100' : 'text-[#6D6D6D]'}`}>
              Next
            </p>
            <p className={`text-4xl font-[800] mt-2 ${activeFilter === 'Next' ? 'text-white' : 'text-[#1A1A1A]'}`}>
              {nextCount}
            </p>
          </div>
          <div
            onClick={() => setActiveFilter('Overdue')}
            className={`rounded-3xl shadow-[0_8px_24px_rgba(0,0,0,0.05)] p-6 border-l-4 cursor-pointer transition-all hover:shadow-[0_12px_32px_rgba(0,0,0,0.1)] ${
              activeFilter === 'Overdue' ? 'bg-red-500 border-red-500' : 'bg-white border-red-500'
            }`}
          >
            <p className={`font-[500] text-sm ${activeFilter === 'Overdue' ? 'text-red-100' : 'text-[#6D6D6D]'}`}>
              Overdue
            </p>
            <p className={`text-4xl font-[800] mt-2 ${activeFilter === 'Overdue' ? 'text-white' : 'text-[#1A1A1A]'}`}>
              {overdueCount}
            </p>
          </div>
        </div>

        <div className="px-8 pb-8 grid grid-cols-3 gap-6 flex-1">
          <div className="col-span-1 flex flex-col gap-6">
            <div className="bg-white rounded-3xl shadow-[0_8px_24px_rgba(0,0,0,0.05)] p-6">
              <h3 className="text-lg font-[700] text-[#1A1A1A] mb-4">Team Availability</h3>
              <div className="flex flex-col gap-4">
                {employees.slice(0, 5).map((emp) => (
                  <div key={emp.id} className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-10 h-10 rounded-full bg-[#004CFF] text-white flex items-center justify-center font-[700] text-sm">
                        {getEmployeeInitials(emp.name)}
                      </div>
                      <div
                        className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
                          emp.is_online ? 'bg-green-500' : 'bg-red-500'
                        }`}
                      ></div>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-[600] text-[#1A1A1A]">{emp.name}</p>
                      <p className="text-xs text-[#6D6D6D]">
                        {emp.is_online ? 'Online' : 'Offline'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-3xl shadow-[0_8px_24px_rgba(0,0,0,0.05)] p-6 flex-1 overflow-y-auto">
              <h3 className="text-lg font-[700] text-[#1A1A1A] mb-4">Assign New Task</h3>
              <form onSubmit={handleAddTask} className="flex flex-col gap-4">
                <input
                  type="text"
                  placeholder="Task title"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="px-4 py-3 rounded-2xl border-2 border-[#D0D4DC] focus:outline-none focus:border-[#004CFF] transition-colors text-sm"
                  required
                />
                <textarea
                  placeholder="Description"
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  className="px-4 py-3 rounded-2xl border-2 border-[#D0D4DC] focus:outline-none focus:border-[#004CFF] transition-colors text-sm resize-none h-20"
                />

                <div>
                  <label className="flex items-center gap-2 px-4 py-3 rounded-2xl border-2 border-[#D0D4DC] hover:border-[#004CFF] transition-colors cursor-pointer text-sm text-[#6D6D6D]">
                    <Paperclip size={18} />
                    Attach Files
                    <input
                      type="file"
                      multiple
                      onChange={handleFileChange}
                      className="hidden"
                      accept="image/*,video/*,.pdf,.doc,.docx"
                    />
                  </label>
                  {attachments.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {attachments.map((file, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between px-3 py-2 bg-[#F1F3F7] rounded-xl text-xs"
                        >
                          <span className="text-[#1A1A1A] truncate flex-1">{file.name}</span>
                          <button
                            type="button"
                            onClick={() => removeAttachment(index)}
                            className="ml-2 text-[#6D6D6D] hover:text-red-500"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <input
                  type="date"
                  value={newTask.dueDate}
                  onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                  className="px-4 py-3 rounded-2xl border-2 border-[#D0D4DC] focus:outline-none focus:border-[#004CFF] transition-colors text-sm"
                  required
                />
                <select
                  value={newTask.assignedTo}
                  onChange={(e) => setNewTask({ ...newTask, assignedTo: e.target.value })}
                  className="px-4 py-3 rounded-2xl border-2 border-[#D0D4DC] focus:outline-none focus:border-[#004CFF] transition-colors text-sm"
                  required
                >
                  <option value="">Select employee</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name}
                    </option>
                  ))}
                </select>
                <select
                  value={newTask.priority}
                  onChange={(e) => setNewTask({ ...newTask, priority: e.target.value as any })}
                  className="px-4 py-3 rounded-2xl border-2 border-[#D0D4DC] focus:outline-none focus:border-[#004CFF] transition-colors text-sm"
                >
                  <option value="Low">Low Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="High">High Priority</option>
                </select>
                <button
                  type="submit"
                  className="w-full bg-[#004CFF] text-white font-[600] text-base px-9 py-4 rounded-2xl shadow-[0_8px_24px_rgba(0,0,0,0.05)] transition-all duration-200 hover:bg-[#0040CC] hover:shadow-[0_12px_32px_rgba(0,76,255,0.2)]"
                >
                  Add Task
                </button>
              </form>
            </div>
          </div>

          <div className="col-span-2 flex flex-col gap-3 overflow-y-auto max-h-[calc(100vh-380px)]">
            <div className="flex items-center gap-2 mb-2">
              <h3 className="text-lg font-[700] text-[#1A1A1A]">{activeFilter} Tasks</h3>
              <span className="text-sm font-[600] text-[#6D6D6D] bg-[#F1F3F7] px-3 py-1 rounded-full">
                {filteredTasks.length}
              </span>
            </div>

            {filteredTasks.length === 0 ? (
              <div className="flex items-center justify-center h-64 bg-white rounded-3xl shadow-[0_8px_24px_rgba(0,0,0,0.05)]">
                <p className="text-[#6D6D6D]">No {activeFilter.toLowerCase()} tasks</p>
              </div>
            ) : (
              filteredTasks.map((task) => (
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
                      <div className="w-8 h-8 rounded-full bg-[#FF8A34] text-white flex items-center justify-center font-[700] text-xs">
                        {task.assigned_user ? getEmployeeInitials(task.assigned_user.name) : '?'}
                      </div>
                      <span className="text-sm font-[500] text-[#1A1A1A]">
                        {task.assigned_user?.name || 'Unassigned'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-[600] px-3 py-1 rounded-full ${getPriorityColor(task.priority)}`}>
                        {task.priority}
                      </span>
                      <span className="text-xs text-[#6D6D6D]">{task.due_date}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
