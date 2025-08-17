import { Server as NetServer } from 'http';
import { NextApiResponse } from 'next';
import { Server as SocketIOServer } from 'socket.io';

export type SocketIONextApiResponse = NextApiResponse & {
  socket: {
    server: NetServer & {
      io?: SocketIOServer;
    };
  };
}

// In-memory data stores
export let messages: Array<{id: string, message: string, timestamp: string}> = [];
export let connectedClients = new Set<string>();

export const initSocketIO = (res: SocketIONextApiResponse): SocketIOServer => {
  if (res.socket.server.io) {
    // Socket.IO server already running
    console.log('Socket.IO server already exists');
    return res.socket.server.io;
  }
  
  // Set up Socket.IO server - allow both transports for debugging
  console.log('Creating new Socket.IO server...');
  const io = new SocketIOServer(res.socket.server, {
    path: '/api/socket',
    transports: ['polling', 'websocket'], // Allow both transports
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    },
    allowEIO3: true, // Allow compatibility with older clients
    upgradeTimeout: 30000, // 30 seconds for upgrade
    pingTimeout: 60000, // 60 seconds ping timeout
    pingInterval: 25000 // 25 seconds ping interval
  });
  console.log('Socket.IO server created');
  res.socket.server.io = io;
  
  // Verify the server is attached
  console.log('Socket.IO engine attached:', !!io.engine);
  console.log('HTTP server listeners:', res.socket.server.listenerCount('request'));
  console.log('Socket.IO listening on path:', io.path());
  
  // Socket event handlers
  io.on('connection', (socket) => {
    try {
      console.log('Client connected:', socket.id);
      
      // Add client to connected clients
      connectedClients.add(socket.id);
      console.log('Added client to set. Total clients:', connectedClients.size);
      
      // Send recent messages to new client
      console.log('Sending recent messages:', messages.length);
      socket.emit('recent-messages', messages.slice(-10));
      
      // Broadcast updated client count
      console.log('Broadcasting client count:', connectedClients.size);
      io.emit('client-count', connectedClients.size);
    } catch (error) {
      console.error('Error in connection handler:', error);
    }
    
    // Handle new messages
    socket.on('send-message', (messageText: string) => {
      try {
        console.log('Received message from', socket.id, ':', messageText);
        const newMessage = {
          id: socket.id,
          message: messageText,
          timestamp: new Date().toISOString()
        };
        
        // Add message to store
        messages.push(newMessage);
        console.log('Message added. Total messages:', messages.length);
        
        // Keep only last 50 messages
        if (messages.length > 50) {
          messages = messages.slice(-50);
        }
        
        // Broadcast to all clients
        console.log('Broadcasting new message to all clients');
        io.emit('new-message', newMessage);
      } catch (error) {
        console.error('Error in send-message handler:', error);
      }
    });
    
    // Handle disconnection
    socket.on('disconnect', () => {
      try {
        console.log('Client disconnected:', socket.id);
        connectedClients.delete(socket.id);
        console.log('Client removed. Total clients:', connectedClients.size);
        io.emit('client-count', connectedClients.size);
      } catch (error) {
        console.error('Error in disconnect handler:', error);
      }
    });
  });
  
  return io;
};
