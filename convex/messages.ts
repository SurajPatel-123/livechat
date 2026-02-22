import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// ── Queries ───────────────────────────────────────────────────────────

export const list = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    // Verify the caller is a participant
    const conv = await ctx.db.get(conversationId);
    if (!conv || !conv.participantIds.includes(identity.subject)) return [];

    return await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
      .order("asc")
      .collect();
  },
});

// ── Mutations ─────────────────────────────────────────────────────────

export const send = mutation({
  args: {
    conversationId: v.id("conversations"),
    content: v.string(),
  },
  handler: async (ctx, { conversationId, content }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const conv = await ctx.db.get(conversationId);
    if (!conv || !conv.participantIds.includes(identity.subject)) {
      throw new Error("Not a participant");
    }

    const messageId = await ctx.db.insert("messages", {
      conversationId,
      senderId: identity.subject,
      content,
      deleted: false,
      reactions: [],
    });

    // Update conversation preview
    await ctx.db.patch(conversationId, {
      lastMessageTime: Date.now(),
      lastMessagePreview: content.length > 60 ? content.slice(0, 60) + "…" : content,
    });

    // Clear typing indicator for sender
    const typingDocs = await ctx.db
      .query("typingIndicators")
      .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
      .collect();
    const mine = typingDocs.find((t) => t.userId === identity.subject);
    if (mine) await ctx.db.delete(mine._id);

    return messageId;
  },
});

export const softDelete = mutation({
  args: { messageId: v.id("messages") },
  handler: async (ctx, { messageId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const msg = await ctx.db.get(messageId);
    if (!msg) throw new Error("Message not found");
    if (msg.senderId !== identity.subject) throw new Error("Can only delete your own messages");

    await ctx.db.patch(messageId, { deleted: true, content: "" });
  },
});

export const toggleReaction = mutation({
  args: {
    messageId: v.id("messages"),
    emoji: v.string(),
  },
  handler: async (ctx, { messageId, emoji }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const msg = await ctx.db.get(messageId);
    if (!msg) throw new Error("Message not found");

    const userId = identity.subject;
    const existing = msg.reactions.find(
      (r) => r.emoji === emoji && r.userId === userId
    );

    if (existing) {
      // Remove the reaction
      await ctx.db.patch(messageId, {
        reactions: msg.reactions.filter(
          (r) => !(r.emoji === emoji && r.userId === userId)
        ),
      });
    } else {
      // Add the reaction
      await ctx.db.patch(messageId, {
        reactions: [...msg.reactions, { emoji, userId }],
      });
    }
  },
});

// ── Read Receipts ─────────────────────────────────────────────────────

export const markRead = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;

    const existing = await ctx.db
      .query("readReceipts")
      .withIndex("by_user_conv", (q) =>
        q.eq("userId", identity.subject).eq("conversationId", conversationId)
      )
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, { lastReadTime: Date.now() });
    } else {
      await ctx.db.insert("readReceipts", {
        conversationId,
        userId: identity.subject,
        lastReadTime: Date.now(),
      });
    }
  },
});

export const getUnreadCount = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return 0;

    const receipt = await ctx.db
      .query("readReceipts")
      .withIndex("by_user_conv", (q) =>
        q.eq("userId", identity.subject).eq("conversationId", conversationId)
      )
      .unique();

    const lastRead = receipt?.lastReadTime ?? 0;

    const allMessages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
      .collect();

    // Count messages from others that are newer than lastRead
    return allMessages.filter(
      (m) => m.senderId !== identity.subject && m._creationTime > lastRead
    ).length;
  },
});

// ── Typing Indicators ─────────────────────────────────────────────────

export const setTyping = mutation({
  args: {
    conversationId: v.id("conversations"),
    isTyping: v.boolean(),
  },
  handler: async (ctx, { conversationId, isTyping }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;

    const existing = await ctx.db
      .query("typingIndicators")
      .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
      .collect()
      .then((docs) => docs.find((d) => d.userId === identity.subject));

    if (isTyping) {
      // Get user name for display
      const user = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
        .unique();
      const name = user?.name ?? "Someone";

      if (existing) {
        await ctx.db.patch(existing._id, { updatedAt: Date.now(), userName: name });
      } else {
        await ctx.db.insert("typingIndicators", {
          conversationId,
          userId: identity.subject,
          userName: name,
          updatedAt: Date.now(),
        });
      }
    } else {
      if (existing) await ctx.db.delete(existing._id);
    }
  },
});

export const getTypingUsers = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const TWO_SECONDS = 2000;
    const now = Date.now();

    const all = await ctx.db
      .query("typingIndicators")
      .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
      .collect();

    return all.filter(
      (t) => t.userId !== identity.subject && now - t.updatedAt < TWO_SECONDS
    );
  },
});
