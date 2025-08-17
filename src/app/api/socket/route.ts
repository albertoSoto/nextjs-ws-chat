import { NextRequest, NextResponse } from 'next/server';

// Simple in-memory message store for demo purposes
let messages: Array<{id: string, message: string, timestamp: string}> = [];
let clients: Array<{id: string, lastSeen: number}> = [];

export async function GET(req: NextRequest) {
  // Simulate a client connection
  const clientId = Math.random().toString(36).substring(7);
  clients.push({ id: clientId, lastSeen: Date.now() });
  
  // Clean up old clients (older than 30 seconds)
  clients = clients.filter(client => Date.now() - client.lastSeen < 30000);
  
  return NextResponse.json({ 
    status: 'connected',
    clientId,
    connectedClients: clients.length,
    recentMessages: messages.slice(-10)
  });
}

export async function POST(req: NextRequest) {
  try {
    const { message, clientId } = await req.json();
    
    if (!message || !clientId) {
      return NextResponse.json({ error: 'Message and clientId required' }, { status: 400 });
    }

    // Add message to store
    const newMessage = {
      id: clientId,
      message,
      timestamp: new Date().toISOString()
    };
    
    messages.push(newMessage);
    
    // Keep only last 50 messages
    if (messages.length > 50) {
      messages = messages.slice(-50);
    }

    // Update client last seen
    const client = clients.find(c => c.id === clientId);
    if (client) {
      client.lastSeen = Date.now();
    }

    return NextResponse.json({ 
      success: true, 
      message: newMessage,
      totalMessages: messages.length 
    });
  } catch (error) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}

// Get recent messages
export async function PUT(req: NextRequest) {
  try {
    const { clientId, lastMessageCount = 0 } = await req.json();
    
    // Update client last seen
    const client = clients.find(c => c.id === clientId);
    if (client) {
      client.lastSeen = Date.now();
    }

    // Return only NEW messages since the client's last known count
    const newMessages = lastMessageCount < messages.length 
      ? messages.slice(lastMessageCount)
      : [];
    
    return NextResponse.json({
      messages: newMessages,
      totalMessages: messages.length,
      connectedClients: clients.length
    });
  } catch (error) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}