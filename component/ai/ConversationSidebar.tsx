"use client";

import { Loader2, MessageSquare, Plus, Trash2, X } from "lucide-react";

import { formatAdminDate } from "@/lib/api/admin";
import type { AIConversationSummary } from "@/lib/api/ai";

interface ConversationSidebarProps {
  conversations: AIConversationSummary[];
  activeConversationId: number | null;
  isLoadingList: boolean;
  isMobileOpen: boolean;
  hasMorePages: boolean;
  isLoadingMore: boolean;
  onCloseMobile: () => void;
  onNewChat: () => void;
  onSelectConversation: (conversationId: number) => void;
  onRequestDelete: (conversation: AIConversationSummary) => void;
  onLoadMore: () => void;
}

export default function ConversationSidebar({
  conversations,
  activeConversationId,
  isLoadingList,
  isMobileOpen,
  hasMorePages,
  isLoadingMore,
  onCloseMobile,
  onNewChat,
  onSelectConversation,
  onRequestDelete,
  onLoadMore,
}: ConversationSidebarProps) {
  const listContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-[#E5E5E5] px-4 py-3.5">
        <h2 className="text-[17px] font-semibold text-[#111111]">History</h2>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-black px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#262626]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            New chat
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close conversation history"
            className="rounded-lg p-1.5 text-[#111111] transition-colors hover:bg-[#F5F5F5] lg:hidden"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {isLoadingList ? (
          <div className="flex items-center justify-center py-10 text-[13px] text-[#737373]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#111111]" />
            Loading chats...
          </div>
        ) : conversations.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E5E5E5] bg-[#F5F5F5]/60 p-5 text-center">
            <MessageSquare
              className="mx-auto mb-2 h-5 w-5 text-[#737373]"
              strokeWidth={1.75}
            />
            <p className="text-[13px] font-medium text-[#111111]">
              No conversations yet
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-[#737373]">
              Start a conversation or choose a prompt to begin.
            </p>
          </div>
        ) : (
          <ul className="space-y-1">
            {conversations.map((conv) => {
              const isSelected = conv.id === activeConversationId;
              return (
                <li
                  key={conv.id}
                  className={`group flex items-start gap-2 rounded-xl border p-2.5 transition-colors ${
                    isSelected
                      ? "border-[#E5E5E5] bg-[#F5F5F5]"
                      : "border-transparent hover:bg-[#F5F5F5]/70"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectConversation(conv.id);
                      onCloseMobile();
                    }}
                    className="min-w-0 flex-1 text-left focus:outline-none"
                  >
                    <p className="truncate text-[14px] font-medium text-[#111111]">
                      {conv.title}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-[#737373]">
                      {conv.messageCount}{" "}
                      {conv.messageCount === 1 ? "turn" : "turns"} ·{" "}
                      {formatAdminDate(conv.updatedAt || conv.createdAt)}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRequestDelete(conv)}
                    aria-label={`Delete conversation ${conv.title}`}
                    title="Delete conversation"
                    className="shrink-0 rounded-lg p-1.5 text-[#737373] transition-colors hover:bg-white hover:text-[#111111] focus:outline-none focus-visible:ring-2 focus-visible:ring-black"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {hasMorePages && (
          <div className="mt-3 px-1">
            <button
              type="button"
              disabled={isLoadingMore}
              onClick={onLoadMore}
              className="w-full rounded-full border border-[#E5E5E5] bg-white py-2 text-[12px] font-medium text-[#111111] transition-colors hover:bg-[#F5F5F5] disabled:opacity-50"
            >
              {isLoadingMore ? "Loading..." : "Load older chats"}
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        aria-label="Conversation history"
        className="hidden w-72 shrink-0 overflow-hidden rounded-[18px] border border-[#E5E5E5] bg-white lg:block xl:w-80"
      >
        {listContent}
      </aside>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Conversation history drawer"
        >
          <div
            className="fixed inset-0 bg-black/40 transition-opacity duration-200 motion-reduce:transition-none"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-80 max-w-[85vw] border-r border-[#E5E5E5] bg-white shadow-xl transition-transform duration-200 motion-reduce:transition-none">
            {listContent}
          </div>
        </div>
      )}
    </>
  );
}
