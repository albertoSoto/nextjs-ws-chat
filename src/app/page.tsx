import WebSocketDemo from "@/components/WebSocketDemo";

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Real-time Chat
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Open multiple browser tabs to test real-time messaging
          </p>
        </div>
        <WebSocketDemo />
      </div>
    </div>
  );
}
