"use client";

import type { Message } from "ai";
import { useCallback, useEffect, useState } from "react";
import { NEW_CHAT_EVENT } from "@/components/Header";
import { ChatPanel } from "@/components/ChatPanel";
import { ChatSidebar } from "@/components/ChatSidebar";
import {
  type ChatMeta,
  type StoredChat,
  deleteChat,
  deriveTitle,
  getChat,
  listChats,
  newChatId,
  upsertChat,
} from "@/lib/chat-store";

export default function ChatApp() {
  const [chats, setChats] = useState<ChatMeta[]>([]);
  const [activeId, setActiveId] = useState<string>(() => newChatId());
  const [initialMessages, setInitialMessages] = useState<Message[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const refresh = useCallback(() => setChats(listChats()), []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const startNewChat = useCallback(() => {
    setInitialMessages([]);
    setActiveId(newChatId());
    setSidebarOpen(false);
  }, []);

  // Header logo / "Chat" link triggers a fresh conversation.
  useEffect(() => {
    const handler = () => startNewChat();
    window.addEventListener(NEW_CHAT_EVENT, handler);
    return () => window.removeEventListener(NEW_CHAT_EVENT, handler);
  }, [startNewChat]);

  const selectChat = useCallback((id: string) => {
    const chat = getChat(id);
    setInitialMessages(chat?.messages ?? []);
    setActiveId(id);
    setSidebarOpen(false);
  }, []);

  const handlePersist = useCallback(
    (messages: Message[]) => {
      if (messages.length === 0) return;
      const existing = getChat(activeId);
      const now = Date.now();
      const chat: StoredChat = {
        id: activeId,
        title: deriveTitle(messages),
        messages,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      upsertChat(chat);
      refresh();
    },
    [activeId, refresh]
  );

  const handleDelete = useCallback(
    (id: string) => {
      deleteChat(id);
      refresh();
      if (id === activeId) startNewChat();
    },
    [activeId, refresh, startNewChat]
  );

  return (
    <div className="flex h-[calc(100dvh-3.5rem)]">
      <ChatSidebar
        chats={chats}
        activeId={activeId}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNew={startNewChat}
        onSelect={selectChat}
        onDelete={handleDelete}
      />
      <ChatPanel
        key={activeId}
        chatId={activeId}
        initialMessages={initialMessages}
        onPersist={handlePersist}
        onOpenSidebar={() => setSidebarOpen(true)}
      />
    </div>
  );
}
