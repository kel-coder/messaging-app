'use client';

import { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { Message, UserProfile } from '@/types';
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
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Only initialize if we don't already have a socket
    if (socket) return;
    
    console.log('Initializing Socket.IO connection...');
    
    // Connect to the current domain (works for both localhost and remote)
    const socketInstance = io({
      transports: ['polling', 'websocket'],
      upgrade: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 20000,
    });

    // Store instance immediately so sendMessage never sees a null socket
    setSocket(socketInstance);

    // Connection event handlers
    socketInstance.on('connect', () => {
      console.log('✅ Connected to server:', socketInstance.id);
      setIsConnected(true);
    });

    socketInstance.on('disconnect', (reason) => {
      console.log('❌ Disconnected from server. Reason:', reason);
      setIsConnected(false);
    });

    socketInstance.on('connect_error', (error) => {
      console.error('🚨 Connection error:', error);
      setIsConnected(false);
    });

    // Fix #4: Handle rate limit feedback from server
    socketInstance.on('rate_limited', () => {
      setRateLimitWarning(true);
      setTimeout(() => setRateLimitWarning(false), 3000);
    });

    // Listen for messages
    socketInstance.on('message', (message: Message) => {
      console.log('📨 Message received on client:', message);
      setMessages((prev) => {
        // Prevent duplicate messages
        const exists = prev.find(m => m.id === message.id);
        if (exists) return prev;
        return [...prev, message];
      });
    });

    // Clean up on unmount
    return () => {
      console.log('🧹 Cleaning up socket connection...');
      socketInstance.off('connect');
      socketInstance.off('disconnect');
      socketInstance.off('connect_error');
      socketInstance.off('message');
      socketInstance.off('rate_limited');
      socketInstance.disconnect();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Fix #2: Register username with server once socket + profile are both ready.
  // Server stores the username so messages can't be spoofed client-side.
  useEffect(() => {
    if (!socket || !userProfile) return;
    socket.emit('register', { username: userProfile.username });
  }, [socket, userProfile]);

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket || !userProfile || !isConnected) return;

    // Fix #2 + #3: Only send text and avatar.
    // The server assigns the ID (crypto.randomUUID) and attaches the verified username.
    socket.emit('message', {
      text: newMessage.trim(),
      avatar: userProfile.avatar,
    });
    setNewMessage('');
  };

  const handleProfileComplete = (profile: UserProfile) => {
    setUserProfile(profile);
    setShowProfile(false);
    console.log('Profile setup completed:', profile);
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Show profile setup if no user profile exists
  if (!userProfile || showProfile) {
    return (
      <ProfileSetup 
        onComplete={handleProfileComplete} 
        existingProfile={showProfile ? userProfile : null}
      />
    );
  }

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

  return (
    <div style={themeStyles} className="flex flex-col h-screen">
      {/* Header */}
      <div style={headerStyles} className="shadow-sm p-4 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold">
              💬 Real-time Chat
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3" style={{ color: currentTheme.colors.textSecondary }}>
              <div className="flex items-center gap-2">
                <span className="text-lg">{userProfile.avatar}</span>
                <span className="font-medium" style={{ color: currentTheme.colors.textPrimary }}>
                  {userProfile.displayName}
                </span>
              </div>
              <span className={`px-2 py-1 rounded-full text-xs font-medium`}
                style={{
                  backgroundColor: isConnected ? currentTheme.colors.success : currentTheme.colors.error,
                  color: currentTheme.colors.textAccent
                }}>
                {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
              </span>
            </div>
            <button
              onClick={() => setShowProfile(true)}
              className="p-2 rounded-lg transition-colors hover:scale-105"
              style={{ 
                backgroundColor: currentTheme.colors.accent,
                color: currentTheme.colors.textAccent 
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
                <div className="flex-shrink-0 text-lg">
                  {message.avatar || '👤'}
                </div>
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
                          : currentTheme.colors.textSecondary 
                      }}
                    >
                      {isOwnMessage ? 'You' : message.username}
                    </span>
                    <span
                      className="text-xs"
                      style={{ 
                        color: isOwnMessage 
                          ? currentTheme.colors.messageSentText 
                          : currentTheme.colors.textSecondary 
                      }}
                    >
                      {formatTime(message.timestamp)}
                    </span>
                  </div>
                  <div className="text-sm">{message.text}</div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Rate limit warning */}
      {rateLimitWarning && (
        <div className="px-4 py-2 text-sm text-center font-medium"
          style={{ backgroundColor: currentTheme.colors.error, color: currentTheme.colors.textAccent }}>
          Slow down! Max 10 messages per 5 seconds.
        </div>
      )}

      {/* Message Input */}
      <div
        style={{
          backgroundColor: currentTheme.colors.secondary,
          borderTopColor: currentTheme.colors.border
        }}
        className="border-t p-4"
      >
        <form onSubmit={sendMessage} className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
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
