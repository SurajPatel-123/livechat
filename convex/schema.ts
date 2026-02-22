import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // ── Users ──────────────────────────────────────────────────────────
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    avatarUrl: v.optional(v.string()),
    isOnline: v.boolean(),
    lastSeen: v.number(),
  })
    .index("by_clerk_id", ["clerkId"])
    .searchIndex("search_name", { searchField: "name" }),

  // ── Conversations (DMs + Groups) ───────────────────────────────────
  conversations: defineTable({
    participantIds: v.array(v.string()), // clerkIds
    isGroup: v.boolean(),
    groupName: v.optional(v.string()),
    groupAvatarUrl: v.optional(v.string()),
    lastMessageTime: v.number(),
    lastMessagePreview: v.optional(v.string()),
  }).index("by_last_message", ["lastMessageTime"]),

  // ── Messages ───────────────────────────────────────────────────────
  messages: defineTable({
    conversationId: v.id("conversations"),
    senderId: v.string(), // clerkId
    content: v.string(),
    deleted: v.boolean(),
    reactions: v.array(
      v.object({
        emoji: v.string(),
        userId: v.string(), // clerkId
      })
    ),
  })
    .index("by_conversation", ["conversationId"])
    .index("by_conversation_time", ["conversationId"]),

  // ── Read Receipts ──────────────────────────────────────────────────
  readReceipts: defineTable({
    conversationId: v.id("conversations"),
    userId: v.string(), // clerkId
    lastReadTime: v.number(),
  }).index("by_user_conv", ["userId", "conversationId"]),

  // ── Typing Indicators ──────────────────────────────────────────────
  typingIndicators: defineTable({
    conversationId: v.id("conversations"),
    userId: v.string(), // clerkId
    userName: v.string(),
    updatedAt: v.number(),
  }).index("by_conversation", ["conversationId"]),
});
