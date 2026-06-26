import type { Message } from "ai";

export interface StoredChat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export interface ChatMeta {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
}

const STORAGE_KEY = "ableton-assistant.chats.v1";

function readAll(): StoredChat[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredChat[]) : [];
  } catch {
    return [];
  }
}

function writeAll(chats: StoredChat[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
  } catch {
    // storage full or unavailable - ignore
  }
}

export function listChats(): ChatMeta[] {
  return readAll()
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map(({ id, title, createdAt, updatedAt }) => ({
      id,
      title,
      createdAt,
      updatedAt,
    }));
}

export function getChat(id: string): StoredChat | null {
  return readAll().find((c) => c.id === id) ?? null;
}

export function upsertChat(chat: StoredChat): void {
  const all = readAll();
  const index = all.findIndex((c) => c.id === chat.id);
  if (index >= 0) all[index] = chat;
  else all.push(chat);
  writeAll(all);
}

export function deleteChat(id: string): void {
  writeAll(readAll().filter((c) => c.id !== id));
}

export function newChatId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `chat-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function deriveTitle(messages: Message[]): string {
  const firstUser = messages.find((m) => m.role === "user");
  const text =
    typeof firstUser?.content === "string" ? firstUser.content : "";
  const clean = text.trim().replace(/\s+/g, " ");
  if (!clean) return "New chat";
  return clean.length > 48 ? `${clean.slice(0, 48)}…` : clean;
}
