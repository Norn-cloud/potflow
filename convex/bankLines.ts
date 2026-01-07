import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const listByAccount = query({
  args: { bankAccountId: v.id("bankAccounts") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db
      .query("bankLines")
      .withIndex("by_account", (q) => q.eq("bankAccountId", args.bankAccountId))
      .order("desc")
      .collect();
  },
});

export const listUnmatched = query({
  args: { bankAccountId: v.id("bankAccounts") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db
      .query("bankLines")
      .withIndex("by_account", (q) => q.eq("bankAccountId", args.bankAccountId))
      .filter((q) => q.eq(q.field("matchStatus"), "unmatched"))
      .collect();
  },
});

export const listAllUnmatched = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db
      .query("bankLines")
      .withIndex("by_match_status", (q) => q.eq("matchStatus", "unmatched"))
      .collect();
  },
});

export const matchToEntry = mutation({
  args: {
    bankLineId: v.id("bankLines"),
    logEntryId: v.id("logEntries"),
    confidence: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const bankLine = await ctx.db.get(args.bankLineId);
    const logEntry = await ctx.db.get(args.logEntryId);

    if (!bankLine || !logEntry) {
      throw new Error("Bank line or log entry not found");
    }

    if (bankLine.matchedLogEntryId) {
      throw new Error("Bank line already matched to another entry");
    }
    if (logEntry.matchedBankLineId) {
      throw new Error("Log entry already matched to another bank line");
    }

    await ctx.db.patch(args.bankLineId, {
      matchStatus: "matched",
      matchedLogEntryId: args.logEntryId,
    });

    await ctx.db.patch(args.logEntryId, {
      status: "matched",
      matchedBankLineId: args.bankLineId,
      matchConfidence: args.confidence ?? 100,
      matchedAt: Date.now(),
      matchedBy: userId,
    });
  },
});

export const unmatch = mutation({
  args: { bankLineId: v.id("bankLines") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const bankLine = await ctx.db.get(args.bankLineId);
    if (!bankLine) throw new Error("Bank line not found");

    if (bankLine.matchedLogEntryId) {
      await ctx.db.patch(bankLine.matchedLogEntryId, {
        status: "unverified",
        matchedBankLineId: undefined,
        matchConfidence: undefined,
        matchedAt: undefined,
        matchedBy: undefined,
      });
    }

    await ctx.db.patch(args.bankLineId, {
      matchStatus: "unmatched",
      matchedLogEntryId: undefined,
    });
  },
});

export const ignore = mutation({
  args: {
    bankLineId: v.id("bankLines"),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    await ctx.db.patch(args.bankLineId, {
      matchStatus: "ignored",
      ignoredReason: args.reason,
    });
  },
});

export const createEntryFromBankLine = mutation({
  args: {
    bankLineId: v.id("bankLines"),
    fromPotId: v.id("pots"),
    toPotId: v.optional(v.id("pots")),
    movementType: v.union(
      v.literal("outflow"),
      v.literal("inflow"),
      v.literal("internal")
    ),
    economicType: v.optional(
      v.union(v.literal("expense"), v.literal("income"), v.literal("equity"))
    ),
    equityType: v.optional(
      v.union(v.literal("owner_draw"), v.literal("owner_injection"))
    ),
    category: v.optional(v.string()),
    vendor: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const bankLine = await ctx.db.get(args.bankLineId);
    if (!bankLine) throw new Error("Bank line not found");

    const bankAccount = await ctx.db.get(bankLine.bankAccountId);
    if (!bankAccount) throw new Error("Bank account not found");

    const entryId = await ctx.db.insert("logEntries", {
      amount: Math.abs(bankLine.amount),
      currency: bankAccount.currency,
      fromPotId: args.fromPotId,
      toPotId: args.toPotId,
      movementType: args.movementType,
      economicType: args.economicType,
      equityType: args.equityType,
      description: bankLine.description,
      category: args.category,
      vendor: args.vendor,
      method: "bank_transfer",
      notes: args.notes,
      createdBy: userId,
      createdAt: Date.now(),
      isActive: true,
      status: "matched",
      matchedBankLineId: args.bankLineId,
      matchConfidence: 100,
      matchedAt: Date.now(),
      matchedBy: userId,
    });

    await ctx.db.patch(args.bankLineId, {
      matchStatus: "matched",
      matchedLogEntryId: entryId,
    });

    return entryId;
  },
});
