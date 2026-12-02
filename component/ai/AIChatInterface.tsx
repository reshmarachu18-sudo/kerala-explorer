"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import {
  AlertCircle,
  History,
  Loader2,
  Maximize2,
  Menu,
  Minus,
  MoreHorizontal,
  Plus,
  RefreshCw,
  SquarePen,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

import type { ElephantState } from "@/component/ai/AnimatedElephant";
import ChatInput from "@/component/ai/ChatInput";
import ChatMessage from "@/component/ai/ChatMessage";
import ConversationSidebar from "@/component/ai/ConversationSidebar";
import SuggestedPrompts from "@/component/ai/SuggestedPrompts";
import { formatAdminDate } from "@/lib/api/admin";
import {
  DestinationApiError,
  deleteAiConversation,
  fetchWithClerkTokenRefresh,
  getAiConversationDetail,
  getAiConversations,
  isAbortError,
  sendAiChatMessage,
  type AIChatMessage,
  type AIConversationSummary,
} from "@/lib/api/ai";
import { type VoiceLanguage } from "@/lib/voice/speechUtils";
import { useKeraVoice } from "@/lib/voice/useKeraVoice";

const PENDING_PROMPT_STORAGE_KEY = "kerala_ai_pending_prompt";

interface AIChatInterfaceProps {
  mode?: "page" | "floating";
  initialConversationId?: number | null;
  isVisible?: boolean;
  onMinimise?: () => void;
  onClose?: () => void;
  onMascotStateChange?: (state: ElephantState) => void;
}

export default function AIChatInterface({
  mode = "page",
  initialConversationId = null,
  isVisible = true,
  onMinimise,
  onClose,
  onMascotStateChange,
}: AIChatInterfaceProps) {
  const router = useRouter();
  const { isLoaded, isSignedIn, getToken } = useAuth();

  const isFloating = mode === "floating";

  const [conversations, setConversations] = useState<AIConversationSummary[]>(
    []
  );
  const [listPage, setListPage] = useState(1);
  const [listTotalPages, setListTotalPages] = useState(1);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [activeConversationId, setActiveConversationId] = useState<
    number | null
  >(initialConversationId);
  const [activeConversationTitle, setActiveConversationTitle] = useState<
    string | null
  >(null);
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);

  const [inputValue, setInputValue] = useState("");
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [authPromptMessage, setAuthPromptMessage] = useState<string | null>(
    null
  );

  const [errorState, setErrorState] = useState<{
    message: string;
    retryPrompt: string | null;
  } | null>(null);

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isFloatingHistoryOpen, setIsFloatingHistoryOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] =
    useState<AIConversationSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const sendingRef = useRef(false);
  const messagesScrollRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef(true);
  const activeDetailAbortRef = useRef<AbortController | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  const [voiceLanguage, setVoiceLanguage] = useState<VoiceLanguage>("en-IN");
  const voice = useKeraVoice({
    language: voiceLanguage,
    onTranscriptChange: setInputValue,
  });
  const { stopAllVoice } = voice;

  const mascotState: ElephantState = isSending
    ? "thinking"
    : voice.isListening
      ? "listening"
      : voice.isSpeaking
        ? "speaking"
        : errorState || voice.sttError || voice.ttsError
          ? "error"
          : "idle";

  useEffect(() => {
    onMascotStateChange?.(mascotState);
  }, [mascotState, onMascotStateChange]);

  // Cancel active microphone capture and speech playback when widget closes, minimises, or user signs out.
  useEffect(() => {
    if (!isVisible || (isLoaded && !isSignedIn)) {
      const timerId = window.setTimeout(() => {
        stopAllVoice();
        setIsMenuOpen(false);
      }, 0);
      return () => window.clearTimeout(timerId);
    }
  }, [isVisible, isLoaded, isSignedIn, stopAllVoice]);

  // Close overflow menu cleanly on outside click or Escape.
  useEffect(() => {
    if (!isMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setIsMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isMenuOpen]);

  const signInHref = isFloating
    ? "/sign-in?redirect_url=%2F%3Fchat%3Dopen"
    : "/sign-in?redirect_url=%2Fai-assistant";

  const handleViewportScroll = () => {
    const el = messagesScrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distanceFromBottom < 120;
  };

  const scrollToBottom = useCallback((force = false) => {
    if (!force && !isNearBottomRef.current) return;
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, []);

  useEffect(() => {
    if (pendingPrompt) {
      isNearBottomRef.current = true;
      scrollToBottom(true);
      return;
    }
    if (messages.length > 0) {
      scrollToBottom(false);
    }
  }, [messages.length, pendingPrompt, scrollToBottom]);

  // Restore preserved question and load saved conversations ONLY when signed in.
  useEffect(() => {
    if (!isLoaded || !isSignedIn) {
      return;
    }

    const controller = new AbortController();
    let mounted = true;

    const loadInitial = async () => {
      await Promise.resolve();
      if (!mounted) return;

      try {
        const savedPrompt = window.sessionStorage.getItem(
          PENDING_PROMPT_STORAGE_KEY
        );
        if (savedPrompt && savedPrompt.trim()) {
          setInputValue((current) => (current.trim() ? current : savedPrompt));
          window.sessionStorage.removeItem(PENDING_PROMPT_STORAGE_KEY);
        }
      } catch {
        // Ignore storage access errors in restricted browsers.
      }

      setIsLoadingList(true);
      try {
        const res = await fetchWithClerkTokenRefresh(
          getToken,
          (token) =>
            getAiConversations({
              page: 1,
              pageSize: 20,
              token,
              signal: controller.signal,
            }),
          controller.signal
        );
        if (!mounted) return;
        setConversations(res.items);
        setListPage(res.page);
        setListTotalPages(res.totalPages);
      } catch (err) {
        if (isAbortError(err) || !mounted) return;
        setErrorState({
          message:
            err instanceof Error
              ? err.message
              : "Unable to load your conversation history.",
          retryPrompt: null,
        });
      } finally {
        if (mounted) {
          setIsLoadingList(false);
        }
      }
    };

    void loadInitial();
    return () => {
      mounted = false;
      controller.abort();
      activeDetailAbortRef.current?.abort();
    };
  }, [isLoaded, isSignedIn, getToken]);

  const loadConversationById = useCallback(
    async (conversationId: number) => {
      if (sendingRef.current || !isSignedIn) return;
      activeDetailAbortRef.current?.abort();
      const controller = new AbortController();
      activeDetailAbortRef.current = controller;

      stopAllVoice();
      setErrorState(null);
      setIsFloatingHistoryOpen(false);
      setActiveConversationId(conversationId);
      setIsLoadingMessages(true);
      isNearBottomRef.current = true;

      try {
        const detail = await fetchWithClerkTokenRefresh(
          getToken,
          (token) =>
            getAiConversationDetail(conversationId, {
              limit: 50,
              token,
              signal: controller.signal,
            }),
          controller.signal
        );
        setActiveConversationTitle(detail.conversation.title);
        setMessages(detail.messages);
      } catch (err) {
        if (isAbortError(err)) return;
        setErrorState({
          message:
            err instanceof Error
              ? err.message
              : "Unable to load conversation messages.",
          retryPrompt: null,
        });
      } finally {
        setIsLoadingMessages(false);
      }
    },
    [getToken, isSignedIn, stopAllVoice]
  );

  // If page mode opened with ?conversationId=... (e.g. expanded from floating widget), load it automatically.
  const initialLoadedRef = useRef<number | null>(null);
  useEffect(() => {
    if (
      !isLoaded ||
      !isSignedIn ||
      !initialConversationId ||
      initialLoadedRef.current === initialConversationId
    ) {
      return;
    }
    initialLoadedRef.current = initialConversationId;
    void loadConversationById(initialConversationId);
  }, [isLoaded, isSignedIn, initialConversationId, loadConversationById]);

  const handleLoadMoreConversations = async () => {
    if (!isSignedIn || isLoadingMore || listPage >= listTotalPages) return;
    setIsLoadingMore(true);
    try {
      const nextPage = listPage + 1;
      const res = await fetchWithClerkTokenRefresh(getToken, (token) =>
        getAiConversations({ page: nextPage, pageSize: 20, token })
      );
      setConversations((prev) => {
        const existingIds = new Set(prev.map((c) => c.id));
        const additions = res.items.filter((c) => !existingIds.has(c.id));
        return [...prev, ...additions];
      });
      setListPage(res.page);
      setListTotalPages(res.totalPages);
    } catch (err) {
      if (!isAbortError(err)) {
        setErrorState({
          message:
            err instanceof Error
              ? err.message
              : "Unable to load older conversations.",
          retryPrompt: null,
        });
      }
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleNewChat = () => {
    if (sendingRef.current) return;
    activeDetailAbortRef.current?.abort();
    stopAllVoice();
    setActiveConversationId(null);
    setActiveConversationTitle(null);
    setMessages([]);
    setPendingPrompt(null);
    setErrorState(null);
    setIsFloatingHistoryOpen(false);
    setIsMenuOpen(false);
  };

  const storeDraftPrompt = (rawPrompt: string) => {
    const trimmed = rawPrompt.trim().slice(0, 2000);
    if (!trimmed) return;
    setInputValue(trimmed);
    try {
      window.sessionStorage.setItem(PENDING_PROMPT_STORAGE_KEY, trimmed);
    } catch {
      // Ignore storage errors cleanly.
    }
  };

  const preservePromptAndPromptSignIn = (rawPrompt: string) => {
    storeDraftPrompt(rawPrompt);
    setAuthPromptMessage(
      "Sign in to start your conversation. Your question will be preserved."
    );
  };

  const sendMessage = async (rawPrompt: string) => {
    const trimmed = rawPrompt.trim();
    if (!trimmed || sendingRef.current) return;

    if (voice.isListening) {
      voice.stopListening();
    }
    voice.stopSpeaking();

    if (!isLoaded || !isSignedIn) {
      preservePromptAndPromptSignIn(trimmed);
      return;
    }

    sendingRef.current = true;
    isNearBottomRef.current = true;
    setIsSending(true);
    setErrorState(null);
    setAuthPromptMessage(null);
    setIsFloatingHistoryOpen(false);
    setPendingPrompt(trimmed);
    setInputValue("");

    try {
      const token = await getToken();
      const response = await sendAiChatMessage(
        {
          message: trimmed,
          conversationId: activeConversationId,
        },
        { token }
      );

      setActiveConversationId(response.conversation.id);
      setActiveConversationTitle(response.conversation.title);
      setMessages((prev) => [...prev, response.turn]);
      setPendingPrompt(null);

      setConversations((prev) => {
        const remaining = prev.filter((c) => c.id !== response.conversation.id);
        return [response.conversation, ...remaining];
      });

      if (voice.autoReadEnabled) {
        voice.speakMessage(response.turn.id, response.turn.response);
      }
    } catch (err) {
      setPendingPrompt(null);
      setInputValue((current) => (current.trim() ? current : trimmed));

      const message =
        err instanceof DestinationApiError && err.status === 401
          ? "Your session has expired. Please refresh or sign in again."
          : err instanceof Error
            ? err.message
            : "Failed to get a response from Kera Buddy.";

      const isRetryable =
        !(err instanceof DestinationApiError) ||
        err.status === 0 ||
        err.status === 429 ||
        err.status >= 500;

      setErrorState({
        message,
        retryPrompt: isRetryable ? trimmed : null,
      });
    } finally {
      sendingRef.current = false;
      setIsSending(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting || !isSignedIn) return;
    setIsDeleting(true);
    setErrorState(null);

    try {
      const token = await getToken();
      await deleteAiConversation(deleteTarget.id, { token });
      setConversations((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      if (activeConversationId === deleteTarget.id) {
        setActiveConversationId(null);
        setActiveConversationTitle(null);
        setMessages([]);
      }
      setDeleteTarget(null);
    } catch (err) {
      setDeleteTarget(null);
      setErrorState({
        message:
          err instanceof Error
            ? err.message
            : "Unable to delete the selected conversation.",
        retryPrompt: null,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const expandHref = activeConversationId
    ? `/ai-assistant?conversationId=${activeConversationId}`
    : "/ai-assistant";

  const deleteModal = deleteTarget && (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-chat-title"
      className="kera-chatbot-theme fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4"
    >
      <div className="w-full max-w-md rounded-[18px] border border-[#E5E5E5] bg-white p-6 shadow-xl">
        <h3
          id="delete-chat-title"
          className="text-[17px] font-semibold text-[#111111]"
        >
          Delete conversation?
        </h3>
        <p className="mt-2 text-[14px] leading-relaxed text-[#737373]">
          This will permanently remove{" "}
          <span className="font-medium text-[#111111]">
            {deleteTarget.title}
          </span>{" "}
          and all messages inside it. This action cannot be undone.
        </p>

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => setDeleteTarget(null)}
            className="rounded-full border border-[#E5E5E5] bg-white px-4 py-2 text-[13px] font-medium text-[#111111] transition-colors hover:bg-[#F5F5F5] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => void handleConfirmDelete()}
            className="rounded-full bg-black px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#262626] disabled:opacity-50"
          >
            {isDeleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );

  // Minimal centred sign-in prompt (only shown when signed out)
  const signInSection = isLoaded && !isSignedIn && (
    <div className="mt-6 flex flex-col items-center justify-center gap-3 py-2 text-center">
      <p className="text-[13px] text-[#737373]">
        {authPromptMessage || "Sign in to start your conversation."}
      </p>
      <Link
        href={signInHref}
        onClick={() => {
          storeDraftPrompt(inputValue);
        }}
        className="inline-flex items-center justify-center rounded-full bg-black px-5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#262626] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
      >
        Sign in
      </Link>
    </div>
  );

  const errorBanner = errorState && (
    <div
      role="alert"
      className="mx-3.5 mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] px-3.5 py-2.5 text-[12px] text-[#111111] sm:mx-4"
    >
      <div className="flex items-start gap-2">
        <AlertCircle
          className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]"
          strokeWidth={1.75}
        />
        <span>{errorState.message}</span>
      </div>

      {errorState.retryPrompt && !isSending && (
        <button
          type="button"
          onClick={() => {
            const promptToRetry = errorState.retryPrompt;
            if (promptToRetry) void sendMessage(promptToRetry);
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5E5] bg-white px-3 py-1 text-[12px] font-medium text-[#111111] transition-colors hover:bg-[#F5F5F5]"
        >
          <RefreshCw className="h-3 w-3" strokeWidth={1.75} />
          Retry
        </button>
      )}
    </div>
  );

  const ttsNoticeBanner = voice.ttsError && (
    <div
      role="status"
      className="mx-3.5 mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] px-3.5 py-2 text-[12px] text-[#111111] sm:mx-4"
    >
      <span>{voice.ttsError}</span>
      <button
        type="button"
        onClick={voice.clearTtsError}
        aria-label="Dismiss voice playback notice"
        className="rounded p-0.5 text-[#737373] hover:bg-[#E5E5E5] hover:text-[#111111]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  const sharedChatInput = (
    <ChatInput
      value={inputValue}
      onChange={setInputValue}
      onSubmit={() => {
        if (!isSignedIn) {
          preservePromptAndPromptSignIn(inputValue);
          router.push(signInHref);
          return;
        }
        void sendMessage(inputValue);
      }}
      isSending={isSending}
      voiceLanguage={voiceLanguage}
      onVoiceLanguageChange={setVoiceLanguage}
      isSttSupported={voice.isSttSupported}
      isListening={voice.isListening}
      sttError={voice.sttError}
      onClearSttError={voice.clearSttError}
      onStartListening={() => voice.startListening(inputValue)}
      onStopListening={voice.stopListening}
      onCancelListening={voice.cancelListening}
    />
  );

  const hasConversationMessages = messages.length > 0 || Boolean(pendingPrompt);

  const messagesViewport = (
    <div
      ref={messagesScrollRef}
      onScroll={handleViewportScroll}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white px-4 py-4 sm:px-5 sm:py-5"
    >
      {isLoadingMessages ? (
        <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-3 text-[13px] text-[#737373]">
          <Loader2 className="h-5 w-5 animate-spin text-[#111111]" />
          <span>Loading conversation...</span>
        </div>
      ) : !hasConversationMessages ? (
        <div className="flex min-h-full flex-col justify-center">
          <SuggestedPrompts
            mode={mode}
            disabled={isSending}
            onSelectPrompt={(prompt) => void sendMessage(prompt)}
          />
          {signInSection}
        </div>
      ) : (
        <div
          className={
            isFloating ? "space-y-6" : "mx-auto max-w-3xl space-y-7"
          }
        >
          {messages.map((turn) => (
            <ChatMessage
              key={turn.id}
              userMessage={turn.message}
              assistantResponse={turn.response}
              destinations={turn.destinations}
              mode={mode}
              createdAt={turn.createdAt}
              isTtsSupported={voice.isTtsSupported}
              isSpeaking={voice.speakingMessageKey === turn.id}
              onToggleSpeak={() => {
                if (voice.speakingMessageKey === turn.id) {
                  voice.stopSpeaking();
                } else {
                  voice.speakMessage(turn.id, turn.response);
                }
              }}
            />
          ))}

          {pendingPrompt && (
            <ChatMessage
              userMessage={pendingPrompt}
              assistantResponse={null}
              createdAt={null}
              isPending
            />
          )}

          {signInSection}

          <div ref={messagesEndRef} />
        </div>
      )}
    </div>
  );

  const hasSecondaryControls = voice.isTtsSupported || Boolean(onMinimise);

  // Floating Widget Display Mode
  if (isFloating) {
    return (
      <div className="kera-chatbot-theme flex h-full w-full flex-col overflow-hidden bg-white">
        {/* Minimal Fixed White Header */}
        <header className="flex shrink-0 items-center justify-between gap-1.5 border-b border-[#E5E5E5] bg-white px-3 py-3 text-[#111111] sm:gap-2 sm:px-4">
          <div className="min-w-0">
            <h2 className="text-[16px] font-semibold leading-tight text-[#111111] sm:text-[17px]">
              Kera Buddy
            </h2>
            <p className="mt-0.5 text-[11px] leading-snug text-[#737373] sm:text-[12px]">
              Your Kerala travel companion
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              disabled={isSending}
              onClick={handleNewChat}
              title="New chat"
              aria-label="New chat"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#111111] transition-colors hover:bg-[#F5F5F5] focus:outline-none focus-visible:ring-2 focus-visible:ring-black disabled:opacity-40 min-[375px]:h-8 min-[375px]:w-8"
            >
              <SquarePen className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                setIsFloatingHistoryOpen((prev) => !prev);
              }}
              title="History"
              aria-label="Conversation history"
              aria-expanded={isFloatingHistoryOpen}
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-black min-[375px]:h-8 min-[375px]:w-8 ${
                isFloatingHistoryOpen
                  ? "bg-black text-white"
                  : "text-[#111111] hover:bg-[#F5F5F5]"
              }`}
            >
              <History className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <Link
              href={expandHref}
              onClick={() => {
                setIsMenuOpen(false);
                onClose?.();
              }}
              title="Expand to full page"
              aria-label="Expand chat to full page"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#111111] transition-colors hover:bg-[#F5F5F5] focus:outline-none focus-visible:ring-2 focus-visible:ring-black min-[375px]:h-8 min-[375px]:w-8"
            >
              <Maximize2 className="h-4 w-4" strokeWidth={1.75} />
            </Link>

            {hasSecondaryControls && (
              <div ref={menuContainerRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsMenuOpen((prev) => !prev)}
                  title="More options"
                  aria-label="More options"
                  aria-haspopup="menu"
                  aria-expanded={isMenuOpen}
                  className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-black min-[375px]:h-8 min-[375px]:w-8 ${
                    isMenuOpen
                      ? "bg-[#F5F5F5] text-[#111111]"
                      : "text-[#111111] hover:bg-[#F5F5F5]"
                  }`}
                >
                  <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                </button>

                {isMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Chat options"
                    className="absolute right-0 top-9 z-30 w-52 rounded-xl border border-[#E5E5E5] bg-white py-1.5 shadow-lg"
                  >
                    {voice.isTtsSupported && (
                      <button
                        type="button"
                        role="menuitemcheckbox"
                        aria-checked={voice.autoReadEnabled}
                        onClick={() => {
                          const next = !voice.autoReadEnabled;
                          voice.setAutoReadEnabled(next);
                          if (!next) voice.stopSpeaking();
                          setIsMenuOpen(false);
                        }}
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-[13px] text-[#111111] transition-colors hover:bg-[#F5F5F5]"
                      >
                        <span className="inline-flex items-center gap-2">
                          {voice.autoReadEnabled ? (
                            <Volume2 className="h-4 w-4" strokeWidth={1.75} />
                          ) : (
                            <VolumeX className="h-4 w-4" strokeWidth={1.75} />
                          )}
                          <span>Auto-read replies</span>
                        </span>
                        <span className="text-[11px] font-medium text-[#737373]">
                          {voice.autoReadEnabled ? "On" : "Off"}
                        </span>
                      </button>
                    )}

                    {onMinimise && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsMenuOpen(false);
                          onMinimise();
                        }}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-[#111111] transition-colors hover:bg-[#F5F5F5]"
                      >
                        <Minus className="h-4 w-4" strokeWidth={1.75} />
                        <span>Minimise chat</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                title="Close"
                aria-label="Close chat window"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#111111] transition-colors hover:bg-[#F5F5F5] focus:outline-none focus-visible:ring-2 focus-visible:ring-black min-[375px]:h-8 min-[375px]:w-8"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </header>

        {/* Smooth Sliding / Fading Content Area + History Drawer */}
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          {messagesViewport}
          {errorBanner}
          {ttsNoticeBanner}
          {sharedChatInput}

          {/* Floating History Drawer Overlay */}
          <div
            aria-hidden={!isFloatingHistoryOpen}
            className={`absolute inset-0 z-20 flex flex-col bg-white transition-all duration-200 ease-out motion-reduce:transition-none ${
              isFloatingHistoryOpen
                ? "pointer-events-auto translate-x-0 opacity-100"
                : "pointer-events-none translate-x-4 opacity-0"
            }`}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[#E5E5E5] px-4 py-3">
              <p className="text-[14px] font-semibold text-[#111111]">
                History
              </p>
              <button
                type="button"
                onClick={() => setIsFloatingHistoryOpen(false)}
                className="rounded-full border border-[#E5E5E5] bg-white px-3 py-1 text-[12px] font-medium text-[#111111] transition-colors hover:bg-[#F5F5F5]"
              >
                Back to chat
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
              {!isSignedIn ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E5E5E5] bg-[#F5F5F5] p-6 text-center">
                  <p className="text-[13px] leading-relaxed text-[#737373]">
                    Sign in to view your saved conversations.
                  </p>
                  <Link
                    href={signInHref}
                    className="mt-4 inline-flex items-center justify-center rounded-full bg-black px-5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#262626]"
                  >
                    Sign in
                  </Link>
                </div>
              ) : isLoadingList ? (
                <div className="flex items-center justify-center py-10 text-[13px] text-[#737373]">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#111111]" />
                  Loading history...
                </div>
              ) : conversations.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#E5E5E5] bg-[#F5F5F5]/60 p-6 text-center text-[13px] text-[#737373]">
                  No saved conversations yet. Send a message to start one.
                </div>
              ) : (
                <ul className="space-y-1.5">
                  {conversations.map((conv) => {
                    const selected = conv.id === activeConversationId;
                    return (
                      <li
                        key={conv.id}
                        className={`flex items-start gap-2 rounded-xl border p-3 transition-colors ${
                          selected
                            ? "border-[#E5E5E5] bg-[#F5F5F5]"
                            : "border-transparent hover:bg-[#F5F5F5]/70"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => void loadConversationById(conv.id)}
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
                          onClick={() => setDeleteTarget(conv)}
                          aria-label={`Delete conversation ${conv.title}`}
                          title="Delete"
                          className="shrink-0 rounded-lg p-1.5 text-[#737373] transition-colors hover:bg-white hover:text-[#111111]"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              {isSignedIn && listPage < listTotalPages && (
                <button
                  type="button"
                  disabled={isLoadingMore}
                  onClick={() => void handleLoadMoreConversations()}
                  className="mt-3 w-full rounded-full border border-[#E5E5E5] bg-white py-2 text-[12px] font-medium text-[#111111] transition-colors hover:bg-[#F5F5F5] disabled:opacity-50"
                >
                  {isLoadingMore ? "Loading..." : "Load older chats"}
                </button>
              )}
            </div>
          </div>
        </div>

        {deleteModal}
      </div>
    );
  }

  // Full-Page Display Mode (/ai-assistant)
  return (
    <section className="kera-chatbot-theme mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
      <div className="flex h-[calc(100dvh-112px)] min-h-[460px] gap-5 sm:h-[calc(100dvh-136px)] lg:h-[calc(100dvh-150px)]">
        <ConversationSidebar
          conversations={conversations}
          activeConversationId={activeConversationId}
          isLoadingList={isLoadingList}
          isMobileOpen={isMobileSidebarOpen}
          hasMorePages={listPage < listTotalPages}
          isLoadingMore={isLoadingMore}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          onNewChat={handleNewChat}
          onSelectConversation={(id) => void loadConversationById(id)}
          onRequestDelete={(conv) => setDeleteTarget(conv)}
          onLoadMore={() => void handleLoadMoreConversations()}
        />

        {/* Main Chat Panel */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-[18px] border border-[#E5E5E5] bg-white shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
          {/* Minimal Fixed Header */}
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E5E5E5] bg-white px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(true)}
                aria-label="Open conversation history"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E5E5] text-[#111111] transition-colors hover:bg-[#F5F5F5] lg:hidden"
              >
                <Menu className="h-4 w-4" strokeWidth={1.75} />
              </button>

              <div className="min-w-0">
                <h2 className="truncate text-[17px] font-semibold leading-tight text-[#111111]">
                  {activeConversationTitle || "Kera Buddy"}
                </h2>
                <p className="mt-0.5 text-[12px] leading-snug text-[#737373]">
                  Your Kerala travel companion
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {voice.isTtsSupported && (
                <button
                  type="button"
                  aria-pressed={voice.autoReadEnabled}
                  onClick={() => {
                    const next = !voice.autoReadEnabled;
                    voice.setAutoReadEnabled(next);
                    if (!next) voice.stopSpeaking();
                  }}
                  title={
                    voice.autoReadEnabled
                      ? "Auto-read responses: On"
                      : "Auto-read responses: Off"
                  }
                  aria-label={
                    voice.autoReadEnabled
                      ? "Disable auto-read responses"
                      : "Enable auto-read responses"
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                    voice.autoReadEnabled
                      ? "border-black bg-black text-white"
                      : "border-[#E5E5E5] bg-white text-[#111111] hover:bg-[#F5F5F5]"
                  }`}
                >
                  {voice.autoReadEnabled ? (
                    <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                  <span className="hidden sm:inline">
                    Auto Read: {voice.autoReadEnabled ? "On" : "Off"}
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={isSending}
                onClick={handleNewChat}
                title="New chat"
                aria-label="New chat"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E5E5E5] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111111] transition-colors hover:bg-[#F5F5F5] disabled:opacity-50 lg:hidden"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                New
              </button>
            </div>
          </header>

          {messagesViewport}
          {errorBanner}
          {ttsNoticeBanner}
          {sharedChatInput}
        </div>
      </div>

      {deleteModal}
    </section>
  );
}
