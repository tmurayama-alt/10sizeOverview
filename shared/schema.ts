import { z } from "zod";

export const priorityEnum = z.enum(["High", "Medium", "Low"]);
export type Priority = z.infer<typeof priorityEnum>;

export const changeTypeEnum = z.enum(["NEW", "CHANGE", "LOST", "SAME", "NONE"]);
export type ChangeType = z.infer<typeof changeTypeEnum>;

export const fetchStatusEnum = z.enum(["pending", "success", "error"]);
export type FetchStatus = z.infer<typeof fetchStatusEnum>;

export const alertTypeEnum = z.enum(["NEW", "CHANGE", "LOST", "ERROR"]);
export type AlertType = z.infer<typeof alertTypeEnum>;

export const keywordSchema = z.object({
  id: z.number(),
  keyword: z.string(),
  priority: priorityEnum,
  locale: z.string().default("ja-JP"),
  location: z.string().default("Tokyo, Japan"),
  device: z.string().default("desktop"),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Keyword = z.infer<typeof keywordSchema>;

export const insertKeywordSchema = z.object({
  keyword: z.string().min(1, "キーワードを入力してください"),
  priority: priorityEnum.default("Medium"),
  locale: z.string().default("ja-JP"),
  location: z.string().default("Tokyo, Japan"),
  device: z.string().default("desktop"),
});

export type InsertKeyword = z.infer<typeof insertKeywordSchema>;

export const runSchema = z.object({
  id: z.number(),
  keywordId: z.number(),
  aiOverviewPresent: z.boolean(),
  aiOverviewText: z.string().nullable(),
  createdAt: z.string(),
});

export type Run = z.infer<typeof runSchema>;

export const citationSchema = z.object({
  id: z.number(),
  runId: z.number(),
  url: z.string(),
  urlCanonical: z.string().nullable(),
  domain: z.string(),
  title: z.string(),
  fetchStatus: fetchStatusEnum,
  fetchedAt: z.string().nullable(),
  contentMd: z.string().nullable(),
  contentHash: z.string().nullable(),
  contentChars: z.number().nullable(),
  errorMessage: z.string().nullable(),
});

export type Citation = z.infer<typeof citationSchema>;

export const settingsSchema = z.object({
  ownedDomains: z.array(z.string()),
  defaultLocale: z.string(),
  defaultLocation: z.string(),
  defaultDevice: z.string(),
});

export type Settings = z.infer<typeof settingsSchema>;

export const kpiSchema = z.object({
  keywordsTotal: z.number(),
  aiOverviewKeywords: z.number(),
  ownedCitedKeywords: z.number().nullable(),
  newAiOverview7d: z.number(),
  changedCitations7d: z.number(),
  errors7d: z.number(),
});

export type KPI = z.infer<typeof kpiSchema>;

export const alertSchema = z.object({
  type: alertTypeEnum,
  keywordId: z.number(),
  keyword: z.string(),
  detectedAt: z.string(),
  message: z.string(),
});

export type Alert = z.infer<typeof alertSchema>;

export const weeklySummarySchema = z.object({
  text: z.string(),
  highlights: z.array(z.string()),
});

export type WeeklySummary = z.infer<typeof weeklySummarySchema>;

export const dashboardSchema = z.object({
  kpi: kpiSchema,
  alerts: z.array(alertSchema),
  weeklySummary: weeklySummarySchema,
});

export type Dashboard = z.infer<typeof dashboardSchema>;

export const keywordListItemSchema = z.object({
  keywordId: z.number(),
  keyword: z.string(),
  priority: priorityEnum,
  aiOverview: z.boolean(),
  ownedCited: z.boolean().nullable(),
  citationsCount: z.number(),
  change: changeTypeEnum,
  lastCheckedAt: z.string().nullable(),
});

export type KeywordListItem = z.infer<typeof keywordListItemSchema>;

export const keywordsListSchema = z.object({
  items: z.array(keywordListItemSchema),
  total: z.number(),
  limit: z.number(),
  offset: z.number(),
});

export type KeywordsList = z.infer<typeof keywordsListSchema>;

export const diffSchema = z.object({
  aiOverview: changeTypeEnum,
  citationsAdded: z.number(),
  citationsRemoved: z.number(),
  domainsAdded: z.array(z.string()),
  domainsRemoved: z.array(z.string()),
});

export type Diff = z.infer<typeof diffSchema>;

export const todoItemSchema = z.object({
  type: z.string(),
  title: z.string(),
  description: z.string(),
});

export type TodoItem = z.infer<typeof todoItemSchema>;

export const keywordDetailSchema = z.object({
  keyword: keywordSchema,
  status: z.object({
    aiOverviewPresent: z.boolean(),
    ownedCited: z.boolean().nullable(),
    citationsCount: z.number(),
    lastCheckedAt: z.string().nullable(),
    diff: diffSchema.nullable(),
  }),
  aiOverview: z.object({
    text: z.string().nullable(),
    snippets: z.array(z.string()),
  }).nullable(),
  citations: z.array(z.object({
    citationId: z.number(),
    url: z.string(),
    domain: z.string(),
    title: z.string(),
    fetchStatus: fetchStatusEnum,
    preview: z.string().nullable(),
    fetchedAt: z.string().nullable(),
  })),
  todo: z.array(todoItemSchema),
});

export type KeywordDetail = z.infer<typeof keywordDetailSchema>;

export const citationDetailSchema = z.object({
  citationId: z.number(),
  url: z.string(),
  domain: z.string(),
  title: z.string(),
  fetchStatus: fetchStatusEnum,
  contentMd: z.string().nullable(),
  errorMessage: z.string().nullable(),
  fetchedAt: z.string().nullable(),
});

export type CitationDetail = z.infer<typeof citationDetailSchema>;

export const users = {} as any;
export const insertUserSchema = z.object({ username: z.string(), password: z.string() });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = { id: string; username: string; password: string };
