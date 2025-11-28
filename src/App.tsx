import { useState, useEffect } from 'react';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { SignUpPage } from './pages/SignUpPage';
import { DashboardPage } from './pages/DashboardPage';
import { TaskDetailsPage } from './pages/TaskDetailsPage';
import { MyTasksPage } from './pages/MyTasksPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { CalendarPage } from './pages/CalendarPage';
import { SettingsPage } from './pages/SettingsPage';
import { supabase } from './lib/supabase';
import { updateUserOnlineStatus } from './lib/database';

function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [taskId, setTaskId] = useState<string>();
  const [userId, setUserId] = useState<string | null>(null);

  const handleNavigate = (page: string, id?: string) => {
    setCurrentPage(page);
    if (id) {
      setTaskId(id);
    }
  };

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const protectedPages = ['dashboard', 'taskDetails', 'mytasks', 'employees', 'calendar', 'settings'];

      if (!session && protectedPages.includes(currentPage)) {
        setCurrentPage('login');
      } else if (session) {
        setUserId(session.user.id);
        await updateUserOnlineStatus(session.user.id, true);
      }
    };

    checkAuth();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      const protectedPages = ['dashboard', 'taskDetails', 'mytasks', 'employees', 'calendar', 'settings'];

      if (!session && protectedPages.includes(currentPage)) {
        setCurrentPage('login');
        setUserId(null);
      } else if (session) {
        setUserId(session.user.id);
        (async () => {
          await updateUserOnlineStatus(session.user.id, true);
        })();
      }
    });

    const handleVisibilityChange = async () => {
      if (userId) {
        const isOnline = !document.hidden;
        await updateUserOnlineStatus(userId, isOnline);
      }
    };

    const handleBeforeUnload = async () => {
      if (userId) {
        await updateUserOnlineStatus(userId, false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (authListener?.subscription) {
        authListener.subscription.unsubscribe();
      }
    };
  }, [currentPage, userId]);

  return (
    <>
      {currentPage === 'home' && <HomePage onNavigate={handleNavigate} />}
      {currentPage === 'login' && <LoginPage onNavigate={handleNavigate} />}
      {currentPage === 'signup' && <SignUpPage onNavigate={handleNavigate} />}
      {currentPage === 'dashboard' && <DashboardPage onNavigate={handleNavigate} />}
      {currentPage === 'mytasks' && <MyTasksPage onNavigate={handleNavigate} />}
      {currentPage === 'employees' && <EmployeesPage onNavigate={handleNavigate} />}
      {currentPage === 'calendar' && <CalendarPage onNavigate={handleNavigate} />}
      {currentPage === 'settings' && <SettingsPage onNavigate={handleNavigate} />}
      {currentPage === 'taskDetails' && <TaskDetailsPage taskId={taskId} onNavigate={handleNavigate} />}
    </>
  );
}

export default App;
