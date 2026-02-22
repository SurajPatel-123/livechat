"use client";

import { useState } from "react";
import { Sidebar } from "@/components/chat/Sidebar";
import { ChatArea } from "@/components/chat/ChatArea";
import { usePresence } from "@/hooks/usePresence";
import { Id } from "../../convex/_generated/dataModel";

export default function ChatPage() {
  const [selectedConversationId, setSelectedConversationId] = useState<Id<"conversations"> | null>(null);
  const [showSidebar, setShowSidebar] = useState(true);

  // Register online/offline presence
  usePresence();

  const handleSelectConversation = (id: Id<"conversations">) => {
    setSelectedConversationId(id);
    // On mobile, switch to chat view
    setShowSidebar(false);
  };

  const handleBack = () => {
    setShowSidebar(true);
    setSelectedConversationId(null);
  };

  return (
    <div className="h-screen flex bg-bg-primary overflow-hidden">
      {/* Sidebar — hidden on mobile when chat is open */}
      <div
        className={`
          w-full md:w-80 lg:w-96 flex-shrink-0 border-r border-bg-border
          ${showSidebar ? "flex" : "hidden"} md:flex flex-col
        `}
      >
        <Sidebar
          selectedConversationId={selectedConversationId}
          onSelectConversation={handleSelectConversation}
        />
      </div>

      {/* Chat area — hidden on mobile when sidebar is showing */}
      <div
        className={`
          flex-1 flex flex-col
          ${!showSidebar ? "flex" : "hidden"} md:flex
        `}
      >
        {selectedConversationId ? (
          <ChatArea
            conversationId={selectedConversationId}
            onBack={handleBack}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="text-5xl mb-4">💬</div>
            <h2 className="text-xl font-semibold text-text-primary mb-2">
              No conversation selected
            </h2>
            <p className="text-text-secondary text-sm max-w-xs">
              Choose a conversation from the sidebar or start a new one by searching for a user.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
