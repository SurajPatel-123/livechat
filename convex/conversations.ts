import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Get all conversations for the current user, sorted by latest message
export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const all = await ctx.db
      .query("conversations")
      .withIndex("by_last_message")
      .order("desc")
      .collect();

    return all.filter((c) => c.participantIds.includes(identity.subject));
  },
});

export const getById = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    return await ctx.db.get(conversationId);
  },
});

// Find or create a 1:1 DM conversation
export const getOrCreateDM = mutation({
  args: { otherClerkId: v.string() },
  handler: async (ctx, { otherClerkId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const myId = identity.subject;

    // Look for an existing 1:1 conversation with this person
    const all = await ctx.db.query("conversations").collect();
    const existing = all.find(
      (c) =>
        !c.isGroup &&
        c.participantIds.length === 2 &&
        c.participantIds.includes(myId) &&
        c.participantIds.includes(otherClerkId)
    );

    if (existing) return existing._id;

    // Create new DM
    return await ctx.db.insert("conversations", {
      participantIds: [myId, otherClerkId],
      isGroup: false,
      lastMessageTime: Date.now(),
      lastMessagePreview: undefined,
    });
  },
});

// Create a group conversation
export const createGroup = mutation({
  args: {
    memberClerkIds: v.array(v.string()),
    groupName: v.string(),
  },
  handler: async (ctx, { memberClerkIds, groupName }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Always include creator
    const participants = Array.from(new Set([identity.subject, ...memberClerkIds]));

    return await ctx.db.insert("conversations", {
      participantIds: participants,
      isGroup: true,
      groupName,
      lastMessageTime: Date.now(),
      lastMessagePreview: undefined,
    });
  },
});
