"use client";

import type { ChatMeta } from "@/lib/chat-store";

function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  return new Date(ts).toLocaleDateString();
}

export function ChatSidebar({
  chats,
  activeId,
  open,
  onClose,
  onNew,
  onSelect,
  onDelete,
}: {
  chats: ChatMeta[];
  activeId: string;
  open: boolean;
  onClose: () => void;
  onNew: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={onClose}
          aria-hidden
        />
      )}
      <aside
        className={`z-40 w-72 shrink-0 border-r border-[var(--border-soft)] bg-[color-mix(in_srgb,var(--panel)_60%,transparent)] backdrop-blur-xl flex-col
          fixed top-0 bottom-0 left-0 transform transition-transform duration-300 ease-out
          md:static md:translate-x-0 md:flex
          ${open ? "translate-x-0 flex" : "-translate-x-full hidden"}`}
      >
        <div className="p-3">
          <button
            onClick={onNew}
            className="w-full flex items-center justify-center gap-2 rounded-xl accent-gradient text-black px-3 py-2.5 text-sm font-semibold shadow-[0_4px_16px_var(--accent-soft)] hover:brightness-105 active:scale-[0.98] transition-all"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            New chat
          </button>
        </div>

        <div className="px-4 pb-1 pt-1">
          <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted-2)]">
            Recent
          </span>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin px-2 pb-3 space-y-0.5">
          {chats.length === 0 && (
            <p className="text-xs text-[var(--muted-2)] px-2.5 py-3 leading-relaxed">
              No saved chats yet. Your conversations will appear here.
            </p>
          )}
          {chats.map((c) => {
            const active = c.id === activeId;
            return (
              <div
                key={c.id}
                onClick={() => onSelect(c.id)}
                className={`group relative flex items-center gap-2.5 rounded-lg pl-3 pr-1.5 py-2 cursor-pointer transition-colors ${
                  active
                    ? "bg-[var(--panel-2)]"
                    : "hover:bg-[var(--panel-2)]"
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full accent-gradient" />
                )}
                <svg
                  className={`shrink-0 ${
                    active ? "text-[var(--accent-2)]" : "text-[var(--muted-2)]"
                  }`}
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <div className="flex-1 min-w-0">
                  <div
                    className={`truncate text-sm ${
                      active ? "text-[var(--text)]" : "text-[var(--muted)]"
                    }`}
                  >
                    {c.title}
                  </div>
                  <div className="text-[10px] text-[var(--muted-2)]">
                    {relativeTime(c.updatedAt)}
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(c.id);
                  }}
                  aria-label="Delete chat"
                  className="opacity-0 group-hover:opacity-100 text-[var(--muted-2)] hover:text-red-400 hover:bg-[var(--panel-3)] rounded-md w-6 h-6 grid place-items-center transition-all"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            );
          })}
        </div>
      </aside>
    </>
  );
}
