import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

export default defineSchema({
  ...authTables,

  pots: defineTable({
    name: v.string(),
    type: v.union(
      v.literal("branch"),
      v.literal("business"),
      v.literal("owner"),
      v.literal("cash_drawer"),
      v.literal("external")
    ),
    parentPotId: v.optional(v.id("pots")),
    isActive: v.boolean(),
    notes: v.optional(v.string()),
    createdBy: v.id("users"),
    createdAt: v.number(),
  })
    .index("by_type", ["type"])
    .index("by_parent", ["parentPotId"])
    .index("by_active", ["isActive"]),

  bankAccounts: defineTable({
    potId: v.id("pots"),
    bankName: v.string(),
    accountName: v.string(),
    lastFour: v.optional(v.string()),
    currency: v.string(),
    isActive: v.boolean(),
    createdBy: v.id("users"),
    createdAt: v.number(),
  }).index("by_pot", ["potId"]),

  logEntries: defineTable({
    isActive: v.boolean(),
    supersededById: v.optional(v.id("logEntries")),
    supersedes: v.optional(v.id("logEntries")),

    createdBy: v.id("users"),
    createdAt: v.number(),

    amount: v.number(),
    currency: v.string(),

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

    description: v.optional(v.string()),
    category: v.optional(v.string()),
    vendor: v.optional(v.string()),

    method: v.union(
      v.literal("cash"),
      v.literal("card"),
      v.literal("bank_transfer"),
      v.literal("digital_wallet"),
      v.literal("check"),
      v.literal("other")
    ),

    receiptFileId: v.optional(v.id("_storage")),
    notes: v.optional(v.string()),

    status: v.union(
      v.literal("unverified"),
      v.literal("matched"),
      v.literal("verified_no_bank"),
      v.literal("disputed")
    ),

    matchedBankLineId: v.optional(v.id("bankLines")),
    matchConfidence: v.optional(v.number()),
    matchedAt: v.optional(v.number()),
    matchedBy: v.optional(v.id("users")),
  })
    .index("by_from_pot", ["fromPotId"])
    .index("by_to_pot", ["toPotId"])
    .index("by_status", ["status"])
    .index("by_created", ["createdAt"])
    .index("by_movement_type", ["movementType"])
    .index("by_matched_bank_line", ["matchedBankLineId"])
    .index("by_active", ["isActive"]),

  bankStatements: defineTable({
    bankAccountId: v.id("bankAccounts"),
    fileId: v.id("_storage"),
    fileName: v.string(),
    fileHash: v.string(),
    periodStart: v.optional(v.number()),
    periodEnd: v.optional(v.number()),
    uploadedBy: v.id("users"),
    uploadedAt: v.number(),
    parseStatus: v.union(
      v.literal("pending"),
      v.literal("processing"),
      v.literal("completed"),
      v.literal("failed")
    ),
    parseError: v.optional(v.string()),
    lineCount: v.optional(v.number()),
  })
    .index("by_account", ["bankAccountId"])
    .index("by_status", ["parseStatus"])
    .index("by_hash", ["fileHash"]),

  bankLines: defineTable({
    bankStatementId: v.id("bankStatements"),
    bankAccountId: v.id("bankAccounts"),
    date: v.number(),
    amount: v.number(),
    description: v.string(),
    balance: v.optional(v.number()),
    reference: v.optional(v.string()),
    matchStatus: v.union(
      v.literal("unmatched"),
      v.literal("matched"),
      v.literal("ignored")
    ),
    matchedLogEntryId: v.optional(v.id("logEntries")),
    ignoredReason: v.optional(v.string()),
    importedAt: v.number(),
    lineNumber: v.number(),
  })
    .index("by_statement", ["bankStatementId"])
    .index("by_account", ["bankAccountId"])
    .index("by_date", ["date"])
    .index("by_match_status", ["matchStatus"])
    .index("by_matched_entry", ["matchedLogEntryId"]),

  categories: defineTable({
    name: v.string(),
    icon: v.optional(v.string()),
    color: v.optional(v.string()),
    isActive: v.boolean(),
    createdBy: v.id("users"),
  }).index("by_name", ["name"]),
});
