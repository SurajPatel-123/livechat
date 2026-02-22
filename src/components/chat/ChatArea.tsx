"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useQuery, useMutation } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { formatMessageTime, REACTIONS, cn } from "@/lib/utils";
import { Send, ArrowLeft, ChevronDown, Trash2, Smile } from "lucide-react";
import { UserAvatar } from "./UserAvatar";
import { OnlineBadge } from "./OnlineBadge";
import { useTyping } from "@/hooks/useTyping";

interface Props {
  conversationId: Id<"conversations">;
  onBack: () => void;
}

export function ChatArea({ conversationId, onBack }: Props) {
  const { user } = useUser();
  const [messageText, setMessageText] = useState("");
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const conversation = useQuery(api.conversations.getById, { conversationId });
  const messages = useQuery(api.messages.list, { conversationId });
  const typingUsers = useQuery(api.messages.getTypingUsers, { conversationId });
  const markRead = useMutation(api.messages.markRead);
  const sendMsg = useMutation(api.messages.send);

  const { onType, onSend: onTypingSend } = useTyping(conversationId);

  // Get the other user for DMs
  const otherClerkId =
    conversation && !conversation.isGroup
      ? conversation.participantIds.find((id) => id !== user?.id)
      : undefined;
  const otherUser = useQuery(
    api.users.getById,
    otherClerkId ? { clerkId: otherClerkId } : "skip"
  );

  const displayName = conversation?.isGroup
    ? conversation.groupName
    : otherUser?.name ?? "…";

  // Mark as read when conversation opens or new messages arrive
  useEffect(() => {
    markRead({ conversationId });
  }, [conversationId, messages?.length, markRead]);

  // Auto-scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (isAtBottom) scrollToBottom();
    else setShowScrollBtn(true);
  }, [messages?.length, isAtBottom, scrollToBottom]);

  // Track scroll position
  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    setIsAtBottom(atBottom);
    setShowScrollBtn(!atBottom);
  };

  const handleSend = async () => {
    const content = messageText.trim();
    if (!content) return;
    setSendError(null);
    setMessageText("");
    onTypingSend();
    try {
      await sendMsg({ conversationId, content });
      setIsAtBottom(true);
      setTimeout(scrollToBottom, 50);
    } catch {
      setSendError("Failed to send. Tap to retry.");
      setMessageText(content);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!conversation) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-accent-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const memberCount = conversation.isGroup ? conversation.participantIds.length : null;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-bg-border bg-bg-secondary flex-shrink-0">
        <button
          onClick={onBack}
          className="md:hidden p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={18} />
        </button>

        <div className="relative flex-shrink-0">
          <UserAvatar
            name={displayName ?? ""}
            avatarUrl={conversation.isGroup ? undefined : otherUser?.avatarUrl}
            isGroup={conversation.isGroup}
            size="md"
          />
          {!conversation.isGroup && otherUser?.isOnline && <OnlineBadge />}
        </div>

        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-text-primary text-sm truncate">{displayName}</h2>
          <p className="text-xs text-text-muted">
            {conversation.isGroup
              ? `${memberCount} members`
              : otherUser?.isOnline
              ? "Online"
              : "Offline"}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-1"
      >
        {messages === undefined ? (
          <div className="space-y-3">
            {[...Array(6)].map((_, i) => (
              <MessageSkeleton key={i} right={i % 3 === 0} />
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="text-4xl mb-3">👋</div>
            <p className="font-medium text-text-primary text-sm mb-1">No messages yet</p>
            <p className="text-text-muted text-xs">Say hello to start the conversation!</p>
          </div>
        ) : (
          messages.map((msg, i) => {
            const isMe = msg.senderId === user?.id;
            const prevMsg = messages[i - 1];
            const showAvatar = !isMe && msg.senderId !== prevMsg?.senderId;
            return (
              <MessageBubble
                key={msg._id}
                msg={msg}
                isMe={isMe}
                showAvatar={showAvatar}
                conversationIsGroup={conversation.isGroup}
                myClerkId={user?.id}
              />
            );
          })
        )}

        {/* Typing indicator */}
        {typingUsers && typingUsers.length > 0 && (
          <div className="flex items-center gap-2 py-1">
            <div className="flex gap-1 items-center px-3 py-2 bg-bg-card rounded-2xl rounded-bl-sm w-fit">
              <span className="text-xs text-text-secondary mr-1">
                {typingUsers.map((t: any) => t.userName).join(", ")} is typing
              </span>
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-1.5 h-1.5 bg-text-muted rounded-full animate-bounce-dot"
                  style={{ animationDelay: `${i * 0.16}s` }}
                />
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Scroll to bottom button */}
      {showScrollBtn && (
        <button
          onClick={() => { scrollToBottom(); setShowScrollBtn(false); setIsAtBottom(true); }}
          className="absolute bottom-24 right-6 flex items-center gap-1.5 bg-accent-primary text-white text-xs px-3 py-1.5 rounded-full shadow-lg hover:bg-accent-hover transition-colors animate-fade-in"
        >
          <ChevronDown size={14} />
          New messages
        </button>
      )}

      {/* Send error */}
      {sendError && (
        <div
          onClick={handleSend}
          className="mx-4 px-3 py-2 bg-red-950 border border-red-800 rounded-lg text-xs text-red-400 cursor-pointer hover:bg-red-900 transition-colors"
        >
          ⚠️ {sendError}
        </div>
      )}

      {/* Input */}
      <div className="px-4 py-3 border-t border-bg-border bg-bg-secondary flex-shrink-0">
        <div className="flex items-end gap-2">
          <textarea
            value={messageText}
            onChange={(e) => { setMessageText(e.target.value); onType(); }}
            onKeyDown={handleKeyDown}
            placeholder="Type a message…"
            rows={1}
            className="flex-1 px-4 py-2.5 text-sm bg-bg-card border border-bg-border rounded-2xl text-text-primary placeholder-text-muted focus:outline-none focus:border-accent-primary resize-none transition-colors max-h-32"
            style={{ scrollbarWidth: "none" }}
          />
          <button
            onClick={handleSend}
            disabled={!messageText.trim()}
            className="p-2.5 bg-accent-primary hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-full transition-colors flex-shrink-0"
          >
            <Send size={16} />
          </button>
        </div>
        <p className="text-center text-xs text-text-muted mt-1.5">Enter to send · Shift+Enter for newline</p>
      </div>
    </div>
  );
}

// ── Message Bubble ────────────────────────────────────────────────────

function MessageBubble({
  msg,
  isMe,
  showAvatar,
  conversationIsGroup,
  myClerkId,
}: {
  msg: any;
  isMe: boolean;
  showAvatar: boolean;
  conversationIsGroup: boolean;
  myClerkId: string | undefined;
}) {
  const [showReactions, setShowReactions] = useState(false);
  const sender = useQuery(api.users.getById, { clerkId: msg.senderId });
  const deleteMsg = useMutation(api.messages.softDelete);
  const toggleReaction = useMutation(api.messages.toggleReaction);

  // Group reactions by emoji
  const grouped = REACTIONS.map((emoji) => ({
    emoji,
    count: msg.reactions.filter((r: any) => r.emoji === emoji).length,
    reacted: msg.reactions.some((r: any) => r.emoji === emoji && r.userId === myClerkId),
  })).filter((r) => r.count > 0);

  return (
    <div className={cn("flex gap-2 items-end group", isMe && "flex-row-reverse")}>
      {/* Avatar for other user */}
      {!isMe && (
        <div className="flex-shrink-0 w-7">
          {showAvatar ? (
            <UserAvatar name={sender?.name ?? "?"} avatarUrl={sender?.avatarUrl} size="sm" />
          ) : null}
        </div>
      )}

      <div className={cn("max-w-[70%] space-y-1", isMe && "items-end flex flex-col")}>
        {/* Sender name for groups */}
        {conversationIsGroup && !isMe && showAvatar && (
          <p className="text-xs text-text-muted ml-1">{sender?.name}</p>
        )}

        <div className="relative">
          {/* Reaction/delete buttons */}
          <div
            className={cn(
              "absolute top-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity",
              isMe ? "right-full mr-2" : "left-full ml-2"
            )}
          >
            {!msg.deleted && (
              <>
                <button
                  onClick={() => setShowReactions((v) => !v)}
                  className="p-1 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-primary transition-colors"
                >
                  <Smile size={14} />
                </button>
                {isMe && (
                  <button
                    onClick={() => deleteMsg({ messageId: msg._id })}
                    className="p-1 rounded-lg hover:bg-bg-hover text-text-muted hover:text-danger transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </>
            )}
          </div>

          {/* Reaction picker */}
          {showReactions && (
            <div
              className={cn(
                "absolute z-10 bottom-full mb-1 flex gap-1 bg-bg-card border border-bg-border rounded-xl p-1.5 shadow-xl",
                isMe ? "right-0" : "left-0"
              )}
            >
              {REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => { toggleReaction({ messageId: msg._id, emoji }); setShowReactions(false); }}
                  className="text-lg hover:scale-125 transition-transform p-0.5"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          {/* Bubble */}
          <div
            className={cn(
              "px-3.5 py-2 rounded-2xl text-sm",
              msg.deleted
                ? "bg-bg-card border border-bg-border text-text-muted italic"
                : isMe
                ? "bg-accent-primary text-white rounded-br-sm"
                : "bg-bg-card text-text-primary rounded-bl-sm"
            )}
          >
            {msg.deleted ? "This message was deleted" : msg.content}
          </div>

          {/* Reactions bar */}
          {grouped.length > 0 && (
            <div className={cn("flex gap-1 mt-1 flex-wrap", isMe && "justify-end")}>
              {grouped.map(({ emoji, count, reacted }) => (
                <button
                  key={emoji}
                  onClick={() => toggleReaction({ messageId: msg._id, emoji })}
                  className={cn(
                    "flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border transition-colors",
                    reacted
                      ? "bg-accent-muted border-accent-primary text-accent-primary"
                      : "bg-bg-card border-bg-border text-text-secondary hover:border-accent-primary"
                  )}
                >
                  {emoji} <span>{count}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Timestamp */}
        <p className={cn("text-xs text-text-muted px-1", isMe && "text-right")}>
          {formatMessageTime(msg._creationTime)}
        </p>
      </div>
    </div>
  );
}

function MessageSkeleton({ right }: { right: boolean }) {
  return (
    <div className={cn("flex gap-2 items-end", right && "flex-row-reverse")}>
      <div className="w-7 h-7 rounded-full bg-bg-border animate-pulse flex-shrink-0" />
      <div
        className="h-10 bg-bg-border rounded-2xl animate-pulse"
        style={{ width: `${Math.random() * 120 + 80}px` }}
      />
    </div>
  );
}
