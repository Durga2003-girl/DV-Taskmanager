import { useState, useEffect } from 'react';
import { Bell, Settings, CheckSquare, Users, Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { getCalendarEvents, createCalendarEvent, deleteCalendarEvent, CalendarEvent, UserProfile } from '../lib/database';
import { supabase } from '../lib/supabase';

interface CalendarPageProps {
  onNavigate: (page: string) => void;
}

export function CalendarPage({ onNavigate }: CalendarPageProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showEventPanel, setShowEventPanel] = useState(false);
  const [newEvent, setNewEvent] = useState({
    title: '',
    eventType: 'Meeting' as 'Meeting' | 'Leave' | 'Personal',
    meetingLink: '',
    description: '',
  });

  useEffect(() => {
    loadCurrentUserAndEvents();
  }, []);

  const loadCurrentUserAndEvents = async () => {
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
      const userEvents = await getCalendarEvents(profile.id);
      setEvents(userEvents);
    }
  };

  const getEmployeeInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase();
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    return { daysInMonth, startingDayOfWeek };
  };

  const { daysInMonth, startingDayOfWeek } = getDaysInMonth(currentDate);

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const handleDateClick = (day: number) => {
    const clickedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    setSelectedDate(clickedDate);
    setShowEventPanel(true);
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !selectedDate || !newEvent.title) return;

    const dateString = selectedDate.toISOString().split('T')[0];
    await createCalendarEvent(
      currentUser.id,
      newEvent.title,
      dateString,
      newEvent.eventType,
      newEvent.meetingLink || undefined,
      newEvent.description || undefined
    );

    setNewEvent({ title: '', eventType: 'Meeting', meetingLink: '', description: '' });
    loadCurrentUserAndEvents();
  };

  const handleDeleteEvent = async (eventId: string) => {
    await deleteCalendarEvent(eventId);
    loadCurrentUserAndEvents();
  };

  const getEventsForDate = (day: number) => {
    const dateString = new Date(currentDate.getFullYear(), currentDate.getMonth(), day).toISOString().split('T')[0];
    return events.filter(e => e.event_date === dateString);
  };

  const getEventTypeColor = (type: string) => {
    switch (type) {
      case 'Meeting':
        return 'bg-[#004CFF]';
      case 'Leave':
        return 'bg-[#FF3B3B]';
      case 'Personal':
        return 'bg-[#FF8A34]';
      default:
        return 'bg-[#6D6D6D]';
    }
  };

  const selectedDateEvents = selectedDate ? getEventsForDate(selectedDate.getDate()) : [];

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
          <div className="px-4 py-3 rounded-2xl bg-[#004CFF] text-white font-[600] flex items-center gap-3">
            <CalendarIcon size={20} />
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
          <h2 className="text-3xl font-[800] text-[#1A1A1A]">Calendar</h2>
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

        <div className="px-8 py-8 flex gap-6">
          <div className="flex-1">
            <div className="bg-white rounded-3xl shadow-[0_8px_24px_rgba(0,0,0,0.05)] p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-[700] text-[#1A1A1A]">
                  {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={previousMonth}
                    className="p-2 hover:bg-[#F1F3F7] rounded-full transition-colors"
                  >
                    <ChevronLeft size={20} className="text-[#6D6D6D]" />
                  </button>
                  <button
                    onClick={nextMonth}
                    className="p-2 hover:bg-[#F1F3F7] rounded-full transition-colors"
                  >
                    <ChevronRight size={20} className="text-[#6D6D6D]" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-2 mb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                  <div key={day} className="text-center font-[600] text-[#6D6D6D] text-sm py-2">
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: startingDayOfWeek }).map((_, index) => (
                  <div key={`empty-${index}`} className="aspect-square"></div>
                ))}
                {Array.from({ length: daysInMonth }).map((_, index) => {
                  const day = index + 1;
                  const dayEvents = getEventsForDate(day);
                  const isToday = new Date().getDate() === day &&
                                  new Date().getMonth() === currentDate.getMonth() &&
                                  new Date().getFullYear() === currentDate.getFullYear();

                  return (
                    <div
                      key={day}
                      onClick={() => handleDateClick(day)}
                      className={`aspect-square rounded-2xl border-2 ${
                        isToday ? 'border-[#004CFF] bg-blue-50' : 'border-[#E5E7EB]'
                      } p-2 cursor-pointer hover:border-[#004CFF] transition-colors flex flex-col`}
                    >
                      <span className={`text-sm font-[600] ${isToday ? 'text-[#004CFF]' : 'text-[#1A1A1A]'}`}>
                        {day}
                      </span>
                      <div className="flex-1 flex flex-col gap-1 mt-1">
                        {dayEvents.slice(0, 2).map((event) => (
                          <div
                            key={event.id}
                            className={`w-full h-1 rounded-full ${getEventTypeColor(event.event_type)}`}
                          ></div>
                        ))}
                        {dayEvents.length > 2 && (
                          <span className="text-[10px] text-[#6D6D6D]">+{dayEvents.length - 2}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-[#004CFF]"></div>
                  <span className="text-sm text-[#6D6D6D]">Meeting</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-[#FF3B3B]"></div>
                  <span className="text-sm text-[#6D6D6D]">Leave</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-[#FF8A34]"></div>
                  <span className="text-sm text-[#6D6D6D]">Personal</span>
                </div>
              </div>
            </div>
          </div>

          {showEventPanel && selectedDate && (
            <div className="w-96 bg-white rounded-3xl shadow-[0_8px_24px_rgba(0,0,0,0.05)] p-6 flex flex-col">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-[700] text-[#1A1A1A]">
                  {selectedDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
                </h3>
                <button
                  onClick={() => setShowEventPanel(false)}
                  className="p-2 hover:bg-[#F1F3F7] rounded-full transition-colors"
                >
                  <X size={20} className="text-[#6D6D6D]" />
                </button>
              </div>

              <form onSubmit={handleAddEvent} className="flex flex-col gap-4 mb-6">
                <input
                  type="text"
                  placeholder="Event title"
                  value={newEvent.title}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                  className="px-4 py-3 rounded-2xl border-2 border-[#D0D4DC] focus:outline-none focus:border-[#004CFF] transition-colors text-sm"
                  required
                />
                <select
                  value={newEvent.eventType}
                  onChange={(e) => setNewEvent({ ...newEvent, eventType: e.target.value as any })}
                  className="px-4 py-3 rounded-2xl border-2 border-[#D0D4DC] focus:outline-none focus:border-[#004CFF] transition-colors text-sm"
                >
                  <option value="Meeting">Meeting</option>
                  <option value="Leave">Leave</option>
                  <option value="Personal">Personal</option>
                </select>
                {newEvent.eventType === 'Meeting' && (
                  <input
                    type="url"
                    placeholder="Meeting link (optional)"
                    value={newEvent.meetingLink}
                    onChange={(e) => setNewEvent({ ...newEvent, meetingLink: e.target.value })}
                    className="px-4 py-3 rounded-2xl border-2 border-[#D0D4DC] focus:outline-none focus:border-[#004CFF] transition-colors text-sm"
                  />
                )}
                <textarea
                  placeholder="Description (optional)"
                  value={newEvent.description}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                  className="px-4 py-3 rounded-2xl border-2 border-[#D0D4DC] focus:outline-none focus:border-[#004CFF] transition-colors text-sm resize-none h-20"
                />
                <button
                  type="submit"
                  className="w-full bg-[#004CFF] text-white font-[600] text-base px-6 py-3 rounded-2xl hover:bg-[#0040CC] transition-colors"
                >
                  Add Event
                </button>
              </form>

              <div className="flex-1 overflow-y-auto">
                <h4 className="text-sm font-[600] text-[#6D6D6D] uppercase mb-3">Events</h4>
                {selectedDateEvents.length === 0 ? (
                  <p className="text-sm text-[#6D6D6D]">No events for this day</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {selectedDateEvents.map((event) => (
                      <div
                        key={event.id}
                        className="bg-[#F1F3F7] rounded-2xl p-4 flex items-start justify-between"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <div className={`w-3 h-3 rounded-full ${getEventTypeColor(event.event_type)}`}></div>
                            <h5 className="font-[600] text-[#1A1A1A] text-sm">{event.title}</h5>
                          </div>
                          {event.description && (
                            <p className="text-xs text-[#6D6D6D] mb-2">{event.description}</p>
                          )}
                          {event.meeting_link && (
                            <a
                              href={event.meeting_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-[#004CFF] hover:underline"
                            >
                              Join Meeting
                            </a>
                          )}
                        </div>
                        <button
                          onClick={() => handleDeleteEvent(event.id)}
                          className="p-1 hover:bg-white rounded-full transition-colors"
                        >
                          <X size={16} className="text-[#6D6D6D]" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
