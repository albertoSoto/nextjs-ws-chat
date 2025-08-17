'use client';

import { useState, useEffect, useRef } from 'react';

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
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const messageCountRef = useRef<number>(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initialize connection
    const initConnection = async () => {
      try {
        const response = await fetch('/api/socket');
        const data = await response.json();
        
        if (data.status === 'connected') {
          setClientId(data.clientId);
          setIsConnected(true);
          setConnectedClients(data.connectedClients);
          const initialMessages = data.recentMessages || [];
          setMessages(initialMessages);
          messageCountRef.current = initialMessages.length;
          
          // Start polling for new messages
          startPolling(data.clientId);
        }
      } catch (error) {
        console.error('Failed to connect:', error);
        setIsConnected(false);
      }
    };

    initConnection();

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);


  const startPolling = (id: string) => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    
    intervalRef.current = setInterval(async () => {
      try {
        const response = await fetch('/api/socket', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            clientId: id, 
            lastMessageCount: messageCountRef.current 
          })
        });
        
        const data = await response.json();
        
        if (data.messages && data.messages.length > 0) {
          setMessages(prev => {
            const updated = [...prev, ...data.messages];
            messageCountRef.current = updated.length;
            return updated;
          });
        }
        
        setConnectedClients(data.connectedClients || 0);
      } catch (error) {
        console.error('Polling error:', error);
        setIsConnected(false);
      }
    }, 1000); // Poll every second
  };

  const sendMessage = async () => {
    if (!clientId || !inputMessage.trim()) return;

    try {
      const response = await fetch('/api/socket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: inputMessage, 
          clientId 
        })
      });

      const data = await response.json();
      
      if (data.success) {
        setInputMessage('');
        // The message will appear via polling
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  };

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
                  }`}>
                    {new Date(msg.timestamp).toLocaleTimeString()}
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