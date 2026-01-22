# AI Overview 引用モニタリング  
## API取り扱い仕様書（完全版）— 非エンジニア向けUI（Dashboard）を成立させるためのバックエンド設計

> 目的：企業内マーケター向けUIで「状態・変化・次のアクション」を即座に表示するために、  
> バックエンドは **“集計済みデータを返すAPI”** を中心に設計する。  
> UIに技術概念（Run/Citation/ID）を露出させない前提。

---

## 0. スコープ（MVP）
- SerpApi（Google engine）で検索 → AI Overviewの有無と引用URLを抽出して保存
- 引用URLをスクレイピング（requests + bs4 + lxml + html2text）しMarkdown化して保存
- UIは「Overview / Keywords / Keyword Detail / Settings」の4画面
- APIはUIが迷わないよう **集計APIを第一級**にする

---

## 1. セキュリティ・秘密情報（最重要）
### 1-1. APIキーの扱い
- SerpApiキーは **サーバー側のみ**で使用する
- 環境変数：`SERPAPI_KEY`
- フロントエンドへキーを返さない・埋め込まない

### 1-2. ログ方針
- `serpapi_json`（生レスポンス）をDBに保存する場合でも、
  - **レスポンス全体をUIに返さない**
  - サーバーログにキーや個人情報が混ざらないよう注意（URL/クエリはOK）

### 1-3. CORS/認証（MVP）
- 社内利用のMVPでは認証なしでもよいが、
- 将来の前提としてAPIは `/api/*` に閉じ、リバースプロキシ配下を想定

---

## 2. レート制御・運用（コストと安定性）
### 2-1. SerpApi呼び出し
- 1キーワード = 1クエリ（1 credit）想定
- MVPは手動実行＋逐次実行で十分

### 2-2. スクレイピング呼び出し
- 同時実行は最初は **1（逐次）**
- タイムアウト：15秒
- リトライ：MVPでは無し（失敗を“資産”として記録）
- User-Agentヘッダを必ず設定

### 2-3. 保存容量（DBコスト最小化）
- `content_md` は文字数上限を設ける（例：200k chars）  
  上限を超える場合は末尾切り捨てし、`error_message`に「truncated」を残す（任意）

---

## 3. データモデル（SQLite / MVP）
> UIに必要な派生値は、DBに冗長に保存しない。  
> 直近2回比較は **クエリで集計**する（DBコスト最小化）。

### 3-1. テーブル
#### keywords
- `id` INTEGER PK
- `keyword` TEXT NOT NULL
- `priority` TEXT DEFAULT 'Medium'  -- High/Medium/Low
- `locale` TEXT DEFAULT 'ja-JP'
- `location` TEXT DEFAULT 'Tokyo, Japan'
- `device` TEXT DEFAULT 'desktop' -- desktop/mobile
- `created_at` TEXT
- `updated_at` TEXT

#### runs（UIに“Run”は見せないが履歴は必要）
- `id` INTEGER PK
- `keyword_id` INTEGER FK
- `serpapi_json` TEXT  -- デバッグ用途（任意）
- `ai_overview_present` INTEGER NOT NULL DEFAULT 0
- `ai_overview_text` TEXT  -- 表示用に整形した本文（可能な範囲）
- `created_at` TEXT

#### citations（引用元URLの履歴）
- `id` INTEGER PK
- `run_id` INTEGER FK
- `url` TEXT NOT NULL
- `url_canonical` TEXT  -- 正規化URL（utm等除去）
- `domain` TEXT
- `title` TEXT
- `fetch_status` TEXT DEFAULT 'pending'  -- pending/success/error
- `fetched_at` TEXT
- `content_md` TEXT
- `content_hash` TEXT  -- 任意：SHA256
- `content_chars` INTEGER  -- 任意：文字数
- `error_message` TEXT

---

## 4. URL正規化（重複削減・差分精度）
### 4-1. canonical化のルール（MVP推奨）
- クエリパラメータから `utm_*`, `gclid`, `fbclid` など追跡系を削除
- `#fragment` を削除
- `http` と `https` は可能なら `https` に寄せる（強制はしない）
- `www.` の有無を統一（どちらでも良いが一貫性を保つ）
- canonicalが生成できない場合は `url` をそのまま `url_canonical` に入れる

---

## 5. スクレイピング関数仕様（必須）
ファイル：`scraper.py`

### 5-1. 関数
`fetch_page_markdown(url: str) -> dict`

### 5-2. 入出力
- 入力：URL（文字列）
- 出力：`{'url': str, 'title': str, 'content': str}`
- エラー時：`content` に `"エラー: ..."` を返す

### 5-3. 実装要件（指定通り）
1. `requests` でHTTPリクエスト（User-Agent設定）
2. `BeautifulSoup`（lxml）でHTML解析
3. 不要要素削除：`script, style, nav, footer, header, aside, iframe`
4. メイン検出（順に探索）：`article, main, .content, #content, .post, .entry`
5. `html2text` でMarkdown化
6. タイムアウト15秒、RequestException対応

---

## 6. SerpApi取り扱い（抽出方針）
### 6-1. 呼び出し
- `engine=google`
- `q=<keyword>`
- `hl=<locale>`
- `location=<location>`
- `device=<device>`

### 6-2. 抽出の原則（MVP）
- `ai_overview` が存在すれば `ai_overview_present=true`
- 引用URLは **ai_overview内のreferences/citations相当**が取れた場合のみ採用
- 取れない場合は **0件で正常終了**（推測で補完しない）

---

## 7. エラー・状態の正規化（UIを壊さない）
### 7-1. APIエラーフォーマット（統一）
全てのエラーは以下で返す：

```json
{
  "error": {
    "code": "string",
    "message": "string",
    "details": {}
  }
}
```

例：
- `SERPAPI_ERROR`
- `SCRAPE_TIMEOUT`
- `SCRAPE_BLOCKED`
- `DB_ERROR`
- `VALIDATION_ERROR`

### 7-2. “AI Overviewなし”はエラーではない
- `ai_overview_present=false` は正常
- UIには必ず「表示されていません（正常）」を表示する

---

## 8. API一覧（UI向け集計API優先）
> ベースURL：`/api`

### 8-1. Dashboard（Overview画面用）
#### GET `/api/dashboard`
**用途**：KPIカード、ToDoアラート、週次サマリー

**レスポンス例**
```json
{
  "kpi": {
    "keywords_total": 120,
    "ai_overview_keywords": 34,
    "owned_cited_keywords": 5,
    "new_ai_overview_7d": 3,
    "changed_citations_7d": 7,
    "errors_7d": 2
  },
  "alerts": [
    {
      "type": "NEW",
      "keyword_id": 12,
      "keyword": "例: 生成AI 導入 手順",
      "detected_at": "2026-01-22T10:00:00+09:00",
      "message": "AI Overview が新規に出現しました"
    },
    {
      "type": "CHANGE",
      "keyword_id": 44,
      "keyword": "例: RAG 評価 指標",
      "detected_at": "2026-01-21T10:00:00+09:00",
      "message": "引用元に変化があります（+2 / -1）"
    }
  ],
  "weekly_summary": {
    "text": "今週はAI Overview出現が+3件…（社内共有用）",
    "highlights": [
      "新規引用ドメイン: example.com",
      "自社引用: +1 / -0"
    ]
  }
}
```

> `owned_cited_keywords` は「自社ドメイン設定」がある場合のみ計算可能  
> ない場合は0かnullで返す（MVPはnull推奨）

---

### 8-2. Keywords（監視一覧）
#### GET `/api/keywords`
**用途**：Keywordsテーブル表示（状態・変化を含む集計済み）

**クエリ**
- `q`（部分一致検索、任意）
- `filter`（例：`ai_overview=true`, `owned=false`, `changed=true`, `priority=High`）
- `limit`, `offset`

**レスポンス例**
```json
{
  "items": [
    {
      "keyword_id": 12,
      "keyword": "生成AI 導入 手順",
      "priority": "High",
      "ai_overview": true,
      "owned_cited": false,
      "citations_count": 6,
      "change": "NEW",
      "last_checked_at": "2026-01-22T10:00:00+09:00"
    }
  ],
  "total": 120,
  "limit": 50,
  "offset": 0
}
```

#### POST `/api/keywords`
**用途**：キーワード登録

**リクエスト**
```json
{
  "keyword": "生成AI 導入 手順",
  "priority": "High",
  "locale": "ja-JP",
  "location": "Tokyo, Japan",
  "device": "desktop"
}
```

**レスポンス**
```json
{ "keyword_id": 12 }
```

#### PATCH `/api/keywords/{keyword_id}`
**用途**：重要度や設定変更

**リクエスト例**
```json
{ "priority": "Low" }
```

#### DELETE `/api/keywords/{keyword_id}`
**用途**：削除（MVPでは論理削除でも可）

---

### 8-3. “今すぐチェック”（実行）
#### POST `/api/keywords/{keyword_id}/check`
**用途**：UIの「今すぐチェック」ボタン  
内部では run を作り、ai_overview/citationsを保存し、スクレイピングまで行う。

**レスポンス（同期MVP）**
```json
{
  "result": "ok",
  "keyword_id": 12,
  "checked_at": "2026-01-22T10:00:00+09:00"
}
```

> MVPは同期でOK（処理が重くなったらジョブ化）

**失敗時**
- SerpApi失敗：`SERPAPI_ERROR`
- スクレイピング失敗は check 自体は成功にし、citations側に error として記録（UIで見える）

---

### 8-4. Keyword Detail（最重要：1画面で判断できる集計）
#### GET `/api/keywords/{keyword_id}/detail`
**用途**：Keyword Detail画面

**レスポンス例**
```json
{
  "keyword": {
    "keyword_id": 12,
    "keyword": "生成AI 導入 手順",
    "priority": "High",
    "locale": "ja-JP",
    "location": "Tokyo, Japan",
    "device": "desktop"
  },
  "status": {
    "ai_overview_present": true,
    "owned_cited": false,
    "citations_count": 6,
    "last_checked_at": "2026-01-22T10:00:00+09:00",
    "diff": {
      "ai_overview": "NEW",
      "citations_added": 6,
      "citations_removed": 0,
      "domains_added": ["example.com"],
      "domains_removed": []
    }
  },
  "ai_overview": {
    "text": "（整形済み本文）",
    "snippets": [
      "特徴的なフレーズ1",
      "特徴的なフレーズ2"
    ]
  },
  "citations": [
    {
      "citation_id": 101,
      "url": "https://example.com/guide",
      "domain": "example.com",
      "title": "導入ガイド",
      "fetch_status": "success",
      "preview": "（引用されていそうな箇所：部分一致で抜粋）",
      "fetched_at": "2026-01-22T10:00:10+09:00"
    }
  ],
  "todo": [
    {
      "type": "REVIEW_COMPETITORS",
      "title": "競合引用ページを確認",
      "description": "引用元上位3ページで共通の定義・手順・数値・表の有無を確認してください。"
    }
  ]
}
```

> `preview` はDBに保存しなくてよい（表示時に生成）  
> `todo` も保存せず、statusからルールベースで生成すればDBコストゼロ

---

### 8-5. Citation詳細（Markdown全文）
#### GET `/api/citations/{citation_id}`
**用途**：引用元の全文閲覧

**レスポンス例**
```json
{
  "citation_id": 101,
  "url": "https://example.com/guide",
  "domain": "example.com",
  "title": "導入ガイド",
  "fetch_status": "success",
  "content_md": "# ...markdown...",
  "error_message": null,
  "fetched_at": "2026-01-22T10:00:10+09:00"
}
```

---

### 8-6. Settings（自社ドメイン等）
#### GET `/api/settings`
#### POST `/api/settings`
**用途**：自社ドメイン（owned判定）や表示設定

**リクエスト例**
```json
{
  "owned_domains": ["yourcompany.com", "www.yourcompany.com"],
  "default_locale": "ja-JP",
  "default_location": "Tokyo, Japan",
  "default_device": "desktop"
}
```

---

## 9. “自社引用”判定（owned_cited）
### 9-1. 判定ルール
- citationsの `domain` が `owned_domains` に含まれる場合 `owned_cited=true`

### 9-2. 注意
- サブドメイン・wwwの扱いは正規化で統一する
- `owned_domains` 未設定なら `owned_cited=null` を返す（誤判定を避ける）

---

## 10. “変化（diff）”の計算（直近2回比較）
### 10-1. 対象
- 最新run と 1つ前run を比較

### 10-2. 算出する差分（UI要件）
- `ai_overview`: NEW / SAME / LOST（通常LOSTは稀だが対応）
- `citations_added` / `citations_removed`
- `domains_added` / `domains_removed`

### 10-3. 実装方針
- DBにdiffを保存しない（集計で算出）
- ただし頻繁に重い場合は将来 materialize を検討（MVP不要）

---

## 11. “引用されていそうな箇所”プレビュー（LLM不要）
### 11-1. 方針
- AI Overview本文から特徴的な短文（snippets）を抽出（簡易）
- citationsの `content_md` 内で部分一致を探し、前後N文字を抜粋

### 11-2. 目的
- マーケターが「なぜこのページが引用されたのか」を直感的に理解できる

---

## 12. 実装の順番（失敗しないMVP手順）
1) `scraper.py` の `fetch_page_markdown` を単体テスト（固定URL）
2) SerpApiを叩いてJSONを保存できるところまで
3) AI Overview有無（present/false）をrunに保存
4) citations URL抽出（取れない場合0件でOK）
5) citationsを逐次スクレイピング→content_md保存
6) `GET /api/keywords` を集計で作る（UIが一気に楽になる）
7) `GET /api/dashboard` と `GET /api/keywords/{id}/detail` を作る
8) UIを実装（Overview→Keywords→Detail）

---

## 13. 完了条件（API）
- [ ] `/api/dashboard` がKPIとalertsを返す
- [ ] `/api/keywords` が一覧（集計済み）を返す
- [ ] `/api/keywords/{id}/check` が実行できる（AI Overview無しでもok）
- [ ] `/api/keywords/{id}/detail` が判断に必要な情報を返す
- [ ] `/api/citations/{id}` でMarkdown全文が見られる
- [ ] エラー形式が統一されている

---

以上
