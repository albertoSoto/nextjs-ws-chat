# Next.js WebSocket Chat Application

A real-time chat application built with Next.js using Socket.IO for true WebSocket communication.

## Technical Overview

This application demonstrates a chat interface with the following features:
- Real-time message updates using WebSockets via Socket.IO
- Persistent bidirectional connections between clients and server
- Immediate message delivery without polling
- Client connection management with automatic cleanup
- In-memory message storage (last 50 messages)
- User identification with Socket.IO client IDs
- Message history retrieval for new connections

## Architecture

- **Frontend**: React components with client-side Socket.IO integration
- **Backend**: Next.js API routes with Socket.IO server
- **Communication**: Bidirectional WebSocket protocol with polling fallback
- **Data Storage**: In-memory arrays for messages and connected clients

### Next.js WebSocket Integration Approach

This project demonstrates a specific approach to implementing WebSocket connections in Next.js applications using Socket.IO:

#### 1. API Route Strategy
- **Single API Route**: Uses `/pages/api/socket.ts` as the Socket.IO endpoint
- **Server Initialization**: Socket.IO server is initialized once per Next.js server instance
- **Request Handling**: The API route lets Socket.IO handle Engine.IO protocol requests instead of returning JSON responses
- **Path Configuration**: Both client and server configured with matching path `/api/socket`

#### 2. Socket.IO Server Lifecycle
- **Singleton Pattern**: Checks if `res.socket.server.io` exists before creating new server instance
- **HTTP Server Attachment**: Socket.IO attaches to the existing Next.js HTTP server
- **Event Handler Setup**: Connection handlers are registered during server initialization

#### 3. Client-Side Integration
- **Hydration Safety**: Socket.IO client initialization delayed until after React hydration completes
- **Mount Detection**: Uses `isMounted` state to prevent SSR/client mismatches
- **Loading States**: Shows loading UI during SSR phase to prevent layout shifts

#### 4. Transport Configuration
- **Flexible Transports**: Configured to support both polling and WebSocket transports
- **Automatic Upgrade**: Socket.IO starts with polling and upgrades to WebSocket when available
- **Fallback Resilience**: Gracefully falls back to polling if WebSocket connections fail

This approach solves common Next.js WebSocket challenges including hydration mismatches, server instance management, and transport reliability.

## Getting Started

1. Install dependencies:

```bash
pnpm install
```

2. Run the development server:

```bash
pnpm dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser to use the application.

## WebSocket Implementation

This application uses Socket.IO for real-time communication with automatic transport fallback:

- **Transport Support**: Socket.IO uses polling initially and upgrades to WebSocket when available
- **Automatic Fallback**: Falls back to HTTP long-polling if WebSocket connections fail
- **Persistent Connection**: Maintains bidirectional connections between clients and server
- **Lower Latency**: Messages are delivered immediately when they're available
- **Connection Stability**: Includes reconnection logic with configurable attempts and timeouts
- **Hydration Safe**: Client-side mounting prevents SSR/hydration mismatches

## API Endpoints

- `/api/socket`: Socket.IO endpoint for WebSocket connections

## Socket.IO Events

- `connect`: Fired when a client connects to the server
- `disconnect`: Fired when a client disconnects  
- `connect_error`: Fired when connection fails
- `error`: Fired when server errors occur
- `send-message`: Client emits this event to send a new message
- `new-message`: Server emits this event to broadcast a new message
- `recent-messages`: Server emits this event to send message history to new clients (last 10 messages)
- `client-count`: Server emits this event to update the number of connected clients

## Technical Implementation Details

### Client-Side Features
- **Client-only mounting**: Prevents hydration mismatches by initializing Socket.IO only after React hydration
- **Error handling**: Comprehensive error logging for connection and server errors
- **Auto-scroll**: Messages automatically scroll to bottom on new message arrival
- **Visual feedback**: Connection status indicator and real-time client count display

### Server-Side Features  
- **Robust error handling**: Try-catch blocks around all Socket.IO event handlers
- **Connection logging**: Detailed server logs for debugging connection issues
- **Message persistence**: In-memory storage of last 50 messages with automatic cleanup
- **CORS configuration**: Configured for cross-origin requests during development

### Configuration
- **Reconnection**: 5 attempts with 20-second timeout
- **Ping intervals**: 25-second ping interval with 60-second timeout
- **Upgrade timeout**: 30 seconds for transport upgrades
- **Body parser**: Disabled for Socket.IO API route to prevent conflicts

## Troubleshooting

### Common Issues
- **Hydration errors**: Resolved by client-side mounting and `suppressHydrationWarning`
- **Connection failures**: Server logs provide detailed debugging information
- **Browser extensions**: May add attributes causing hydration warnings (safely suppressed)

## Limitations

- Data persistence is in-memory only and will be lost on server restart
- No user authentication or message history persistence
- No rate limiting on message sending
