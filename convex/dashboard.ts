import { query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getStats = query({
  args: { potId: v.optional(v.id("pots")) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    let entries = await ctx.db
      .query("logEntries")
      .withIndex("by_active", (q) => q.eq("isActive", true))
      .collect();

    if (args.potId) {
      entries = entries.filter(
        (e) => e.fromPotId === args.potId || e.toPotId === args.potId
      );
    }

    const unverified = entries.filter((e) => e.status === "unverified").length;
    const matched = entries.filter((e) => e.status === "matched").length;
    const disputed = entries.filter((e) => e.status === "disputed").length;

    const operationalExpenses = entries
      .filter((e) => e.economicType === "expense")
      .reduce((sum, e) => sum + e.amount, 0);

    const operationalIncome = entries
      .filter((e) => e.economicType === "income")
      .reduce((sum, e) => sum + e.amount, 0);

    const ownerDraws = entries
      .filter((e) => e.equityType === "owner_draw")
      .reduce((sum, e) => sum + e.amount, 0);

    const ownerInjections = entries
      .filter((e) => e.equityType === "owner_injection")
      .reduce((sum, e) => sum + e.amount, 0);

    const totalOutflows = entries
      .filter(
        (e) =>
          e.movementType === "outflow" ||
          (e.movementType === "internal" && args.potId === e.fromPotId)
      )
      .reduce((sum, e) => sum + e.amount, 0);

    const totalInflows = entries
      .filter(
        (e) =>
          e.movementType === "inflow" ||
          (e.movementType === "internal" && args.potId === e.toPotId)
      )
      .reduce((sum, e) => sum + e.amount, 0);

    const unmatchedBankLines = await ctx.db
      .query("bankLines")
      .withIndex("by_match_status", (q) => q.eq("matchStatus", "unmatched"))
      .collect();

    return {
      entries: {
        total: entries.length,
        unverified,
        matched,
        disputed,
      },
      operational: {
        expenses: operationalExpenses,
        income: operationalIncome,
      },
      equity: {
        ownerDraws,
        ownerInjections,
      },
      cashFlow: {
        totalOutflows,
        totalInflows,
      },
      bankLines: {
        unmatched: unmatchedBankLines.length,
      },
    };
  },
});
