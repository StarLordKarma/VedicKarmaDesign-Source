import { boolean, check, decimal, index, int, mysqlEnum, mysqlTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";

export const httpMetricBatches=mysqlTable('http_metric_batches',{
 id:varchar('id',{length:64}).primaryKey(),category:varchar('category',{length:20}).notNull(),requests:int('requests').notNull(),errors:int('errors').notNull(),totalMs:int('totalMs').notNull(),maxMs:int('maxMs').notNull(),day:timestamp('day').notNull(),recordedAt:timestamp('recordedAt').defaultNow().notNull(),
},t=>({dayIdx:index('http_metric_day_idx').on(t.day)}));

export const audienceEvents = mysqlTable('audience_events', {
  id: int('id').autoincrement().primaryKey(),
  eventId: varchar('eventId',{length:36}).notNull(),
  visitorKey: varchar('visitorKey',{length:64}).notNull(),
  sessionKey: varchar('sessionKey',{length:64}).notNull(),
  event: varchar('event',{length:24}).notNull(),
  section: varchar('section',{length:12}).notNull(),
  product: varchar('product',{length:20}).notNull(),
  locale: varchar('locale',{length:2}).notNull(),
  device: varchar('device',{length:8}).notNull(),
  source: varchar('source',{length:64}).notNull(),
  medium: varchar('medium',{length:64}).notNull(),
  campaign: varchar('campaign',{length:64}).notNull(),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
},t=>({eventUnique:uniqueIndex('audience_event_unique').on(t.eventId),dateIdx:index('audience_date_idx').on(t.createdAt),visitorIdx:index('audience_visitor_idx').on(t.visitorKey,t.createdAt),sessionIdx:index('audience_session_idx').on(t.sessionKey,t.createdAt)}));

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const bookingRequests = mysqlTable("booking_requests", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  birthDate: varchar("birthDate", { length: 10 }).notNull(),
  birthTime: varchar("birthTime", { length: 5 }).notNull(),
  birthCity: varchar("birthCity", { length: 160 }).notNull(),
  birthCountry: varchar("birthCountry", { length: 160 }).notNull(),
  language: varchar("language", { length: 32 }).notNull(),
  addon: int("addon").default(0).notNull(),
  packageCode: varchar("packageCode", { length: 64 }).default("basic").notNull(),
  packageVersion: int("packageVersion").default(1).notNull(),
  priceSnapshotJson: text("priceSnapshotJson"),
  totalUsd: decimal("totalUsd", { precision: 12, scale: 2, mode: "number" }).notNull(),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  interest: text("interest"),
  privacyConsentVersion: varchar("privacyConsentVersion", { length: 64 }),
  privacyConsentLocale: varchar("privacyConsentLocale", { length: 8 }),
  privacyConsentAt: timestamp("privacyConsentAt"),
  paymentId: varchar("paymentId", { length: 128 }),
  paymentUrl: text("paymentUrl"),
  paymentStatus: varchar("paymentStatus", { length: 32 }).default("waiting"),
  status: mysqlEnum("status", ["new", "in_progress", "completed", "cancelled"]).default("new").notNull(),
  adminNote: text("adminNote"),
  statusUpdatedAt: timestamp("statusUpdatedAt"),
  statusUpdatedBy: varchar("statusUpdatedBy", { length: 64 }),
  natalPdfKey: varchar("natalPdfKey", { length: 512 }),
  natalPdfUrl: text("natalPdfUrl"),
  natalPdfName: varchar("natalPdfName", { length: 255 }),
  natalPdfUploadedAt: timestamp("natalPdfUploadedAt"),
  natalPdfUploadedBy: varchar("natalPdfUploadedBy", { length: 64 }),
  deliveryStatus: varchar("deliveryStatus", { length: 32 }).default("not_sent").notNull(),
  deliveryError: text("deliveryError"),
  deliveredAt: timestamp("deliveredAt"),
  deliveredBy: varchar("deliveredBy", { length: 64 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
},table=>({paymentIdentityIdx:index("booking_requests_payment_identity_idx").on(table.paymentId)}));

export type BookingRequest = typeof bookingRequests.$inferSelect;
export type InsertBookingRequest = typeof bookingRequests.$inferInsert;

export const clientChangeHistory = mysqlTable("client_change_history", {
  id: int("id").autoincrement().primaryKey(),
  bookingId: int("bookingId").notNull(),
  changedBy: varchar("changedBy", { length: 64 }).notNull(),
  changedAt: timestamp("changedAt").defaultNow().notNull(),
  changes: text("changes").notNull(),
});

export type ClientChangeHistory = typeof clientChangeHistory.$inferSelect;

export const servicePricing = mysqlTable("service_pricing", {
  id: int("id").primaryKey(),
  basicUsd: decimal("basicUsd", { precision: 12, scale: 2, mode: "number" }).notNull(),
  numerologyAddonUsd: decimal("numerologyAddonUsd", { precision: 12, scale: 2, mode: "number" }).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  updatedBy: varchar("updatedBy", { length: 64 }).notNull(),
});

export type ServicePricing = typeof servicePricing.$inferSelect;
export type InsertServicePricing = typeof servicePricing.$inferInsert;

export const servicePricingCurrencies = mysqlTable("service_pricing_currencies", {
  currency: varchar("currency", { length: 3 }).primaryKey(),
  basicAmount: decimal("basicAmount", { precision: 12, scale: 2, mode: "number" }).notNull(),
  numerologyAddonAmount: decimal("numerologyAddonAmount", { precision: 12, scale: 2, mode: "number" }).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  updatedBy: varchar("updatedBy", { length: 64 }).notNull(),
});

export type ServicePricingCurrency = typeof servicePricingCurrencies.$inferSelect;
export type InsertServicePricingCurrency = typeof servicePricingCurrencies.$inferInsert;

export const servicePricingHistory = mysqlTable("service_pricing_history", {
  id: int("id").autoincrement().primaryKey(),
  currency: varchar("currency", { length: 3 }).notNull(),
  oldBasicAmount: decimal("oldBasicAmount", { precision: 12, scale: 2, mode: "number" }).notNull(),
  oldNumerologyAddonAmount: decimal("oldNumerologyAddonAmount", { precision: 12, scale: 2, mode: "number" }).notNull(),
  newBasicAmount: decimal("newBasicAmount", { precision: 12, scale: 2, mode: "number" }).notNull(),
  newNumerologyAddonAmount: decimal("newNumerologyAddonAmount", { precision: 12, scale: 2, mode: "number" }).notNull(),
  changedAt: timestamp("changedAt").defaultNow().notNull(),
  changedBy: varchar("changedBy", { length: 64 }).notNull(),
});

export type ServicePricingHistory = typeof servicePricingHistory.$inferSelect;
export type InsertServicePricingHistory = typeof servicePricingHistory.$inferInsert;

export const servicePackages = mysqlTable("service_packages", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 64 }).notNull(),
  version: int("version").notNull(),
  packageType: mysqlEnum("packageType", ["basic", "basic_plus"]).notNull(),
  nameEn: varchar("nameEn", { length: 160 }).notNull(),
  nameRu: varchar("nameRu", { length: 160 }).notNull(),
  nameDe: varchar("nameDe", { length: 160 }).notNull(),
  nameEs: varchar("nameEs", { length: 160 }).notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }).notNull(),
}, (table) => ({ codeVersionUnique: uniqueIndex("service_packages_code_version_unique").on(table.code, table.version), activeCodeIdx: index("service_packages_active_code_idx").on(table.active, table.code) }));

export type ServicePackage = typeof servicePackages.$inferSelect;
export type InsertServicePackage = typeof servicePackages.$inferInsert;

export const smokeTestRuns = mysqlTable("smoke_test_runs", {
  id: int("id").autoincrement().primaryKey(),
  runId: varchar("runId", { length: 128 }).notNull().unique(),
  status: mysqlEnum("status", ["running", "succeeded", "failed"]).notNull(),
  result: text("result"),
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  finishedAt: timestamp("finishedAt"),
  durationMs: int("durationMs"),
});

export type SmokeTestRun = typeof smokeTestRuns.$inferSelect;
export type InsertSmokeTestRun = typeof smokeTestRuns.$inferInsert;

export const paymentTestLabRuns = mysqlTable("payment_test_lab_runs", {
  id: int("id").autoincrement().primaryKey(),
  runId: varchar("runId", { length: 128 }).notNull().unique(),
  actorId: varchar("actorId", { length: 64 }).notNull(),
  paymentStatus: varchar("paymentStatus", { length: 32 }).notNull(),
  status: mysqlEnum("status", ["running", "succeeded", "failed"]).notNull(),
  bookingId: int("bookingId"),
  errorCode: varchar("errorCode", { length: 64 }),
  errorMessage: varchar("errorMessage", { length: 500 }),
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  finishedAt: timestamp("finishedAt"),
  durationMs: int("durationMs"),
}, (table) => ({ statusStartedIdx: index("payment_test_lab_runs_status_started_idx").on(table.status, table.startedAt), actorStartedIdx: index("payment_test_lab_runs_actor_started_idx").on(table.actorId, table.startedAt) }));

export type PaymentTestLabRun = typeof paymentTestLabRuns.$inferSelect;

export const paymentTestLabRetentionSettings = mysqlTable("payment_test_lab_retention_settings", {
  id: int("id").primaryKey(),
  retentionDays: int("retentionDays").notNull().default(90),
  notificationLocale: varchar("notificationLocale", { length: 8 }).notNull().default("en"),
  updatedBy: varchar("updatedBy", { length: 64 }).notNull().default("system"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastCleanupAt: timestamp("lastCleanupAt"),
  lastCleanupDeleted: int("lastCleanupDeleted"),
});

export const paymentTestLabRetentionChanges = mysqlTable("payment_test_lab_retention_changes", {
  id: int("id").autoincrement().primaryKey(),
  oldRetentionDays: int("oldRetentionDays").notNull(),
  newRetentionDays: int("newRetentionDays").notNull(),
  changedBy: varchar("changedBy", { length: 64 }).notNull(),
  changedAt: timestamp("changedAt").defaultNow().notNull(),
});

export const paymentTestLabCleanupHistory = mysqlTable("payment_test_lab_cleanup_history", {
  id: int("id").autoincrement().primaryKey(),
  triggeredBy: varchar("triggeredBy", { length: 64 }).notNull(),
  retentionDays: int("retentionDays").notNull(),
  deletedCount: int("deletedCount").notNull(),
  cutoff: timestamp("cutoff").notNull(),
  completedAt: timestamp("completedAt").defaultNow().notNull(),
}, (table) => ({
  completedAtIdx: index("payment_test_lab_cleanup_history_completed_idx").on(table.completedAt),
  triggeredByCompletedIdx: index("payment_test_lab_cleanup_history_actor_completed_idx").on(table.triggeredBy, table.completedAt),
}));

export const receiptFiles = mysqlTable("receipt_files", {
  id: int("id").autoincrement().primaryKey(),
  storageKey: varchar("storageKey", { length: 512 }).notNull().unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
});

export type ReceiptFile = typeof receiptFiles.$inferSelect;
export type InsertReceiptFile = typeof receiptFiles.$inferInsert;

export const receiptRetentionSettings = mysqlTable("receipt_retention_settings", {
  id: int("id").primaryKey(),
  retentionHours: int("retentionHours").notNull().default(48),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  updatedBy: varchar("updatedBy", { length: 64 }).notNull(),
});

export type ReceiptRetentionSettings = typeof receiptRetentionSettings.$inferSelect;
export type InsertReceiptRetentionSettings = typeof receiptRetentionSettings.$inferInsert;

export const reportStudioProcessingSettings = mysqlTable("report_studio_processing_settings", {
  id: int("id").primaryKey(),
  autoProcessEnabled: boolean("autoProcessEnabled").notNull().default(false),
  aiModel: varchar("aiModel", { length: 64 }).notNull().default("gpt-5-mini"),
  maxTokens: int("maxTokens").notNull().default(5000),
  maxSections: int("maxSections").notNull().default(6),
  maxParagraphChars: int("maxParagraphChars").notNull().default(1800),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  updatedBy: varchar("updatedBy", { length: 64 }).notNull(),
});

export type ReportStudioProcessingSettings = typeof reportStudioProcessingSettings.$inferSelect;
export type InsertReportStudioProcessingSettings = typeof reportStudioProcessingSettings.$inferInsert;

export const receiptEmailAttempts = mysqlTable("receipt_email_attempts", {
  id: int("id").autoincrement().primaryKey(),
  recipientEmail: varchar("recipientEmail", { length: 320 }).notNull(),
  storageKey: varchar("storageKey", { length: 512 }).notNull(),
  language: varchar("language", { length: 32 }).notNull(),
  status: mysqlEnum("status", ["sending", "sent", "failed"]).notNull(),
  providerId: varchar("providerId", { length: 128 }),
  error: text("error"),
  requestedAt: timestamp("requestedAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
}, (table) => ({ recipientRequestedAtIdx: index("receipt_email_attempts_recipient_requested_at_idx").on(table.recipientEmail, table.requestedAt), statusRequestedAtIdx: index("receipt_email_attempts_status_requested_at_idx").on(table.status, table.requestedAt) }));

export type ReceiptEmailAttempt = typeof receiptEmailAttempts.$inferSelect;
export type InsertReceiptEmailAttempt = typeof receiptEmailAttempts.$inferInsert;

export const receiptEmailFailureAlerts = mysqlTable("receipt_email_failure_alerts", {
  id: int("id").autoincrement().primaryKey(),
  recipientEmail: varchar("recipientEmail", { length: 320 }).notNull(),
  failureCount: int("failureCount").notNull(),
  alertedAt: timestamp("alertedAt").defaultNow().notNull(),
}, (table) => ({ recipientAlertedAtIdx: index("receipt_email_failure_alerts_recipient_alerted_at_idx").on(table.recipientEmail, table.alertedAt) }));

export type ReceiptEmailFailureAlert = typeof receiptEmailFailureAlerts.$inferSelect;
export type InsertReceiptEmailFailureAlert = typeof receiptEmailFailureAlerts.$inferInsert;

export const reportJobs = mysqlTable("report_jobs", {
  id: int("id").autoincrement().primaryKey(),
  bookingId: int("bookingId").notNull(),
  reportVersion: int("reportVersion").notNull().default(1),
  packageType: mysqlEnum("packageType", ["basic", "basic_plus"]).notNull(),
  language: varchar("language", { length: 8 }).notNull(),
  status: mysqlEnum("status", ["waiting_payment", "paid", "queued", "calculating", "calculated", "narrative_draft", "rendering", "draft_ready", "needs_review", "approved", "sending", "sent", "rejected", "calculation_failed", "render_failed", "delivery_failed"]).notNull().default("waiting_payment"),
  testJob: boolean("testJob").notNull().default(false),
  idempotencyKey: varchar("idempotencyKey", { length: 160 }).notNull(),
  inputHash: varchar("inputHash", { length: 71 }).notNull(),
  factsHash: varchar("factsHash", { length: 71 }),
  attemptCount: int("attemptCount").notNull().default(0),
  lastErrorCode: varchar("lastErrorCode", { length: 64 }),
  lastErrorMessage: varchar("lastErrorMessage", { length: 1000 }),
  queuedAt: timestamp("queuedAt"),
  startedAt: timestamp("startedAt"),
  finishedAt: timestamp("finishedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  idempotencyKeyUnique: uniqueIndex("report_jobs_idempotency_key_unique").on(table.idempotencyKey),
  bookingVersionIdx: index("report_jobs_booking_version_idx").on(table.bookingId, table.reportVersion),
  statusCreatedIdx: index("report_jobs_status_created_idx").on(table.status, table.createdAt),
  languageStatusIdx: index("report_jobs_language_status_idx").on(table.language, table.status),
}));

export type ReportJob = typeof reportJobs.$inferSelect;
export type InsertReportJob = typeof reportJobs.$inferInsert;

export const calculationSnapshots = mysqlTable("calculation_snapshots", {
  id: int("id").autoincrement().primaryKey(),
  reportJobId: int("reportJobId").notNull(),
  birthDateLocal: varchar("birthDateLocal", { length: 10 }).notNull(),
  birthTimeLocal: varchar("birthTimeLocal", { length: 5 }).notNull(),
  birthCity: varchar("birthCity", { length: 160 }).notNull(),
  birthCountry: varchar("birthCountry", { length: 160 }).notNull(),
  latitude: text("latitude").notNull(),
  longitude: text("longitude").notNull(),
  timezone: varchar("timezone", { length: 64 }).notNull(),
  birthInstantUtc: timestamp("birthInstantUtc").notNull(),
  chartSettingsJson: text("chartSettingsJson").notNull(),
  qualityFlagsJson: text("qualityFlagsJson").notNull(),
  inputHash: varchar("inputHash", { length: 71 }).notNull(),
  confirmedAt: timestamp("confirmedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  reportJobUnique: uniqueIndex("calculation_snapshots_report_job_unique").on(table.reportJobId),
  inputHashIdx: index("calculation_snapshots_input_hash_idx").on(table.inputHash),
}));

export type CalculationSnapshot = typeof calculationSnapshots.$inferSelect;
export type InsertCalculationSnapshot = typeof calculationSnapshots.$inferInsert;

export const calculationResults = mysqlTable("calculation_results", {
  id: int("id").autoincrement().primaryKey(),
  reportJobId: int("reportJobId").notNull(),
  schemaVersion: varchar("schemaVersion", { length: 32 }).notNull(),
  engineName: varchar("engineName", { length: 100 }).notNull(),
  engineVersion: varchar("engineVersion", { length: 64 }).notNull(),
  ephemerisVersion: varchar("ephemerisVersion", { length: 64 }).notNull(),
  factsJson: text("factsJson").notNull(),
  factsHash: varchar("factsHash", { length: 71 }).notNull(),
  validationStatus: mysqlEnum("validationStatus", ["pending", "valid", "invalid"]).notNull().default("pending"),
  validationErrorsJson: text("validationErrorsJson"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  reportJobUnique: uniqueIndex("calculation_results_report_job_unique").on(table.reportJobId),
  factsHashIdx: index("calculation_results_facts_hash_idx").on(table.factsHash),
}));

export type CalculationResult = typeof calculationResults.$inferSelect;
export type InsertCalculationResult = typeof calculationResults.$inferInsert;

export const narrativeDrafts = mysqlTable("narrative_drafts", {
  id: int("id").autoincrement().primaryKey(),
  reportJobId: int("reportJobId").notNull(),
  locale: varchar("locale", { length: 8 }).notNull(),
  modelName: varchar("modelName", { length: 100 }).notNull(),
  modelVersion: varchar("modelVersion", { length: 100 }).notNull(),
  promptVersion: varchar("promptVersion", { length: 64 }).notNull(),
  narrativeJson: text("narrativeJson").notNull(),
  validationStatus: mysqlEnum("validationStatus", ["pending", "valid", "invalid", "needs_edit"]).notNull().default("pending"),
  validationErrorsJson: text("validationErrorsJson"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }).notNull().default("system"),
}, (table) => ({
  reportJobCreatedIdx: index("narrative_drafts_report_job_created_idx").on(table.reportJobId, table.createdAt),
}));

export type NarrativeDraft = typeof narrativeDrafts.$inferSelect;
export type InsertNarrativeDraft = typeof narrativeDrafts.$inferInsert;

export const reportVersions = mysqlTable("report_versions", {
  id: int("id").autoincrement().primaryKey(),
  reportJobId: int("reportJobId").notNull(),
  versionNumber: int("versionNumber").notNull(),
  templateVersion: varchar("templateVersion", { length: 64 }).notNull(),
  locale: varchar("locale", { length: 8 }).notNull(),
  pdfStorageKey: varchar("pdfStorageKey", { length: 512 }),
  pdfSha256: varchar("pdfSha256", { length: 64 }),
  status: mysqlEnum("status", ["draft", "needs_review", "approved", "superseded", "sent", "rejected"]).notNull().default("draft"),
  editorSummary: varchar("editorSummary", { length: 1000 }),
  approvedAt: timestamp("approvedAt"),
  approvedBy: varchar("approvedBy", { length: 64 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  jobVersionUnique: uniqueIndex("report_versions_job_version_unique").on(table.reportJobId, table.versionNumber),
  statusCreatedIdx: index("report_versions_status_created_idx").on(table.status, table.createdAt),
  pdfHashIdx: index("report_versions_pdf_hash_idx").on(table.pdfSha256),
}));

export type ReportVersion = typeof reportVersions.$inferSelect;
export type InsertReportVersion = typeof reportVersions.$inferInsert;

export const reportSections = mysqlTable("report_sections", {
  id: int("id").autoincrement().primaryKey(),
  reportVersionId: int("reportVersionId").notNull(),
  sectionKey: varchar("sectionKey", { length: 100 }).notNull(),
  sortOrder: int("sortOrder").notNull(),
  sourceFactsJson: text("sourceFactsJson").notNull(),
  draftText: text("draftText").notNull(),
  approvedText: text("approvedText"),
  editedBy: varchar("editedBy", { length: 64 }),
  editedAt: timestamp("editedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  versionSectionUnique: uniqueIndex("report_sections_version_section_unique").on(table.reportVersionId, table.sectionKey),
  versionSortIdx: index("report_sections_version_sort_idx").on(table.reportVersionId, table.sortOrder),
}));

export type ReportSection = typeof reportSections.$inferSelect;
export type InsertReportSection = typeof reportSections.$inferInsert;

export const reportDeliveryAttempts = mysqlTable("report_delivery_attempts", {
  id: int("id").autoincrement().primaryKey(),
  reportVersionId: int("reportVersionId").notNull(),
  recipientEmail: varchar("recipientEmail", { length: 320 }).notNull(),
  status: mysqlEnum("status", ["queued", "sending", "sent", "failed", "cancelled"]).notNull().default("queued"),
  provider: varchar("provider", { length: 40 }).notNull().default("resend"),
  providerMessageId: varchar("providerMessageId", { length: 160 }),
  idempotencyKey: varchar("idempotencyKey", { length: 180 }).notNull(),
  errorCode: varchar("errorCode", { length: 64 }),
  errorMessage: varchar("errorMessage", { length: 1000 }),
  requestedBy: varchar("requestedBy", { length: 64 }).notNull(),
  requestedAt: timestamp("requestedAt").defaultNow().notNull(),
  startedAt: timestamp("startedAt"),
  completedAt: timestamp("completedAt"),
}, (table) => ({
  idempotencyKeyUnique: uniqueIndex("report_delivery_attempts_idempotency_key_unique").on(table.idempotencyKey),
  versionRequestedIdx: index("report_delivery_attempts_version_requested_idx").on(table.reportVersionId, table.requestedAt),
  statusRequestedIdx: index("report_delivery_attempts_status_requested_idx").on(table.status, table.requestedAt),
}));

export type ReportDeliveryAttempt = typeof reportDeliveryAttempts.$inferSelect;
export type InsertReportDeliveryAttempt = typeof reportDeliveryAttempts.$inferInsert;

export const reportAuditEvents = mysqlTable("report_audit_events", {
  id: int("id").autoincrement().primaryKey(),
  reportJobId: int("reportJobId").notNull(),
  eventType: varchar("eventType", { length: 80 }).notNull(),
  actorType: mysqlEnum("actorType", ["system", "owner", "client"]).notNull(),
  actorId: varchar("actorId", { length: 64 }),
  fromStatus: varchar("fromStatus", { length: 40 }),
  toStatus: varchar("toStatus", { length: 40 }),
  metadataJson: text("metadataJson"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  jobCreatedIdx: index("report_audit_events_job_created_idx").on(table.reportJobId, table.createdAt),
  typeCreatedIdx: index("report_audit_events_type_created_idx").on(table.eventType, table.createdAt),
}));

export type ReportAuditEvent = typeof reportAuditEvents.$inferSelect;
export type InsertReportAuditEvent = typeof reportAuditEvents.$inferInsert;

export const clientAccessTokens = mysqlTable("client_access_tokens", {
  id: int("id").autoincrement().primaryKey(),
  bookingId: int("bookingId").notNull(),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  revokedAt: timestamp("revokedAt"),
  lastAccessedAt: timestamp("lastAccessedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }).notNull(),
}, (table) => ({
  bookingCreatedIdx: index("client_access_tokens_booking_created_idx").on(table.bookingId, table.createdAt),
  expiryRevokedIdx: index("client_access_tokens_expiry_revoked_idx").on(table.expiresAt, table.revokedAt),
}));

export type ClientAccessToken = typeof clientAccessTokens.$inferSelect;
export type InsertClientAccessToken = typeof clientAccessTokens.$inferInsert;

export const slaSettings = mysqlTable("sla_settings", {
  id: int("id").primaryKey(),
  enabled: boolean("enabled").notNull().default(true),
  preparationHours: int("preparationHours").notNull().default(48),
  deliveryHours: int("deliveryHours").notNull().default(24),
  alertCooldownMinutes: int("alertCooldownMinutes").notNull().default(60),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  updatedBy: varchar("updatedBy", { length: 64 }).notNull(),
});

export type SlaSettings = typeof slaSettings.$inferSelect;
export type InsertSlaSettings = typeof slaSettings.$inferInsert;

export const operationalAlerts = mysqlTable("operational_alerts", {
  id: int("id").autoincrement().primaryKey(),
  alertType: varchar("alertType", { length: 64 }).notNull(),
  fingerprint: varchar("fingerprint", { length: 160 }).notNull(),
  severity: mysqlEnum("severity", ["warning", "critical"]).notNull().default("warning"),
  status: mysqlEnum("status", ["open", "resolved"]).notNull().default("open"),
  count: int("count").notNull().default(1),
  summary: varchar("summary", { length: 500 }).notNull(),
  firstSeenAt: timestamp("firstSeenAt").defaultNow().notNull(),
  lastSeenAt: timestamp("lastSeenAt").defaultNow().notNull(),
  lastNotifiedAt: timestamp("lastNotifiedAt"),
  resolvedAt: timestamp("resolvedAt"),
  metadataJson: text("metadataJson"),
}, (table) => ({
  fingerprintUnique: uniqueIndex("operational_alerts_fingerprint_unique").on(table.fingerprint),
  statusLastSeenIdx: index("operational_alerts_status_last_seen_idx").on(table.status, table.lastSeenAt),
}));

export type OperationalAlert = typeof operationalAlerts.$inferSelect;
export type InsertOperationalAlert = typeof operationalAlerts.$inferInsert;

export const slaEvaluationRuns = mysqlTable("sla_evaluation_runs", {
  id: int("id").autoincrement().primaryKey(),
  trigger: mysqlEnum("trigger", ["heartbeat", "manual"]).notNull(),
  status: mysqlEnum("status", ["succeeded", "disabled", "failed"]).notNull(),
  evaluatedAt: timestamp("evaluatedAt").defaultNow().notNull(),
  durationMs: int("durationMs").notNull().default(0),
  jobsEvaluated: int("jobsEvaluated").notNull().default(0),
  preparationViolations: int("preparationViolations").notNull().default(0),
  deliveryViolations: int("deliveryViolations").notNull().default(0),
  alertsCreated: int("alertsCreated").notNull().default(0),
  notificationsSent: int("notificationsSent").notNull().default(0),
  errorCode: varchar("errorCode", { length: 120 }),
  actor: varchar("actor", { length: 64 }).notNull().default("system"),
}, (table) => ({
  evaluatedAtIdx: index("sla_evaluation_runs_evaluated_at_idx").on(table.evaluatedAt),
  statusEvaluatedAtIdx: index("sla_evaluation_runs_status_evaluated_at_idx").on(table.status, table.evaluatedAt),
}));

export const slaEmailAllowlist = mysqlTable("sla_email_allowlist", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull(),
  label: varchar("label", { length: 120 }),
  enabled: boolean("enabled").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }).notNull(),
  updatedBy: varchar("updatedBy", { length: 64 }).notNull(),
}, (table) => ({ emailUnique: uniqueIndex("sla_email_allowlist_email_unique").on(table.email), enabledEmailIdx: index("sla_email_allowlist_enabled_email_idx").on(table.enabled, table.email) }));

export type SlaEmailAllowlistEntry = typeof slaEmailAllowlist.$inferSelect;
export type InsertSlaEmailAllowlistEntry = typeof slaEmailAllowlist.$inferInsert;

export type SlaEvaluationRun = typeof slaEvaluationRuns.$inferSelect;
export type InsertSlaEvaluationRun = typeof slaEvaluationRuns.$inferInsert;

// One verified payer/network selection for each direct checkout. No private keys.
export const directPaymentBindings = mysqlTable("direct_payment_bindings", {
  bookingId: int("bookingId").primaryKey(),
  intentId: varchar("intentId", { length: 64 }).notNull(),
  network: varchar("network", { length: 24 }).notNull(),
  payer: varchar("payer", { length: 64 }).notNull(),
  nonceHash: varchar("nonceHash", { length: 64 }).notNull(),
  statusToken: varchar("statusToken", { length: 64 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ intentUnique: uniqueIndex("direct_payment_binding_intent_unique").on(table.intentId) }));

// Full refunds only. Transaction snapshots are immutable after owner approval.
export const paymentRefunds = mysqlTable("payment_refunds", {
  id: int("id").autoincrement().primaryKey(),
  bookingId: int("bookingId").notNull(),
  status: varchar("status", { length: 24 }).notNull().default("requested"),
  reason: varchar("reason", { length: 1000 }).notNull(),
  decisionNote: varchar("decisionNote", { length: 1000 }),
  network: varchar("network", { length: 24 }),
  amount: varchar("amount", { length: 40 }),
  recipient: varchar("recipient", { length: 64 }),
  merchant: varchar("merchant", { length: 64 }),
  intentJson: text("intentJson"),
  preparedTransactionJson: text("preparedTransactionJson"),
  transactionHash: varchar("transactionHash", { length: 128 }),
  lastCheckError: varchar("lastCheckError", { length: 500 }),
  approvedBy: varchar("approvedBy", { length: 64 }),
  approvedAt: timestamp("approvedAt"),
  submittedAt: timestamp("submittedAt"),
  confirmedAt: timestamp("confirmedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ bookingUnique: uniqueIndex("payment_refund_booking_unique").on(table.bookingId), txUnique: uniqueIndex("payment_refund_tx_unique").on(table.network, table.transactionHash) }));

// One independently verified blockchain transaction may fund only one order.
export const verifiedPaymentClaims = mysqlTable('verified_payment_claims', {
  id: int('id').autoincrement().primaryKey(),
  paymentId: varchar('paymentId',{length:128}).notNull(),
  bookingId: int('bookingId'),
  shopOrderId: varchar('shopOrderId',{length:36}),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
},table=>({
  paymentUnique:uniqueIndex('verified_payment_claims_payment_unique').on(table.paymentId),
  bookingIdx:index('verified_payment_claims_booking_idx').on(table.bookingId),
  shopIdx:index('verified_payment_claims_shop_idx').on(table.shopOrderId),
  oneSubject:check('verified_payment_claims_one_subject',sql`(${table.bookingId} IS NOT NULL AND ${table.shopOrderId} IS NULL) OR (${table.bookingId} IS NULL AND ${table.shopOrderId} IS NOT NULL)`),
}));

/** Digital goods have their own orders; they never enter natal-report generation. */
export const shopOrders = mysqlTable('shop_orders', {
  id: varchar('id',{length:36}).primaryKey(),
  requestKey: varchar('requestKey',{length:64}).notNull(),
  sku: varchar('sku',{length:96}).notNull(),
  edition: varchar('edition',{length:40}).notNull(),
  format: mysqlEnum('format',['audio','pdf','ebook','journal','calendar','bundle']).notNull(),
  locale: varchar('locale',{length:2}).notNull(),
  contentLocale: varchar('contentLocale',{length:2}).notNull(),
  buyerEmail: varchar('buyerEmail',{length:320}).notNull(),
  priceCents: int('priceCents').notNull(),
  currency: varchar('currency',{length:3}).notNull(),
  assetManifestJson: text('assetManifestJson').notNull(),
  termsSnapshotJson: text('termsSnapshotJson').notNull(),
  identityHash: varchar('identityHash',{length:64}).notNull(),
  orderTokenHash: varchar('orderTokenHash',{length:64}).notNull(),
  state: mysqlEnum('state',['preparing','waiting','paid','manual_review','failed','expired','revoked','refunded']).notNull().default('preparing'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().onUpdateNow().notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
},t=>({requestUnique:uniqueIndex('shop_order_request_unique').on(t.requestKey),tokenUnique:uniqueIndex('shop_order_token_unique').on(t.orderTokenHash)}));

export const shopPayments = mysqlTable('shop_payments', {
  id: varchar('id',{length:36}).primaryKey(),
  orderId: varchar('orderId',{length:36}).notNull().references(()=>shopOrders.id),
  provider: mysqlEnum('provider',['direct','riskpay']).notNull(),
  method: mysqlEnum('method',['crypto','card','apple_pay','google_pay']).notNull(),
  providerReference: varchar('providerReference',{length:128}),
  invoiceUrl: text('invoiceUrl'),
  intentId: varchar('intentId',{length:64}),
  intentJson: text('intentJson'),
  identityHash: varchar('identityHash',{length:64}).notNull(),
  state: mysqlEnum('state',['preparing','waiting','received_review','paid','manual_review','failed','expired','revoked','refunded']).notNull().default('preparing'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().onUpdateNow().notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
},t=>({orderUnique:uniqueIndex('shop_payment_order_unique').on(t.orderId),intentUnique:uniqueIndex('shop_payment_intent_unique').on(t.intentId)}));

export const shopWalletBindings = mysqlTable('shop_wallet_bindings', {
  paymentId: varchar('paymentId',{length:36}).primaryKey().references(()=>shopPayments.id),
  intentId: varchar('intentId',{length:64}).notNull(),
  network: varchar('network',{length:24}).notNull(),
  payer: varchar('payer',{length:128}).notNull(),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
},t=>({intentUnique:uniqueIndex('shop_wallet_intent_unique').on(t.intentId)}));

export const shopEntitlements = mysqlTable('shop_entitlements', {
  orderId: varchar('orderId',{length:36}).primaryKey().references(()=>shopOrders.id),
  tokenHash: varchar('tokenHash',{length:64}).notNull(),
  assetManifestJson: text('assetManifestJson').notNull(),
  state: mysqlEnum('state',['active','revoked']).notNull().default('active'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  revokedAt: timestamp('revokedAt'),
},t=>({tokenUnique:uniqueIndex('shop_entitlement_token_unique').on(t.tokenHash)}));

export const shopDeliveryOutbox = mysqlTable('shop_delivery_outbox', {
  orderId: varchar('orderId',{length:36}).primaryKey().references(()=>shopOrders.id),
  locale: varchar('locale',{length:2}).notNull(),
  recipient: varchar('recipient',{length:320}).notNull(),
  payloadJson: text('payloadJson').notNull(),
  idempotencyKey: varchar('idempotencyKey',{length:128}).notNull(),
  state: mysqlEnum('state',['pending','sending','accepted','failed','cancelled']).notNull().default('pending'),
  attempts: int('attempts').notNull().default(0),
  nextAttemptAt: timestamp('nextAttemptAt'),
  startedAt: timestamp('startedAt'),
  acceptedAt: timestamp('acceptedAt'),
  providerMessageId: varchar('providerMessageId',{length:256}),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().onUpdateNow().notNull(),
},t=>({idempotencyUnique:uniqueIndex('shop_delivery_key_unique').on(t.idempotencyKey),pending:index('shop_delivery_pending_idx').on(t.state,t.nextAttemptAt)}));

export const shopWebhookEvents = mysqlTable('shop_webhook_events', {
  id: varchar('id',{length:36}).primaryKey(),
  provider: varchar('provider',{length:24}).notNull(),
  eventId: varchar('eventId',{length:128}).notNull(),
  bodyHash: varchar('bodyHash',{length:64}).notNull(),
  orderId: varchar('orderId',{length:36}).notNull().references(()=>shopOrders.id),
  state: mysqlEnum('state',['verified','processed','rejected']).notNull(),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  processedAt: timestamp('processedAt'),
},t=>({eventUnique:uniqueIndex('shop_webhook_event_unique').on(t.provider,t.eventId)}));

export const orderMailFlows=mysqlTable('order_mail_flows',{
 bookingId:int('bookingId').primaryKey(),locale:varchar('locale',{length:2}).notNull(),product:varchar('product',{length:32}).notNull(),recipient:varchar('recipient',{length:320}).notNull(),identityHash:varchar('identityHash',{length:64}).notNull(),delaySeconds:int('delaySeconds').notNull(),acceptedAt:timestamp('acceptedAt').defaultNow().notNull(),ackState:varchar('ackState',{length:20}).notNull().default('pending'),ackPayload:text('ackPayload').notNull(),ackStartedAt:timestamp('ackStartedAt'),ackAcceptedAt:timestamp('ackAcceptedAt'),dueAt:timestamp('dueAt'),providerMessageId:varchar('providerMessageId',{length:256}),attempts:int('attempts').notNull().default(0),nextAttemptAt:timestamp('nextAttemptAt'),error:text('error'),updatedAt:timestamp('updatedAt').defaultNow().onUpdateNow().notNull()
},t=>({pending:index('order_mail_pending_idx').on(t.ackState,t.nextAttemptAt)}));
