"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { UserButton } from "@clerk/nextjs";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { formatPreviewTime, cn } from "@/lib/utils";
import { Search, Users, MessageSquare, Plus, X } from "lucide-react";
import { UserAvatar } from "./UserAvatar";
import { OnlineBadge } from "./OnlineBadge";

interface Props {
  selectedConversationId: Id<"conversations"> | null;
  onSelectConversation: (id: Id<"conversations">) => void;
}

type Tab = "chats" | "users";

export function Sidebar({ selectedConversationId, onSelectConversation }: Props) {
  const [tab, setTab] = useState<Tab>("chats");
  const [search, setSearch] = useState("");
  const [showGroupModal, setShowGroupModal] = useState(false);

  const { user } = useUser();
  const conversations = useQuery(api.conversations.listMine);
  const users = useQuery(api.users.getAllExceptMe, { search: search.trim() || undefined });
  const getOrCreateDM = useMutation(api.conversations.getOrCreateDM);

  const handleUserClick = async (clerkId: string) => {
    const convId = await getOrCreateDM({ otherClerkId: clerkId });
    onSelectConversation(convId);
    setTab("chats");
  };

  return (
    <div className="flex flex-col h-full bg-bg-secondary">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-bg-border">
        <div className="flex items-center gap-2">
          <span className="text-xl">💬</span>
          <h1 className="font-bold text-text-primary text-lg">LiveChat</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowGroupModal(true)}
            className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-primary transition-colors"
            title="Create group chat"
          >
            <Plus size={18} />
          </button>
          <UserButton afterSignOutUrl="/sign-in" />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-bg-border">
        {([["chats", MessageSquare, "Chats"], ["users", Users, "Users"]] as const).map(
          ([key, Icon, label]) => (
            <button
              key={key}
              onClick={() => { setTab(key); setSearch(""); }}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-2.5 text-sm font-medium transition-colors border-b-2",
                tab === key
                  ? "border-accent-primary text-accent-primary"
                  : "border-transparent text-text-muted hover:text-text-secondary"
              )}
            >
              <Icon size={15} />
              {label}
            </button>
          )
        )}
      </div>

      {/* Search */}
      <div className="px-3 py-2">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            placeholder={tab === "chats" ? "Search conversations…" : "Search users…"}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-2 text-sm bg-bg-card border border-bg-border rounded-lg text-text-primary placeholder-text-muted focus:outline-none focus:border-accent-primary transition-colors"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary">
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {tab === "chats" ? (
          <ConversationList
            conversations={conversations}
            search={search}
            selectedId={selectedConversationId}
            onSelect={onSelectConversation}
            myClerkId={user?.id}
          />
        ) : (
          <UserList users={users} onUserClick={handleUserClick} />
        )}
      </div>

      {showGroupModal && (
        <GroupCreateModal
          users={users ?? []}
          onClose={() => setShowGroupModal(false)}
          onCreated={(id) => { onSelectConversation(id); setShowGroupModal(false); }}
        />
      )}
    </div>
  );
}

// ── Conversation List ─────────────────────────────────────────────────

function ConversationList({
  conversations,
  search,
  selectedId,
  onSelect,
  myClerkId,
}: {
  conversations: any[] | undefined;
  search: string;
  selectedId: Id<"conversations"> | null;
  onSelect: (id: Id<"conversations">) => void;
  myClerkId: string | undefined;
}) {
  if (conversations === undefined) {
    return (
      <div className="p-3 space-y-2">
        {[...Array(5)].map((_, i) => <SkeletonRow key={i} />)}
      </div>
    );
  }

  const filtered = search
    ? conversations.filter((c) =>
        c.groupName?.toLowerCase().includes(search.toLowerCase())
      )
    : conversations;

  if (filtered.length === 0) {
    return (
      <EmptyState
        icon="💬"
        title={search ? "No results" : "No conversations yet"}
        subtitle={search ? "Try a different search" : "Find a user to start chatting!"}
      />
    );
  }

  return (
    <div>
      {filtered.map((conv) => (
        <ConversationRow
          key={conv._id}
          conv={conv}
          selected={selectedId === conv._id}
          onSelect={() => onSelect(conv._id)}
          myClerkId={myClerkId}
        />
      ))}
    </div>
  );
}

function ConversationRow({
  conv,
  selected,
  onSelect,
  myClerkId,
}: {
  conv: any;
  selected: boolean;
  onSelect: () => void;
  myClerkId: string | undefined;
}) {
  const otherClerkId = conv.participantIds.find((id: string) => id !== myClerkId);
  const otherUser = useQuery(api.users.getById, otherClerkId ? { clerkId: otherClerkId } : "skip");
  const unreadCount = useQuery(api.messages.getUnreadCount, { conversationId: conv._id });

  const displayName = conv.isGroup ? conv.groupName : (otherUser?.name ?? "…");
  const isOnline = !conv.isGroup && otherUser?.isOnline;

  return (
    <button
      onClick={onSelect}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-bg-hover",
        selected && "bg-accent-muted hover:bg-accent-muted"
      )}
    >
      <div className="relative flex-shrink-0">
        <UserAvatar
          name={displayName}
          avatarUrl={conv.isGroup ? undefined : otherUser?.avatarUrl}
          isGroup={conv.isGroup}
          size="md"
        />
        {isOnline && <OnlineBadge />}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="font-medium text-sm text-text-primary truncate">{displayName}</span>
          <span className="text-xs text-text-muted flex-shrink-0 ml-2">
            {formatPreviewTime(conv.lastMessageTime)}
          </span>
        </div>
        <div className="flex items-center justify-between mt-0.5">
          <p className="text-xs text-text-secondary truncate">
            {conv.lastMessagePreview ?? "Start the conversation"}
          </p>
          {unreadCount !== undefined && unreadCount > 0 && (
            <span className="ml-2 flex-shrink-0 bg-accent-primary text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

// ── User List ─────────────────────────────────────────────────────────

function UserList({
  users,
  onUserClick,
}: {
  users: any[] | undefined;
  onUserClick: (clerkId: string) => void;
}) {
  if (users === undefined) {
    return (
      <div className="p-3 space-y-2">
        {[...Array(6)].map((_, i) => <SkeletonRow key={i} />)}
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <EmptyState
        icon="🔍"
        title="No users found"
        subtitle="Try a different name or check back later"
      />
    );
  }

  return (
    <div>
      {users.map((user) => (
        <button
          key={user._id}
          onClick={() => onUserClick(user.clerkId)}
          className="w-full flex items-center gap-3 px-3 py-3 text-left hover:bg-bg-hover transition-colors"
        >
          <div className="relative flex-shrink-0">
            <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="md" />
            {user.isOnline && <OnlineBadge />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm text-text-primary truncate">{user.name}</p>
            <p className="text-xs text-text-muted">
              {user.isOnline ? "Online" : "Offline"}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
}

// ── Group Create Modal ────────────────────────────────────────────────

function GroupCreateModal({
  users,
  onClose,
  onCreated,
}: {
  users: any[];
  onClose: () => void;
  onCreated: (id: Id<"conversations">) => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [groupName, setGroupName] = useState("");
  const [loading, setLoading] = useState(false);
  const createGroup = useMutation(api.conversations.createGroup);

  const toggle = (clerkId: string) =>
    setSelected((prev) =>
      prev.includes(clerkId) ? prev.filter((id) => id !== clerkId) : [...prev, clerkId]
    );

  const handleCreate = async () => {
    if (!groupName.trim() || selected.length < 2) return;
    setLoading(true);
    try {
      const id = await createGroup({ memberClerkIds: selected, groupName: groupName.trim() });
      onCreated(id);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-bg-card border border-bg-border rounded-xl w-full max-w-sm shadow-2xl">
        <div className="flex items-center justify-between p-4 border-b border-bg-border">
          <h2 className="font-semibold text-text-primary">New Group Chat</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary"><X size={18} /></button>
        </div>
        <div className="p-4 space-y-3">
          <input
            type="text"
            placeholder="Group name…"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-bg-primary border border-bg-border rounded-lg text-text-primary placeholder-text-muted focus:outline-none focus:border-accent-primary"
          />
          <p className="text-xs text-text-muted">Select at least 2 members:</p>
          <div className="max-h-48 overflow-y-auto space-y-1">
            {users.map((u) => (
              <button
                key={u._id}
                onClick={() => toggle(u.clerkId)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors",
                  selected.includes(u.clerkId)
                    ? "bg-accent-muted text-accent-primary"
                    : "hover:bg-bg-hover text-text-primary"
                )}
              >
                <UserAvatar name={u.name} avatarUrl={u.avatarUrl} size="sm" />
                <span className="text-sm">{u.name}</span>
                {selected.includes(u.clerkId) && <span className="ml-auto text-accent-primary">✓</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="p-4 border-t border-bg-border flex gap-2">
          <button onClick={onClose} className="flex-1 py-2 text-sm text-text-secondary hover:text-text-primary transition-colors">
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={!groupName.trim() || selected.length < 2 || loading}
            className="flex-1 py-2 text-sm bg-accent-primary hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
          >
            {loading ? "Creating…" : "Create Group"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Shared UI ─────────────────────────────────────────────────────────

function EmptyState({ icon, title, subtitle }: { icon: string; title: string; subtitle: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="text-4xl mb-3">{icon}</div>
      <p className="font-medium text-text-primary text-sm mb-1">{title}</p>
      <p className="text-text-muted text-xs">{subtitle}</p>
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 px-3 py-3">
      <div className="w-10 h-10 rounded-full bg-bg-border animate-pulse flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3 bg-bg-border rounded animate-pulse w-3/4" />
        <div className="h-2.5 bg-bg-border rounded animate-pulse w-1/2" />
      </div>
    </div>
  );
}
