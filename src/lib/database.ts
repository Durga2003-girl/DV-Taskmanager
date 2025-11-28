import { supabase } from './supabase';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  profile_photo_url?: string;
  is_online: boolean;
  last_active: string;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  assigned_to: string;
  created_by: string;
  priority: 'Low' | 'Medium' | 'High';
  due_date: string;
  status: string;
  created_at: string;
  updated_at: string;
  assigned_user?: UserProfile;
}

export interface TaskAttachment {
  id: string;
  task_id: string;
  file_name: string;
  file_url: string;
  file_type: string;
  uploaded_by: string;
  created_at: string;
}

export interface TaskComment {
  id: string;
  task_id: string;
  user_id: string;
  comment: string;
  created_at: string;
  user?: UserProfile;
}

export interface ChatMessage {
  id: string;
  from_user_id: string;
  to_user_id: string;
  message: string;
  attachment_url?: string;
  is_read: boolean;
  created_at: string;
  from_user?: UserProfile;
  to_user?: UserProfile;
}

export interface CalendarEvent {
  id: string;
  user_id: string;
  title: string;
  event_date: string;
  event_type: 'Meeting' | 'Leave' | 'Personal';
  meeting_link?: string;
  description?: string;
  created_at: string;
}

export interface UserSettings {
  user_id: string;
  notify_task_assigned: boolean;
  notify_task_completed: boolean;
  notify_mentions: boolean;
  notify_chat_messages: boolean;
  sound_notifications: boolean;
  sound_chat: boolean;
  updated_at: string;
}

export const createOrUpdateUserProfile = async (
  userId: string,
  name: string,
  email: string
): Promise<UserProfile | null> => {
  const { data, error } = await supabase
    .from('user_profiles')
    .upsert({
      id: userId,
      name,
      email: email.toLowerCase(),
      is_online: true,
      last_active: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating/updating user profile:', error);
    return null;
  }

  return data;
};

export const updateUserOnlineStatus = async (
  userId: string,
  isOnline: boolean
): Promise<void> => {
  await supabase
    .from('user_profiles')
    .update({
      is_online: isOnline,
      last_active: new Date().toISOString(),
    })
    .eq('id', userId);
};

export const getAllUserProfiles = async (): Promise<UserProfile[]> => {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .order('name');

  if (error) {
    console.error('Error fetching user profiles:', error);
    return [];
  }

  return data || [];
};

export const getAllTasks = async (): Promise<Task[]> => {
  const { data, error } = await supabase
    .from('tasks')
    .select(`
      *,
      assigned_user:user_profiles!tasks_assigned_to_fkey(*)
    `)
    .order('due_date');

  if (error) {
    console.error('Error fetching tasks:', error);
    return [];
  }

  return data || [];
};

export const getMyTasks = async (userId: string): Promise<Task[]> => {
  const { data, error } = await supabase
    .from('tasks')
    .select(`
      *,
      assigned_user:user_profiles!tasks_assigned_to_fkey(*)
    `)
    .eq('assigned_to', userId)
    .order('due_date');

  if (error) {
    console.error('Error fetching my tasks:', error);
    return [];
  }

  return data || [];
};

export const createTask = async (
  title: string,
  description: string,
  assignedTo: string,
  createdBy: string,
  priority: 'Low' | 'Medium' | 'High',
  dueDate: string
): Promise<Task | null> => {
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      title,
      description,
      assigned_to: assignedTo,
      created_by: createdBy,
      priority,
      due_date: dueDate,
      status: 'Not Started',
    })
    .select(`
      *,
      assigned_user:user_profiles!tasks_assigned_to_fkey(*)
    `)
    .single();

  if (error) {
    console.error('Error creating task:', error);
    return null;
  }

  return data;
};

export const getTaskById = async (taskId: string): Promise<Task | null> => {
  const { data, error } = await supabase
    .from('tasks')
    .select(`
      *,
      assigned_user:user_profiles!tasks_assigned_to_fkey(*)
    `)
    .eq('id', taskId)
    .maybeSingle();

  if (error) {
    console.error('Error fetching task:', error);
    return null;
  }

  return data;
};

export const getTaskAttachments = async (taskId: string): Promise<TaskAttachment[]> => {
  const { data, error } = await supabase
    .from('task_attachments')
    .select('*')
    .eq('task_id', taskId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching attachments:', error);
    return [];
  }

  return data || [];
};

export const getTaskComments = async (taskId: string): Promise<TaskComment[]> => {
  const { data, error } = await supabase
    .from('task_comments')
    .select(`
      *,
      user:user_profiles(*)
    `)
    .eq('task_id', taskId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Error fetching comments:', error);
    return [];
  }

  return data || [];
};

export const createTaskComment = async (
  taskId: string,
  userId: string,
  comment: string
): Promise<TaskComment | null> => {
  const { data, error } = await supabase
    .from('task_comments')
    .insert({
      task_id: taskId,
      user_id: userId,
      comment,
    })
    .select(`
      *,
      user:user_profiles(*)
    `)
    .single();

  if (error) {
    console.error('Error creating comment:', error);
    return null;
  }

  return data;
};

export const getChatMessages = async (
  userId: string,
  otherUserId: string
): Promise<ChatMessage[]> => {
  const { data, error } = await supabase
    .from('chat_messages')
    .select(`
      *,
      from_user:user_profiles!chat_messages_from_user_id_fkey(*),
      to_user:user_profiles!chat_messages_to_user_id_fkey(*)
    `)
    .or(`and(from_user_id.eq.${userId},to_user_id.eq.${otherUserId}),and(from_user_id.eq.${otherUserId},to_user_id.eq.${userId})`)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Error fetching chat messages:', error);
    return [];
  }

  return data || [];
};

export const sendChatMessage = async (
  fromUserId: string,
  toUserId: string,
  message: string,
  attachmentUrl?: string
): Promise<ChatMessage | null> => {
  const { data, error } = await supabase
    .from('chat_messages')
    .insert({
      from_user_id: fromUserId,
      to_user_id: toUserId,
      message,
      attachment_url: attachmentUrl,
    })
    .select(`
      *,
      from_user:user_profiles!chat_messages_from_user_id_fkey(*),
      to_user:user_profiles!chat_messages_to_user_id_fkey(*)
    `)
    .single();

  if (error) {
    console.error('Error sending chat message:', error);
    return null;
  }

  return data;
};

export const getCalendarEvents = async (userId: string): Promise<CalendarEvent[]> => {
  const { data, error } = await supabase
    .from('calendar_events')
    .select('*')
    .eq('user_id', userId)
    .order('event_date', { ascending: true });

  if (error) {
    console.error('Error fetching calendar events:', error);
    return [];
  }

  return data || [];
};

export const createCalendarEvent = async (
  userId: string,
  title: string,
  eventDate: string,
  eventType: 'Meeting' | 'Leave' | 'Personal',
  meetingLink?: string,
  description?: string
): Promise<CalendarEvent | null> => {
  const { data, error } = await supabase
    .from('calendar_events')
    .insert({
      user_id: userId,
      title,
      event_date: eventDate,
      event_type: eventType,
      meeting_link: meetingLink,
      description,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating calendar event:', error);
    return null;
  }

  return data;
};

export const deleteCalendarEvent = async (eventId: string): Promise<boolean> => {
  const { error } = await supabase
    .from('calendar_events')
    .delete()
    .eq('id', eventId);

  if (error) {
    console.error('Error deleting calendar event:', error);
    return false;
  }

  return true;
};

export const getUserSettings = async (userId: string): Promise<UserSettings | null> => {
  const { data, error } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('Error fetching user settings:', error);
    return null;
  }

  if (!data) {
    const { data: newData, error: insertError } = await supabase
      .from('user_settings')
      .insert({
        user_id: userId,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error creating user settings:', insertError);
      return null;
    }

    return newData;
  }

  return data;
};

export const updateUserSettings = async (
  userId: string,
  settings: Partial<UserSettings>
): Promise<UserSettings | null> => {
  const { data, error } = await supabase
    .from('user_settings')
    .update(settings)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) {
    console.error('Error updating user settings:', error);
    return null;
  }

  return data;
};

export const updateUserProfile = async (
  userId: string,
  updates: { name?: string; email?: string; profile_photo_url?: string }
): Promise<UserProfile | null> => {
  const { data, error } = await supabase
    .from('user_profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    console.error('Error updating user profile:', error);
    return null;
  }

  return data;
};
