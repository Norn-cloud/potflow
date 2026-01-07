import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db
      .query("pots")
      .withIndex("by_active", (q) => q.eq("isActive", true))
      .collect();
  },
});

export const listByType = query({
  args: {
    type: v.union(
      v.literal("branch"),
      v.literal("business"),
      v.literal("owner"),
      v.literal("cash_drawer"),
      v.literal("external")
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db
      .query("pots")
      .withIndex("by_type", (q) => q.eq("type", args.type))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();
  },
});

export const getById = query({
  args: { potId: v.id("pots") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db.get(args.potId);
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    type: v.union(
      v.literal("branch"),
      v.literal("business"),
      v.literal("owner"),
      v.literal("cash_drawer"),
      v.literal("external")
    ),
    parentPotId: v.optional(v.id("pots")),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db.insert("pots", {
      ...args,
      isActive: true,
      createdBy: userId,
      createdAt: Date.now(),
    });
  },
});

export const update = mutation({
  args: {
    potId: v.id("pots"),
    name: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const { potId, ...updates } = args;
    await ctx.db.patch(potId, updates);
  },
});

export const deactivate = mutation({
  args: { potId: v.id("pots") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    await ctx.db.patch(args.potId, { isActive: false });
  },
});
