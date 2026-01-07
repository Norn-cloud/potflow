import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db
      .query("bankAccounts")
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();
  },
});

export const listByPot = query({
  args: { potId: v.id("pots") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db
      .query("bankAccounts")
      .withIndex("by_pot", (q) => q.eq("potId", args.potId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();
  },
});

export const getById = query({
  args: { accountId: v.id("bankAccounts") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db.get(args.accountId);
  },
});

export const create = mutation({
  args: {
    potId: v.id("pots"),
    bankName: v.string(),
    accountName: v.string(),
    lastFour: v.optional(v.string()),
    currency: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db.insert("bankAccounts", {
      ...args,
      isActive: true,
      createdBy: userId,
      createdAt: Date.now(),
    });
  },
});

export const deactivate = mutation({
  args: { accountId: v.id("bankAccounts") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    await ctx.db.patch(args.accountId, { isActive: false });
  },
});
