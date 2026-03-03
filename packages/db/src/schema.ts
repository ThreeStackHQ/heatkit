import { pgTable, text, boolean, integer, bigint, decimal, timestamp, date, pgEnum, jsonb, index } from "drizzle-orm/pg-core"
import { createId } from "@paralleldrive/cuid2"
import { relations } from "drizzle-orm"

// Enums
export const planEnum = pgEnum("plan", ["free", "pro", "business"])
export const deviceEnum = pgEnum("device", ["mobile", "tablet", "desktop"])
export const eventTypeEnum = pgEnum("event_type", ["click", "move", "scroll", "rage_click"])
export const subscriptionStatusEnum = pgEnum("subscription_status", ["active", "canceled", "trialing", "past_due"])

// Users
export const users = pgTable("users", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  email: text("email").notNull().unique(),
  name: text("name"),
  passwordHash: text("password_hash").notNull(),
  digestOptOut: boolean("digest_opt_out").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
})

// Workspaces
export const workspaces = pgTable("workspaces", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
})

// Sites
export const sites = pgTable("sites", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  domain: text("domain").notNull(),
  apiKey: text("api_key").notNull().unique(),
  plan: planEnum("plan").notNull().default("free"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => ({
  apiKeyIdx: index("sites_api_key_idx").on(t.apiKey),
}))

// Sessions
export const sessions = pgTable("sessions", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  siteId: text("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
  visitorId: text("visitor_id").notNull(),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  durationMs: integer("duration_ms").default(0),
  pageCount: integer("page_count").notNull().default(1),
  isBounce: boolean("is_bounce").notNull().default(true),
  device: deviceEnum("device"),
  country: text("country"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => ({
  siteIdIdx: index("sessions_site_id_idx").on(t.siteId),
  startedAtIdx: index("sessions_started_at_idx").on(t.startedAt),
}))

// Heatmap Events
export const heatmapEvents = pgTable("heatmap_events", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  siteId: text("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
  sessionId: text("session_id").notNull(),
  eventType: eventTypeEnum("event_type").notNull(),
  x: integer("x").notNull(),
  y: integer("y").notNull(),
  pageUrl: text("page_url").notNull(),
  viewportW: integer("viewport_w").notNull(),
  viewportH: integer("viewport_h").notNull(),
  ts: bigint("ts", { mode: "number" }).notNull(),
}, (t) => ({
  siteIdIdx: index("heatmap_events_site_id_idx").on(t.siteId),
  pageUrlIdx: index("heatmap_events_page_url_idx").on(t.pageUrl),
  tsIdx: index("heatmap_events_ts_idx").on(t.ts),
}))

// Recording Chunks
export const recordingChunks = pgTable("recording_chunks", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  sessionId: text("session_id").notNull(),
  seq: integer("seq").notNull(),
  eventsJson: jsonb("events_json").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => ({
  sessionIdIdx: index("recording_chunks_session_id_idx").on(t.sessionId),
}))

// Page Stats (aggregated daily)
export const pageStats = pgTable("page_stats", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  siteId: text("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  date: date("date").notNull(),
  pageviews: integer("pageviews").notNull().default(0),
  uniqueVisitors: integer("unique_visitors").notNull().default(0),
  avgDurationMs: integer("avg_duration_ms").notNull().default(0),
  bounceRate: decimal("bounce_rate", { precision: 4, scale: 3 }).notNull().default("0"),
}, (t) => ({
  siteIdDateIdx: index("page_stats_site_id_date_idx").on(t.siteId, t.date),
}))

// Subscriptions
export const subscriptions = pgTable("subscriptions", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tier: planEnum("tier").notNull().default("free"),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  status: subscriptionStatusEnum("status").notNull().default("active"),
  currentPeriodEnd: timestamp("current_period_end"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => ({
  userIdIdx: index("subscriptions_user_id_idx").on(t.userId),
  stripeSubIdx: index("subscriptions_stripe_sub_id_idx").on(t.stripeSubscriptionId),
}))

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  workspace: one(workspaces, { fields: [users.id], references: [workspaces.userId] }),
  subscription: one(subscriptions, { fields: [users.id], references: [subscriptions.userId] }),
}))

export const workspacesRelations = relations(workspaces, ({ one, many }) => ({
  user: one(users, { fields: [workspaces.userId], references: [users.id] }),
  sites: many(sites),
}))

export const sitesRelations = relations(sites, ({ one, many }) => ({
  workspace: one(workspaces, { fields: [sites.workspaceId], references: [workspaces.id] }),
  sessions: many(sessions),
  heatmapEvents: many(heatmapEvents),
  pageStats: many(pageStats),
}))

export const sessionsRelations = relations(sessions, ({ one }) => ({
  site: one(sites, { fields: [sessions.siteId], references: [sites.id] }),
}))

export const heatmapEventsRelations = relations(heatmapEvents, ({ one }) => ({
  site: one(sites, { fields: [heatmapEvents.siteId], references: [sites.id] }),
}))

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  user: one(users, { fields: [subscriptions.userId], references: [users.id] }),
}))

// TypeScript Types
export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
export type Workspace = typeof workspaces.$inferSelect
export type NewWorkspace = typeof workspaces.$inferInsert
export type Site = typeof sites.$inferSelect
export type NewSite = typeof sites.$inferInsert
export type Session = typeof sessions.$inferSelect
export type NewSession = typeof sessions.$inferInsert
export type HeatmapEvent = typeof heatmapEvents.$inferSelect
export type NewHeatmapEvent = typeof heatmapEvents.$inferInsert
export type RecordingChunk = typeof recordingChunks.$inferSelect
export type NewRecordingChunk = typeof recordingChunks.$inferInsert
export type PageStat = typeof pageStats.$inferSelect
export type NewPageStat = typeof pageStats.$inferInsert
export type Subscription = typeof subscriptions.$inferSelect
export type NewSubscription = typeof subscriptions.$inferInsert
