import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertKeywordSchema, settingsSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.get("/api/dashboard", async (req, res) => {
    try {
      const dashboard = await storage.getDashboard();
      res.json(dashboard);
    } catch (error) {
      console.error("Dashboard error:", error);
      res.status(500).json({ 
        error: { code: "DB_ERROR", message: "ダッシュボードの取得に失敗しました" } 
      });
    }
  });

  app.get("/api/keywords", async (req, res) => {
    try {
      const keywords = await storage.getKeywords();
      res.json(keywords);
    } catch (error) {
      console.error("Keywords error:", error);
      res.status(500).json({ 
        error: { code: "DB_ERROR", message: "キーワード一覧の取得に失敗しました" } 
      });
    }
  });

  app.post("/api/keywords", async (req, res) => {
    try {
      const parsed = insertKeywordSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: { 
            code: "VALIDATION_ERROR", 
            message: "入力内容に問題があります",
            details: parsed.error.flatten()
          } 
        });
      }
      const keywordId = await storage.createKeyword(parsed.data);
      res.status(201).json({ keywordId });
    } catch (error) {
      console.error("Create keyword error:", error);
      res.status(500).json({ 
        error: { code: "DB_ERROR", message: "キーワードの作成に失敗しました" } 
      });
    }
  });

  app.get("/api/keywords/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ 
          error: { code: "VALIDATION_ERROR", message: "無効なIDです" } 
        });
      }
      const keyword = await storage.getKeyword(id);
      if (!keyword) {
        return res.status(404).json({ 
          error: { code: "NOT_FOUND", message: "キーワードが見つかりません" } 
        });
      }
      res.json(keyword);
    } catch (error) {
      console.error("Get keyword error:", error);
      res.status(500).json({ 
        error: { code: "DB_ERROR", message: "キーワードの取得に失敗しました" } 
      });
    }
  });

  app.patch("/api/keywords/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ 
          error: { code: "VALIDATION_ERROR", message: "無効なIDです" } 
        });
      }
      const keyword = await storage.getKeyword(id);
      if (!keyword) {
        return res.status(404).json({ 
          error: { code: "NOT_FOUND", message: "キーワードが見つかりません" } 
        });
      }
      const updateSchema = insertKeywordSchema.partial();
      const parsed = updateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: { 
            code: "VALIDATION_ERROR", 
            message: "入力内容に問題があります",
            details: parsed.error.flatten()
          } 
        });
      }
      await storage.updateKeyword(id, parsed.data);
      res.json({ success: true });
    } catch (error) {
      console.error("Update keyword error:", error);
      res.status(500).json({ 
        error: { code: "DB_ERROR", message: "キーワードの更新に失敗しました" } 
      });
    }
  });

  app.delete("/api/keywords/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ 
          error: { code: "VALIDATION_ERROR", message: "無効なIDです" } 
        });
      }
      await storage.deleteKeyword(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete keyword error:", error);
      res.status(500).json({ 
        error: { code: "DB_ERROR", message: "キーワードの削除に失敗しました" } 
      });
    }
  });

  app.get("/api/keywords/:id/detail", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ 
          error: { code: "VALIDATION_ERROR", message: "無効なIDです" } 
        });
      }
      const detail = await storage.getKeywordDetail(id);
      if (!detail) {
        return res.status(404).json({ 
          error: { code: "NOT_FOUND", message: "キーワードが見つかりません" } 
        });
      }
      res.json(detail);
    } catch (error) {
      console.error("Get keyword detail error:", error);
      res.status(500).json({ 
        error: { code: "DB_ERROR", message: "キーワード詳細の取得に失敗しました" } 
      });
    }
  });

  app.post("/api/keywords/:id/check", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ 
          error: { code: "VALIDATION_ERROR", message: "無効なIDです" } 
        });
      }
      const keyword = await storage.getKeyword(id);
      if (!keyword) {
        return res.status(404).json({ 
          error: { code: "NOT_FOUND", message: "キーワードが見つかりません" } 
        });
      }
      await storage.checkKeyword(id);
      res.json({ 
        result: "ok", 
        keywordId: id, 
        checkedAt: new Date().toISOString() 
      });
    } catch (error) {
      console.error("Check keyword error:", error);
      res.status(500).json({ 
        error: { code: "SERPAPI_ERROR", message: "チェックに失敗しました" } 
      });
    }
  });

  app.get("/api/citations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ 
          error: { code: "VALIDATION_ERROR", message: "無効なIDです" } 
        });
      }
      const citation = await storage.getCitation(id);
      if (!citation) {
        return res.status(404).json({ 
          error: { code: "NOT_FOUND", message: "引用元が見つかりません" } 
        });
      }
      res.json(citation);
    } catch (error) {
      console.error("Get citation error:", error);
      res.status(500).json({ 
        error: { code: "DB_ERROR", message: "引用元の取得に失敗しました" } 
      });
    }
  });

  app.get("/api/settings", async (req, res) => {
    try {
      const settings = await storage.getSettings();
      res.json(settings);
    } catch (error) {
      console.error("Get settings error:", error);
      res.status(500).json({ 
        error: { code: "DB_ERROR", message: "設定の取得に失敗しました" } 
      });
    }
  });

  app.post("/api/settings", async (req, res) => {
    try {
      const parsed = settingsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: { 
            code: "VALIDATION_ERROR", 
            message: "入力内容に問題があります",
            details: parsed.error.flatten()
          } 
        });
      }
      await storage.updateSettings(parsed.data);
      res.json({ success: true });
    } catch (error) {
      console.error("Update settings error:", error);
      res.status(500).json({ 
        error: { code: "DB_ERROR", message: "設定の保存に失敗しました" } 
      });
    }
  });

  return httpServer;
}
