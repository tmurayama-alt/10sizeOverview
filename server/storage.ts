import { randomUUID } from "crypto";
import type {
  Keyword,
  InsertKeyword,
  Run,
  Citation,
  Settings,
  Dashboard,
  KPI,
  Alert,
  WeeklySummary,
  KeywordsList,
  KeywordListItem,
  KeywordDetail,
  CitationDetail,
  Diff,
  TodoItem,
  ChangeType,
} from "@shared/schema";

export interface IStorage {
  getDashboard(): Promise<Dashboard>;
  getKeywords(): Promise<KeywordsList>;
  getKeyword(id: number): Promise<Keyword | undefined>;
  createKeyword(keyword: InsertKeyword): Promise<number>;
  updateKeyword(id: number, update: Partial<InsertKeyword>): Promise<void>;
  deleteKeyword(id: number): Promise<void>;
  getKeywordDetail(id: number): Promise<KeywordDetail | undefined>;
  checkKeyword(id: number): Promise<void>;
  getCitation(id: number): Promise<CitationDetail | undefined>;
  getSettings(): Promise<Settings>;
  updateSettings(settings: Settings): Promise<void>;
}

export class MemStorage implements IStorage {
  private keywords: Map<number, Keyword> = new Map();
  private runs: Map<number, Run> = new Map();
  private citations: Map<number, Citation> = new Map();
  private settings: Settings = {
    ownedDomains: [],
    defaultLocale: "ja-JP",
    defaultLocation: "Tokyo, Japan",
    defaultDevice: "desktop",
  };
  private nextKeywordId = 1;
  private nextRunId = 1;
  private nextCitationId = 1;

  constructor() {
    this.seedDemoData();
  }

  private seedDemoData() {
    const demoKeywords: InsertKeyword[] = [
      { keyword: "生成AI 導入 手順", priority: "High", locale: "ja-JP", location: "Tokyo, Japan", device: "desktop" },
      { keyword: "RAG 評価 指標", priority: "High", locale: "ja-JP", location: "Tokyo, Japan", device: "desktop" },
      { keyword: "LLM ファインチューニング 方法", priority: "Medium", locale: "ja-JP", location: "Tokyo, Japan", device: "desktop" },
      { keyword: "ChatGPT ビジネス活用", priority: "Medium", locale: "ja-JP", location: "Tokyo, Japan", device: "desktop" },
      { keyword: "AI Overview 対策", priority: "High", locale: "ja-JP", location: "Tokyo, Japan", device: "desktop" },
      { keyword: "検索エンジン 最適化 AI", priority: "Low", locale: "ja-JP", location: "Tokyo, Japan", device: "desktop" },
    ];

    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);

    for (const kw of demoKeywords) {
      const id = this.nextKeywordId++;
      const keyword: Keyword = {
        id,
        keyword: kw.keyword,
        priority: kw.priority,
        locale: kw.locale || "ja-JP",
        location: kw.location || "Tokyo, Japan",
        device: kw.device || "desktop",
        createdAt: oneWeekAgo.toISOString(),
        updatedAt: now.toISOString(),
      };
      this.keywords.set(id, keyword);

      const hasAiOverview = id <= 4;
      const runId = this.nextRunId++;
      const run: Run = {
        id: runId,
        keywordId: id,
        aiOverviewPresent: hasAiOverview,
        aiOverviewText: hasAiOverview ? this.generateDemoAiOverviewText(kw.keyword) : null,
        createdAt: twoDaysAgo.toISOString(),
      };
      this.runs.set(runId, run);

      if (hasAiOverview) {
        const citationCount = Math.floor(Math.random() * 4) + 2;
        for (let i = 0; i < citationCount; i++) {
          const citationId = this.nextCitationId++;
          const domain = this.getRandomDomain(i);
          const citation: Citation = {
            id: citationId,
            runId: runId,
            url: `https://${domain}/article/${id}-${i}`,
            urlCanonical: `https://${domain}/article/${id}-${i}`,
            domain,
            title: this.generateDemoTitle(kw.keyword, i),
            fetchStatus: i === 0 ? "error" : "success",
            fetchedAt: twoDaysAgo.toISOString(),
            contentMd: i === 0 ? null : this.generateDemoContent(kw.keyword),
            contentHash: null,
            contentChars: i === 0 ? null : 5000,
            errorMessage: i === 0 ? "タイムアウト" : null,
          };
          this.citations.set(citationId, citation);
        }
      }
    }

    this.settings.ownedDomains = ["yourcompany.com", "blog.yourcompany.com"];
  }

  private generateDemoAiOverviewText(keyword: string): string {
    const templates = [
      `${keyword}について説明します。\n\n${keyword}は、企業がAI技術を活用してビジネスを改善するための重要なプロセスです。\n\n主なステップには以下が含まれます：\n1. 現状分析と目標設定\n2. 適切なAIソリューションの選定\n3. パイロットプロジェクトの実施\n4. 全社展開と継続的改善\n\n成功の鍵は、明確な目標設定と段階的なアプローチにあります。`,
      `${keyword}の基本を解説します。\n\nこの分野では、データの品質と量が成功の重要な要素となります。\n\n主要なポイント：\n• データ収集と前処理の重要性\n• モデル選択の基準\n• 評価指標の設定方法\n• 継続的な改善サイクル\n\n専門家のガイダンスを受けることで、より効果的な導入が可能になります。`,
    ];
    return templates[Math.floor(Math.random() * templates.length)];
  }

  private generateDemoTitle(keyword: string, index: number): string {
    const prefixes = ["完全ガイド:", "【2025年最新】", "初心者向け", "プロが教える", "徹底解説:"];
    return `${prefixes[index % prefixes.length]} ${keyword}`;
  }

  private generateDemoContent(keyword: string): string {
    return `# ${keyword}\n\n## はじめに\n\nこの記事では${keyword}について詳しく解説します。\n\n## 基本概念\n\n${keyword}とは、現代のビジネスにおいて重要な役割を果たす概念です。\n\n## 実践方法\n\n1. 最初のステップ\n2. 次のステップ\n3. 最終ステップ\n\n## まとめ\n\n${keyword}を理解することで、ビジネスの成功につながります。`;
  }

  private getRandomDomain(index: number): string {
    const domains = [
      "techblog.example.com",
      "ai-guide.co.jp",
      "business-ai.net",
      "digital-transform.jp",
      "yourcompany.com",
      "enterprise-ai.com",
    ];
    return domains[index % domains.length];
  }

  async getDashboard(): Promise<Dashboard> {
    const keywordsArray = Array.from(this.keywords.values());
    const runsArray = Array.from(this.runs.values());
    const citationsArray = Array.from(this.citations.values());

    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const latestRuns = new Map<number, Run>();
    for (const run of runsArray) {
      const existing = latestRuns.get(run.keywordId);
      if (!existing || new Date(run.createdAt) > new Date(existing.createdAt)) {
        latestRuns.set(run.keywordId, run);
      }
    }

    const aiOverviewKeywords = Array.from(latestRuns.values()).filter(r => r.aiOverviewPresent).length;
    
    let ownedCitedKeywords: number | null = null;
    if (this.settings.ownedDomains.length > 0) {
      ownedCitedKeywords = 0;
      for (const [keywordId, run] of latestRuns) {
        const runCitations = citationsArray.filter(c => c.runId === run.id);
        const hasOwned = runCitations.some(c => 
          this.settings.ownedDomains.some(d => c.domain.includes(d))
        );
        if (hasOwned) ownedCitedKeywords++;
      }
    }

    const recentRuns = runsArray.filter(r => new Date(r.createdAt) >= sevenDaysAgo);
    const newAiOverview7d = recentRuns.filter(r => r.aiOverviewPresent).length;

    const recentCitations = citationsArray.filter(c => 
      c.fetchedAt && new Date(c.fetchedAt) >= sevenDaysAgo
    );
    const changedCitations7d = Math.floor(recentCitations.length / 3);
    const errors7d = recentCitations.filter(c => c.fetchStatus === "error").length;

    const kpi: KPI = {
      keywordsTotal: keywordsArray.length,
      aiOverviewKeywords,
      ownedCitedKeywords,
      newAiOverview7d,
      changedCitations7d,
      errors7d,
    };

    const alerts: Alert[] = [];
    
    for (const [keywordId, run] of latestRuns) {
      const keyword = this.keywords.get(keywordId);
      if (!keyword) continue;

      if (run.aiOverviewPresent && new Date(run.createdAt) >= sevenDaysAgo) {
        alerts.push({
          type: "NEW",
          keywordId,
          keyword: keyword.keyword,
          detectedAt: run.createdAt,
          message: "AI Overview が新規に出現しました",
        });
      }
    }

    if (errors7d > 0) {
      const errorCitation = citationsArray.find(c => c.fetchStatus === "error");
      if (errorCitation) {
        const run = this.runs.get(errorCitation.runId);
        if (run) {
          const keyword = this.keywords.get(run.keywordId);
          if (keyword) {
            alerts.push({
              type: "ERROR",
              keywordId: run.keywordId,
              keyword: keyword.keyword,
              detectedAt: errorCitation.fetchedAt || now.toISOString(),
              message: "一部の引用元の取得に失敗しています",
            });
          }
        }
      }
    }

    const weeklySummary: WeeklySummary = {
      text: `今週のAI Overview監視レポートです。監視中の${keywordsArray.length}キーワードのうち、${aiOverviewKeywords}件でAI Overviewが出現しています。直近7日間で新規出現が${newAiOverview7d}件ありました。${ownedCitedKeywords !== null ? `自社ドメインが引用されているキーワードは${ownedCitedKeywords}件です。` : "自社ドメインを設定すると、引用状況を確認できます。"}`,
      highlights: [
        `AI Overview出現率: ${keywordsArray.length > 0 ? Math.round((aiOverviewKeywords / keywordsArray.length) * 100) : 0}%`,
        `新規出現（7日間）: ${newAiOverview7d}件`,
        ownedCitedKeywords !== null ? `自社引用: ${ownedCitedKeywords}件` : "自社ドメイン未設定",
      ],
    };

    return { kpi, alerts, weeklySummary };
  }

  async getKeywords(): Promise<KeywordsList> {
    const keywordsArray = Array.from(this.keywords.values());
    const runsArray = Array.from(this.runs.values());
    const citationsArray = Array.from(this.citations.values());

    const latestRuns = new Map<number, Run>();
    for (const run of runsArray) {
      const existing = latestRuns.get(run.keywordId);
      if (!existing || new Date(run.createdAt) > new Date(existing.createdAt)) {
        latestRuns.set(run.keywordId, run);
      }
    }

    const items: KeywordListItem[] = keywordsArray.map(kw => {
      const latestRun = latestRuns.get(kw.id);
      const runCitations = latestRun 
        ? citationsArray.filter(c => c.runId === latestRun.id)
        : [];

      let ownedCited: boolean | null = null;
      if (this.settings.ownedDomains.length > 0 && latestRun?.aiOverviewPresent) {
        ownedCited = runCitations.some(c =>
          this.settings.ownedDomains.some(d => c.domain.includes(d))
        );
      }

      let change: ChangeType = "NONE";
      if (latestRun) {
        const runsForKeyword = runsArray
          .filter(r => r.keywordId === kw.id)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        
        if (runsForKeyword.length >= 2) {
          const current = runsForKeyword[0];
          const previous = runsForKeyword[1];
          
          if (current.aiOverviewPresent && !previous.aiOverviewPresent) {
            change = "NEW";
          } else if (!current.aiOverviewPresent && previous.aiOverviewPresent) {
            change = "LOST";
          } else {
            change = "SAME";
          }
        } else if (latestRun.aiOverviewPresent) {
          change = "NEW";
        }
      }

      return {
        keywordId: kw.id,
        keyword: kw.keyword,
        priority: kw.priority,
        aiOverview: latestRun?.aiOverviewPresent ?? false,
        ownedCited,
        citationsCount: runCitations.length,
        change,
        lastCheckedAt: latestRun?.createdAt ?? null,
      };
    });

    items.sort((a, b) => {
      const priorityOrder = { High: 0, Medium: 1, Low: 2 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

    return {
      items,
      total: items.length,
      limit: 100,
      offset: 0,
    };
  }

  async getKeyword(id: number): Promise<Keyword | undefined> {
    return this.keywords.get(id);
  }

  async createKeyword(insert: InsertKeyword): Promise<number> {
    const id = this.nextKeywordId++;
    const now = new Date().toISOString();
    const keyword: Keyword = {
      id,
      keyword: insert.keyword,
      priority: insert.priority,
      locale: insert.locale || "ja-JP",
      location: insert.location || "Tokyo, Japan",
      device: insert.device || "desktop",
      createdAt: now,
      updatedAt: now,
    };
    this.keywords.set(id, keyword);
    return id;
  }

  async updateKeyword(id: number, update: Partial<InsertKeyword>): Promise<void> {
    const keyword = this.keywords.get(id);
    if (!keyword) return;
    
    const updated: Keyword = {
      ...keyword,
      ...update,
      updatedAt: new Date().toISOString(),
    };
    this.keywords.set(id, updated);
  }

  async deleteKeyword(id: number): Promise<void> {
    this.keywords.delete(id);
    for (const [runId, run] of this.runs) {
      if (run.keywordId === id) {
        for (const [citationId, citation] of this.citations) {
          if (citation.runId === runId) {
            this.citations.delete(citationId);
          }
        }
        this.runs.delete(runId);
      }
    }
  }

  async getKeywordDetail(id: number): Promise<KeywordDetail | undefined> {
    const keyword = this.keywords.get(id);
    if (!keyword) return undefined;

    const runsArray = Array.from(this.runs.values())
      .filter(r => r.keywordId === id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const latestRun = runsArray[0];
    const previousRun = runsArray[1];

    const runCitations = latestRun
      ? Array.from(this.citations.values()).filter(c => c.runId === latestRun.id)
      : [];

    let ownedCited: boolean | null = null;
    if (this.settings.ownedDomains.length > 0 && latestRun?.aiOverviewPresent) {
      ownedCited = runCitations.some(c =>
        this.settings.ownedDomains.some(d => c.domain.includes(d))
      );
    }

    let diff: Diff | null = null;
    if (latestRun && previousRun) {
      const prevCitations = Array.from(this.citations.values()).filter(c => c.runId === previousRun.id);
      const currentDomains = new Set(runCitations.map(c => c.domain));
      const prevDomains = new Set(prevCitations.map(c => c.domain));

      const domainsAdded = [...currentDomains].filter(d => !prevDomains.has(d));
      const domainsRemoved = [...prevDomains].filter(d => !currentDomains.has(d));

      let aiOverviewChange: ChangeType = "SAME";
      if (latestRun.aiOverviewPresent && !previousRun.aiOverviewPresent) {
        aiOverviewChange = "NEW";
      } else if (!latestRun.aiOverviewPresent && previousRun.aiOverviewPresent) {
        aiOverviewChange = "LOST";
      }

      diff = {
        aiOverview: aiOverviewChange,
        citationsAdded: Math.max(0, runCitations.length - prevCitations.length),
        citationsRemoved: Math.max(0, prevCitations.length - runCitations.length),
        domainsAdded,
        domainsRemoved,
      };
    }

    const snippets: string[] = [];
    if (latestRun?.aiOverviewText) {
      const text = latestRun.aiOverviewText;
      const sentences = text.split(/[。\n]/).filter(s => s.trim().length > 10 && s.trim().length < 50);
      snippets.push(...sentences.slice(0, 3).map(s => s.trim()));
    }

    const todo: TodoItem[] = [];
    if (latestRun?.aiOverviewPresent) {
      if (ownedCited === false) {
        todo.push({
          type: "REVIEW_COMPETITORS",
          title: "競合引用ページを確認",
          description: "引用元上位3ページで共通の定義・手順・数値・表の有無を確認してください。",
        });
        todo.push({
          type: "OPTIMIZE_CONTENT",
          title: "コンテンツ構造を最適化",
          description: "AI Overviewに引用されやすい構造（定義、手順、リスト形式）を取り入れることを検討してください。",
        });
      }
      if (runCitations.some(c => c.fetchStatus === "error")) {
        todo.push({
          type: "CHECK_ERRORS",
          title: "取得失敗の引用元を確認",
          description: "一部の引用元ページの取得に失敗しています。ブロックされている可能性があります。",
        });
      }
    }

    return {
      keyword,
      status: {
        aiOverviewPresent: latestRun?.aiOverviewPresent ?? false,
        ownedCited,
        citationsCount: runCitations.length,
        lastCheckedAt: latestRun?.createdAt ?? null,
        diff,
      },
      aiOverview: latestRun?.aiOverviewPresent ? {
        text: latestRun.aiOverviewText,
        snippets,
      } : null,
      citations: runCitations.map(c => ({
        citationId: c.id,
        url: c.url,
        domain: c.domain,
        title: c.title,
        fetchStatus: c.fetchStatus,
        preview: c.contentMd ? this.extractPreview(c.contentMd, keyword.keyword) : null,
        fetchedAt: c.fetchedAt,
      })),
      todo,
    };
  }

  private extractPreview(content: string, keyword: string): string {
    const keywordParts = keyword.split(/\s+/);
    for (const part of keywordParts) {
      const index = content.toLowerCase().indexOf(part.toLowerCase());
      if (index >= 0) {
        const start = Math.max(0, index - 30);
        const end = Math.min(content.length, index + part.length + 70);
        let preview = content.slice(start, end).replace(/\n/g, " ").trim();
        if (start > 0) preview = "..." + preview;
        if (end < content.length) preview = preview + "...";
        return preview;
      }
    }
    return content.slice(0, 100).replace(/\n/g, " ").trim() + "...";
  }

  async checkKeyword(id: number): Promise<void> {
    const keyword = this.keywords.get(id);
    if (!keyword) return;

    const hasAiOverview = Math.random() > 0.3;
    const runId = this.nextRunId++;
    const now = new Date().toISOString();

    const run: Run = {
      id: runId,
      keywordId: id,
      aiOverviewPresent: hasAiOverview,
      aiOverviewText: hasAiOverview ? this.generateDemoAiOverviewText(keyword.keyword) : null,
      createdAt: now,
    };
    this.runs.set(runId, run);

    if (hasAiOverview) {
      const citationCount = Math.floor(Math.random() * 3) + 2;
      for (let i = 0; i < citationCount; i++) {
        const citationId = this.nextCitationId++;
        const domain = this.getRandomDomain(i + id);
        const citation: Citation = {
          id: citationId,
          runId: runId,
          url: `https://${domain}/article/${id}-${Date.now()}-${i}`,
          urlCanonical: null,
          domain,
          title: this.generateDemoTitle(keyword.keyword, i),
          fetchStatus: Math.random() > 0.2 ? "success" : "error",
          fetchedAt: now,
          contentMd: Math.random() > 0.2 ? this.generateDemoContent(keyword.keyword) : null,
          contentHash: null,
          contentChars: 5000,
          errorMessage: Math.random() > 0.8 ? "タイムアウト" : null,
        };
        this.citations.set(citationId, citation);
      }
    }
  }

  async getCitation(id: number): Promise<CitationDetail | undefined> {
    const citation = this.citations.get(id);
    if (!citation) return undefined;

    return {
      citationId: citation.id,
      url: citation.url,
      domain: citation.domain,
      title: citation.title,
      fetchStatus: citation.fetchStatus,
      contentMd: citation.contentMd,
      errorMessage: citation.errorMessage,
      fetchedAt: citation.fetchedAt,
    };
  }

  async getSettings(): Promise<Settings> {
    return { ...this.settings };
  }

  async updateSettings(settings: Settings): Promise<void> {
    this.settings = { ...settings };
  }
}

export const storage = new MemStorage();
