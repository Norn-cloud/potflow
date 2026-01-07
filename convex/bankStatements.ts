import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const listByAccount = query({
  args: { bankAccountId: v.id("bankAccounts") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db
      .query("bankStatements")
      .withIndex("by_account", (q) => q.eq("bankAccountId", args.bankAccountId))
      .order("desc")
      .collect();
  },
});

export const getById = query({
  args: { statementId: v.id("bankStatements") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db.get(args.statementId);
  },
});

export const create = mutation({
  args: {
    bankAccountId: v.id("bankAccounts"),
    fileId: v.id("_storage"),
    fileName: v.string(),
    fileHash: v.string(),
    periodStart: v.optional(v.number()),
    periodEnd: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const existing = await ctx.db
      .query("bankStatements")
      .withIndex("by_hash", (q) => q.eq("fileHash", args.fileHash))
      .first();

    if (existing) {
      throw new Error("This statement has already been uploaded");
    }

    return await ctx.db.insert("bankStatements", {
      ...args,
      uploadedBy: userId,
      uploadedAt: Date.now(),
      parseStatus: "pending",
    });
  },
});

export const updateParseStatus = mutation({
  args: {
    statementId: v.id("bankStatements"),
    parseStatus: v.union(
      v.literal("pending"),
      v.literal("processing"),
      v.literal("completed"),
      v.literal("failed")
    ),
    parseError: v.optional(v.string()),
    lineCount: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const { statementId, ...updates } = args;
    await ctx.db.patch(statementId, updates);
  },
});

export const addBankLines = mutation({
  args: {
    statementId: v.id("bankStatements"),
    lines: v.array(
      v.object({
        date: v.number(),
        amount: v.number(),
        description: v.string(),
        balance: v.optional(v.number()),
        reference: v.optional(v.string()),
        lineNumber: v.number(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const statement = await ctx.db.get(args.statementId);
    if (!statement) throw new Error("Statement not found");

    for (const line of args.lines) {
      await ctx.db.insert("bankLines", {
        bankStatementId: args.statementId,
        bankAccountId: statement.bankAccountId,
        ...line,
        matchStatus: "unmatched",
        importedAt: Date.now(),
      });
    }

    await ctx.db.patch(args.statementId, {
      parseStatus: "completed",
      lineCount: args.lines.length,
    });
  },
});
