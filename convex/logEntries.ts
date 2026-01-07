import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

const movementTypeValidator = v.union(
  v.literal("outflow"),
  v.literal("inflow"),
  v.literal("internal")
);

const economicTypeValidator = v.optional(
  v.union(v.literal("expense"), v.literal("income"), v.literal("equity"))
);

const equityTypeValidator = v.optional(
  v.union(v.literal("owner_draw"), v.literal("owner_injection"))
);

const methodValidator = v.union(
  v.literal("cash"),
  v.literal("card"),
  v.literal("bank_transfer"),
  v.literal("digital_wallet"),
  v.literal("check"),
  v.literal("other")
);

export const create = mutation({
  args: {
    amount: v.number(),
    currency: v.string(),
    fromPotId: v.id("pots"),
    toPotId: v.optional(v.id("pots")),
    movementType: movementTypeValidator,
    economicType: economicTypeValidator,
    equityType: equityTypeValidator,
    description: v.optional(v.string()),
    category: v.optional(v.string()),
    vendor: v.optional(v.string()),
    method: methodValidator,
    receiptFileId: v.optional(v.id("_storage")),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    if (args.movementType === "internal") {
      if (!args.toPotId) {
        throw new Error("Internal transfers require toPotId");
      }
      if (args.fromPotId === args.toPotId) {
        throw new Error("Cannot transfer to the same pot");
      }
    }

    if (args.equityType) {
      const fromPot = await ctx.db.get(args.fromPotId);
      const toPot = args.toPotId ? await ctx.db.get(args.toPotId) : null;

      if (!fromPot) throw new Error("From pot not found");

      if (args.equityType === "owner_draw") {
        if (!["business", "branch"].includes(fromPot.type)) {
          throw new Error("Owner draw must come from a business or branch");
        }
        if (!toPot || toPot.type !== "owner") {
          throw new Error("Owner draw must go to an owner pot");
        }
      }

      if (args.equityType === "owner_injection") {
        if (fromPot.type !== "owner") {
          throw new Error("Owner injection must come from an owner pot");
        }
        if (!toPot || !["business", "branch"].includes(toPot.type)) {
          throw new Error("Owner injection must go to a business or branch");
        }
      }
    }

    let economicType = args.economicType;
    if (!economicType && !args.equityType) {
      if (args.movementType === "outflow") economicType = "expense";
      if (args.movementType === "inflow") economicType = "income";
    }
    if (args.equityType) {
      economicType = "equity";
    }

    return await ctx.db.insert("logEntries", {
      ...args,
      economicType,
      movementType: args.equityType ? "internal" : args.movementType,
      isActive: true,
      createdBy: userId,
      createdAt: Date.now(),
      status: "unverified",
    });
  },
});

export const listByPot = query({
  args: {
    potId: v.id("pots"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const limit = args.limit ?? 50;

    const fromEntries = await ctx.db
      .query("logEntries")
      .withIndex("by_from_pot", (q) => q.eq("fromPotId", args.potId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .order("desc")
      .take(limit);

    const toEntries = await ctx.db
      .query("logEntries")
      .withIndex("by_to_pot", (q) => q.eq("toPotId", args.potId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .order("desc")
      .take(limit);

    const all = [...fromEntries, ...toEntries];
    const unique = Array.from(new Map(all.map((e) => [e._id, e])).values());
    return unique.sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
  },
});

export const listRecent = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db
      .query("logEntries")
      .withIndex("by_active", (q) => q.eq("isActive", true))
      .order("desc")
      .take(args.limit ?? 20);
  },
});

export const listUnverified = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db
      .query("logEntries")
      .withIndex("by_status", (q) => q.eq("status", "unverified"))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();
  },
});

export const getById = query({
  args: { entryId: v.id("logEntries") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db.get(args.entryId);
  },
});

export const deactivate = mutation({
  args: { logEntryId: v.id("logEntries") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const entry = await ctx.db.get(args.logEntryId);
    if (!entry) throw new Error("Entry not found");

    if (entry.status === "matched") {
      throw new Error("Cannot deactivate matched entries");
    }

    await ctx.db.patch(args.logEntryId, { isActive: false });
  },
});

export const edit = mutation({
  args: {
    originalEntryId: v.id("logEntries"),
    amount: v.optional(v.number()),
    description: v.optional(v.string()),
    category: v.optional(v.string()),
    vendor: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const original = await ctx.db.get(args.originalEntryId);
    if (!original) throw new Error("Entry not found");

    if (original.status === "matched") {
      throw new Error("Cannot edit matched entries - unmatch first");
    }

    const { originalEntryId, ...updates } = args;
    const filteredUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, v]) => v !== undefined)
    );

    const newEntry = await ctx.db.insert("logEntries", {
      ...original,
      ...filteredUpdates,
      supersedes: args.originalEntryId,
      createdBy: userId,
      createdAt: Date.now(),
      isActive: true,
      supersededById: undefined,
    });

    await ctx.db.patch(args.originalEntryId, {
      supersededById: newEntry,
      isActive: false,
    });

    return newEntry;
  },
});
