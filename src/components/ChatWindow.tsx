import { useState, useEffect, useRef } from 'react';
import { X, Send, Paperclip } from 'lucide-react';
import { getChatMessages, sendChatMessage, UserProfile } from '../lib/database';
import { supabase } from '../lib/supabase';

interface ChatWindowProps {
  currentUserId: string;
  otherUser: UserProfile;
  onClose: () => void;
  soundEnabled: boolean;
}

export function ChatWindow({ currentUserId, otherUser, onClose, soundEnabled }: ChatWindowProps) {
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    loadMessages();

    const channel = supabase
      .channel('chat_messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
        },
        (payload) => {
          const newMsg = payload.new;
          if (
            (newMsg.from_user_id === currentUserId && newMsg.to_user_id === otherUser.id) ||
            (newMsg.from_user_id === otherUser.id && newMsg.to_user_id === currentUserId)
          ) {
            loadMessages();
            if (soundEnabled && newMsg.from_user_id === otherUser.id) {
              playMessageSound();
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId, otherUser.id, soundEnabled]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadMessages = async () => {
    const msgs = await getChatMessages(currentUserId, otherUser.id);
    setMessages(msgs);
  };

  const playMessageSound = () => {
    const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLYiTcIGWi77eefTRAMUKfj8LZjHAY4kdfyzHksBSR3x/DdkEAKFF606+uoVRQKRp/g8r5sIQUrgc7y2Ik3CBlou+3nn00QDFCn4/C2YxwGOJHX8sx5LAUkd8fw3ZBAC');
    audio.volume = 0.3;
    audio.play().catch(() => {});
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    setIsLoading(true);
    await sendChatMessage(currentUserId, otherUser.id, newMessage.trim());
    setNewMessage('');
    setIsLoading(false);
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    return date.toLocaleDateString();
  };

  return (
    <div className="fixed bottom-6 right-6 w-96 h-[500px] bg-white rounded-3xl shadow-[0_16px_48px_rgba(0,0,0,0.15)] flex flex-col z-50">
      <div className="flex items-center justify-between p-5 border-b border-[#E5E7EB]">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-[#004CFF] text-white flex items-center justify-center font-[700] text-sm">
              {otherUser.name.split(' ').map(n => n[0]).join('').toUpperCase()}
            </div>
            {otherUser.is_online && (
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
            )}
          </div>
          <div>
            <p className="font-[600] text-[#1A1A1A]">{otherUser.name}</p>
            <p className="text-xs text-[#6D6D6D]">
              {otherUser.is_online ? 'Online' : `Last active ${formatTime(otherUser.last_active)}`}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-2 hover:bg-[#F1F3F7] rounded-full transition-colors"
        >
          <X size={20} className="text-[#6D6D6D]" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-[#6D6D6D] text-sm">Start a conversation</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.from_user_id === currentUserId;
            return (
              <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] ${isOwn ? 'bg-[#004CFF] text-white' : 'bg-[#F1F3F7] text-[#1A1A1A]'} rounded-2xl px-4 py-3`}>
                  <p className="text-sm">{msg.message}</p>
                  <p className={`text-xs mt-1 ${isOwn ? 'text-blue-100' : 'text-[#6D6D6D]'}`}>
                    {formatTime(msg.created_at)}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSendMessage} className="p-5 border-t border-[#E5E7EB]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="p-2 hover:bg-[#F1F3F7] rounded-full transition-colors"
          >
            <Paperclip size={20} className="text-[#6D6D6D]" />
          </button>
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2 rounded-full border-2 border-[#D0D4DC] focus:outline-none focus:border-[#004CFF] transition-colors text-sm"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || isLoading}
            className={`p-2 rounded-full transition-colors ${
              newMessage.trim() && !isLoading
                ? 'bg-[#004CFF] text-white hover:bg-[#0040CC]'
                : 'bg-[#F1F3F7] text-[#6D6D6D] cursor-not-allowed'
            }`}
          >
            <Send size={20} />
          </button>
        </div>
      </form>
    </div>
  );
}
