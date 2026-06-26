"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";

export const NEW_CHAT_EVENT = "ableton:new-chat";

export function Header() {
  const router = useRouter();
  const pathname = usePathname();

  const goHome = (e: React.MouseEvent) => {
    e.preventDefault();
    if (pathname !== "/") {
      router.push("/");
    }
    // Reset the active conversation to a fresh chat (handled by ChatApp).
    window.dispatchEvent(new Event(NEW_CHAT_EVENT));
  };

  const onChat = pathname === "/";
  const onLibrary = pathname?.startsWith("/library");

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border-soft)] glass shrink-0">
      <div className="mx-auto max-w-5xl px-4 h-14 flex items-center justify-between">
        <a
          href="/"
          onClick={goHome}
          className="group flex items-center gap-2.5 font-semibold tracking-tight"
        >
          <Logo
            size={28}
            className="shadow-[0_4px_16px_var(--accent-soft)] transition-transform duration-200 group-hover:scale-105"
          />
          <span>Ableton 12 Assistant</span>
        </a>
        <nav className="flex items-center gap-1 text-sm">
          <a
            href="/"
            onClick={goHome}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              onChat
                ? "text-[var(--text)] bg-[var(--panel-2)]"
                : "text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--panel-2)]"
            }`}
          >
            Chat
          </a>
          <Link
            href="/library"
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              onLibrary
                ? "text-[var(--text)] bg-[var(--panel-2)]"
                : "text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--panel-2)]"
            }`}
          >
            Device Library
          </Link>
        </nav>
      </div>
    </header>
  );
}
