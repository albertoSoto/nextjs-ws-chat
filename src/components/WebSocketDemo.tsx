'use client';

import { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

interface Message {
  id: string;
  message: string;
  timestamp: string;
}

export default function WebSocketDemo() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [clientId, setClientId] = useState<string>('');
  const [connectedClients, setConnectedClients] = useState(0);
  const [isMounted, setIsMounted] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Handle client-side mounting
  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    // Only initialize socket connection on client side after hydration
    if (!isMounted) return;

    // Initialize Socket.IO connection with WebSocket transport only
    console.log('Initializing Socket.IO connection...');
    const socket = io({
      path: '/api/socket',
      transports: ['polling', 'websocket'], // Allow both transports
      forceNew: true, // Force a new connection
      reconnectionAttempts: 5, // Try to reconnect 5 times
      timeout: 20000, // Connection timeout in ms
      autoConnect: true
    });
    console.log('Socket.IO client created:', socket);
    socketRef.current = socket;

    // Connection established
    socket.on('connect', () => {
      console.log('Connected to WebSocket server');
      setIsConnected(true);
      setClientId(socket.id ?? '');
    });

    // Connection closed
    socket.on('disconnect', (reason) => {
      console.log('Disconnected from WebSocket server:', reason);
      setIsConnected(false);
    });

    // Connection error
    socket.on('connect_error', (error) => {
      console.error('Connection error:', error);
      setIsConnected(false);
    });

    // Server error
    socket.on('error', (error) => {
      console.error('Socket error:', error);
    });

    // Reconnect attempt
    socket.on('reconnect_attempt', (attemptNumber) => {
      console.log('Reconnection attempt:', attemptNumber);
    });

    // Reconnect error
    socket.on('reconnect_error', (error) => {
      console.error('Reconnection error:', error);
    });

    // Receive initial messages
    socket.on('recent-messages', (initialMessages: Message[]) => {
      console.log('Received recent messages:', initialMessages);
      setMessages(initialMessages);
    });

    // Receive new messages
    socket.on('new-message', (newMessage: Message) => {
      console.log('Received new message:', newMessage);
      setMessages(prev => [...prev, newMessage]);
    });

    // Update connected client count
    socket.on('client-count', (count: number) => {
      console.log('Client count updated:', count);
      setConnectedClients(count);
    });

    // Clean up on unmount
    return () => {
      socket.disconnect();
    };
  }, [isMounted]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    if (!socketRef.current || !inputMessage.trim()) return;

    console.log('Sending message:', inputMessage);
    // Emit message to server
    socketRef.current.emit('send-message', inputMessage);
    setInputMessage('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  };

  // Prevent hydration mismatch by not rendering until mounted
  if (!isMounted) {
    return (
      <div className="max-w-2xl mx-auto bg-white dark:bg-gray-800 rounded-xl shadow-xl overflow-hidden">
        <div className="bg-blue-600 dark:bg-blue-700 px-6 py-4">
          <h2 className="text-xl font-semibold text-white">Chat Room</h2>
        </div>
        <div className="h-96 flex items-center justify-center">
          <div className="text-gray-500 dark:text-gray-400">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto bg-white dark:bg-gray-800 rounded-xl shadow-xl overflow-hidden">
      {/* Header */}
      <div className="bg-blue-600 dark:bg-blue-700 px-6 py-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">Chat Room</h2>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`}></div>
              <span className="text-sm text-blue-100">
                {isConnected ? 'Connected' : 'Disconnected'}
              </span>
            </div>
            <span className="text-xs text-blue-200">
              {connectedClients} online
            </span>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="h-96 overflow-y-auto p-6 bg-gray-50 dark:bg-gray-900">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-500 dark:text-gray-400 text-center">
              No messages yet...<br />
              <span className="text-sm">Start the conversation!</span>
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg, index) => (
              <div key={index} className={`flex ${msg.id === clientId ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  msg.id === clientId 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow'
                }`}>
                  {msg.id !== clientId && (
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                      User {msg.id.slice(-4)}
                    </div>
                  )}
                  <div className="text-sm">{msg.message}</div>
                  <div className={`text-xs mt-1 ${
                    msg.id === clientId ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'
                  }`} suppressHydrationWarning>
                    {isMounted ? new Date(msg.timestamp).toLocaleTimeString() : ''}
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 dark:border-gray-700 p-4 bg-white dark:bg-gray-800">
        <div className="flex gap-3">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
          />
          <button
            onClick={sendMessage}
            disabled={!isConnected || !inputMessage.trim()}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}