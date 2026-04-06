'use client';

import { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { Message, OnlineUser, UserProfile } from '@/types';
import { useTheme } from '@/contexts/ThemeContext';
import ProfileSetup from './ProfileSetup';

export default function Chat() {
  const { currentTheme, userProfile, setUserProfile } = useTheme();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [rateLimitWarning, setRateLimitWarning] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Ref to always access current userProfile inside socket callbacks (avoids stale closure)
  const userProfileRef = useRef<UserProfile | null>(null);
  userProfileRef.current = userProfile;

  // Typing state
  const isTypingRef = useRef(false);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (socket) return;

    const socketInstance = io({
      transports: ['polling', 'websocket'],
      upgrade: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 20000,
    });

    setSocket(socketInstance);

    socketInstance.on('connect', () => {
      setIsConnected(true);
    });

    socketInstance.on('disconnect', () => {
      setIsConnected(false);
    });

    socketInstance.on('connect_error', () => {
      setIsConnected(false);
    });

    socketInstance.on('rate_limited', () => {
      setRateLimitWarning(true);
      setTimeout(() => setRateLimitWarning(false), 3000);
    });

    // Online users list
    socketInstance.on('users_update', (users: OnlineUser[]) => {
      setOnlineUsers(users);
    });

    // Typing indicator
    socketInstance.on('typing_update', (names: string[]) => {
      setTypingUsers(names);
    });

    // Incoming messages
    socketInstance.on('message', (message: Message) => {
      const profile = userProfileRef.current;
      const isOwn = message.username === profile?.username;

      setMessages((prev) => {
        // Replace optimistic message if clientMsgId matches
        if (isOwn && message.clientMsgId) {
          const idx = prev.findIndex(m => m.id === message.clientMsgId);
          if (idx !== -1) {
            const updated = [...prev];
            updated[idx] = { ...message, status: 'delivered' };
            return updated;
          }
        }
        // Dedup by server ID
        if (prev.find(m => m.id === message.id)) return prev;
        return [...prev, { ...message, status: isOwn ? 'delivered' : undefined }];
      });

      // Let the sender know we received (and are viewing) their message
      if (!isOwn) {
        socketInstance.emit('read_receipt', { messageId: message.id });
      }
    });

    // Server confirms one of our messages was read by someone else
    socketInstance.on('message_read', ({ messageId }: { messageId: string }) => {
      setMessages(prev =>
        prev.map(m => m.id === messageId ? { ...m, status: 'read' } : m)
      );
    });

    return () => {
      socketInstance.off('connect');
      socketInstance.off('disconnect');
      socketInstance.off('connect_error');
      socketInstance.off('message');
      socketInstance.off('rate_limited');
      socketInstance.off('users_update');
      socketInstance.off('typing_update');
      socketInstance.off('message_read');
      socketInstance.disconnect();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Register with server when both socket and profile are ready
  useEffect(() => {
    if (!socket || !userProfile) return;
    socket.emit('register', {
      username: userProfile.username,
      displayName: userProfile.displayName,
      avatar: userProfile.avatar,
    });
  }, [socket, userProfile]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const stopTyping = (socketInstance: Socket) => {
    if (isTypingRef.current) {
      isTypingRef.current = false;
      socketInstance.emit('typing_stop');
    }
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    if (!socket || !isConnected) return;

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit('typing_start');
    }

    // Auto-stop after 2 seconds of inactivity
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      isTypingRef.current = false;
      socket.emit('typing_stop');
    }, 2000);
  };

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket || !userProfile || !isConnected) return;

    // Stop typing indicator immediately
    stopTyping(socket);

    // Optimistic message with a temp ID
    const clientMsgId = crypto.randomUUID();
    const optimistic: Message = {
      id: clientMsgId,          // replaced by server ID on echo
      clientMsgId,
      text: newMessage.trim(),
      username: userProfile.username,
      avatar: userProfile.avatar,
      timestamp: Date.now(),
      status: 'sending',
    };
    setMessages(prev => [...prev, optimistic]);

    socket.emit('message', {
      text: newMessage.trim(),
      avatar: userProfile.avatar,
      clientMsgId,
    });
    setNewMessage('');
  };

  const handleProfileComplete = (profile: UserProfile) => {
    setUserProfile(profile);
    setShowProfile(false);
  };

  const formatTime = (timestamp: number) =>
    new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (!userProfile || showProfile) {
    return (
      <ProfileSetup
        onComplete={handleProfileComplete}
        existingProfile={showProfile ? userProfile : null}
      />
    );
  }

  // --- Styling helpers ---
  const themeStyles = {
    backgroundColor: currentTheme.colors.primary,
    color: currentTheme.colors.textPrimary,
    minHeight: '100vh',
  };

  const headerStyles = {
    backgroundColor: currentTheme.colors.secondary,
    borderBottomColor: currentTheme.colors.border,
  };

  const inputStyles = {
    backgroundColor: currentTheme.colors.primary,
    borderColor: currentTheme.colors.border,
    color: currentTheme.colors.textPrimary,
  };

  const buttonStyles = {
    backgroundColor: currentTheme.colors.accent,
    color: currentTheme.colors.textAccent,
  };

  // --- Typing indicator text ---
  const typingText =
    typingUsers.length === 1
      ? `${typingUsers[0]} is typing...`
      : typingUsers.length === 2
      ? `${typingUsers[0]} and ${typingUsers[1]} are typing...`
      : typingUsers.length > 2
      ? 'Several people are typing...'
      : null;

  return (
    <div style={themeStyles} className="flex flex-col h-screen">
      {/* Header */}
      <div style={headerStyles} className="shadow-sm p-4 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold">💬 Real-time Chat</h1>
            {/* Online users count */}
            <span
              className="text-xs px-2 py-1 rounded-full font-medium"
              style={{
                backgroundColor: currentTheme.colors.accent + '22',
                color: currentTheme.colors.accent,
              }}
            >
              {onlineUsers.length} online
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3" style={{ color: currentTheme.colors.textSecondary }}>
              <div className="flex items-center gap-2">
                <span className="text-lg">{userProfile.avatar}</span>
                <span className="font-medium" style={{ color: currentTheme.colors.textPrimary }}>
                  {userProfile.displayName}
                </span>
              </div>
              <span
                className="px-2 py-1 rounded-full text-xs font-medium"
                style={{
                  backgroundColor: isConnected ? currentTheme.colors.success : currentTheme.colors.error,
                  color: currentTheme.colors.textAccent,
                }}
              >
                {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
              </span>
            </div>
            <button
              onClick={() => setShowProfile(true)}
              className="p-2 rounded-lg transition-colors hover:scale-105"
              style={{
                backgroundColor: currentTheme.colors.accent,
                color: currentTheme.colors.textAccent,
              }}
              title="Edit Profile"
            >
              ⚙️
            </button>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="text-center mt-10" style={{ color: currentTheme.colors.textSecondary }}>
            <div className="text-4xl mb-4">💬</div>
            <p className="text-lg">No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((message) => {
            const isOwnMessage = message.username === userProfile.username;
            return (
              <div
                key={message.id}
                className={`flex items-end gap-2 max-w-xs ${
                  isOwnMessage ? 'ml-auto flex-row-reverse' : 'mr-auto'
                }`}
              >
                <div className="flex-shrink-0 text-lg">{message.avatar || '👤'}</div>
                <div
                  className="p-3 rounded-lg shadow-sm"
                  style={{
                    backgroundColor: isOwnMessage
                      ? currentTheme.colors.messageSent
                      : currentTheme.colors.messageReceived,
                    color: isOwnMessage
                      ? currentTheme.colors.messageSentText
                      : currentTheme.colors.messageReceivedText,
                  }}
                >
                  <div className="flex items-center justify-between mb-1 gap-3">
                    <span
                      className="text-xs font-medium"
                      style={{
                        color: isOwnMessage
                          ? currentTheme.colors.messageSentText
                          : currentTheme.colors.textSecondary,
                      }}
                    >
                      {isOwnMessage ? 'You' : message.username}
                    </span>
                    <span
                      className="text-xs"
                      style={{
                        color: isOwnMessage
                          ? currentTheme.colors.messageSentText
                          : currentTheme.colors.textSecondary,
                      }}
                    >
                      {formatTime(message.timestamp)}
                    </span>
                  </div>
                  <div className="text-sm">{message.text}</div>

                  {/* Message status ticks (own messages only) */}
                  {isOwnMessage && (
                    <div className="flex justify-end mt-1">
                      <MessageStatus
                        status={message.status}
                        accentColor={currentTheme.colors.messageSentText}
                        readColor={currentTheme.colors.info}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing indicator */}
      {typingText && (
        <div
          className="px-4 py-1 text-xs italic flex items-center gap-2"
          style={{ color: currentTheme.colors.textSecondary }}
        >
          <TypingDots color={currentTheme.colors.textSecondary} />
          {typingText}
        </div>
      )}

      {/* Rate limit warning */}
      {rateLimitWarning && (
        <div
          className="px-4 py-2 text-sm text-center font-medium"
          style={{ backgroundColor: currentTheme.colors.error, color: currentTheme.colors.textAccent }}
        >
          Slow down! Max 10 messages per 5 seconds.
        </div>
      )}

      {/* Message Input */}
      <div
        style={{
          backgroundColor: currentTheme.colors.secondary,
          borderTopColor: currentTheme.colors.border,
        }}
        className="border-t p-4"
      >
        <form onSubmit={sendMessage} className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={handleInputChange}
            placeholder="Type your message..."
            style={inputStyles}
            className="flex-1 p-3 border rounded-lg focus:outline-none focus:ring-2"
            maxLength={500}
            required
          />
          <button
            type="submit"
            style={buttonStyles}
            className="px-6 py-3 rounded-lg transition-all hover:scale-105 hover:shadow-lg font-medium"
          >
            Send 🚀
          </button>
        </form>
      </div>
    </div>
  );
}

// --- Sub-components ---

function MessageStatus({
  status,
  accentColor,
  readColor,
}: {
  status?: Message['status'];
  accentColor: string;
  readColor: string;
}) {
  if (!status) return null;

  if (status === 'sending') {
    // Single dim tick
    return (
      <svg width="16" height="11" viewBox="0 0 16 11" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M1 5.5L5 9.5L11 1" stroke={accentColor} strokeOpacity={0.5} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    );
  }

  if (status === 'delivered') {
    // Double dim ticks
    return (
      <svg width="18" height="11" viewBox="0 0 18 11" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M1 5.5L5 9.5L11 1" stroke={accentColor} strokeOpacity={0.6} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M5 5.5L9 9.5L15 1" stroke={accentColor} strokeOpacity={0.6} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    );
  }

  if (status === 'read') {
    // Double blue/accent ticks
    return (
      <svg width="18" height="11" viewBox="0 0 18 11" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M1 5.5L5 9.5L11 1" stroke={readColor} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M5 5.5L9 9.5L15 1" stroke={readColor} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    );
  }

  return null;
}

function TypingDots({ color }: { color: string }) {
  return (
    <span className="flex gap-0.5 items-center">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-1.5 h-1.5 rounded-full animate-bounce"
          style={{
            backgroundColor: color,
            animationDelay: `${i * 150}ms`,
            animationDuration: '900ms',
          }}
        />
      ))}
    </span>
  );
}
