import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import {
  ArrowLeft,
  Sparkles,
  Building2,
  ExternalLink,
  FileText,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  Clock,
  Globe,
  Loader2,
  Info,
  Lightbulb,
} from "lucide-react";
import type { KeywordDetail, CitationDetail, Priority } from "@shared/schema";
import { useState } from "react";

function PriorityBadge({ priority }: { priority: Priority }) {
  const config: Record<Priority, { variant: "default" | "secondary" | "outline"; label: string }> = {
    High: { variant: "default", label: "高" },
    Medium: { variant: "secondary", label: "中" },
    Low: { variant: "outline", label: "低" },
  };
  const c = config[priority];
  return <Badge variant={c.variant}>{c.label}</Badge>;
}

function StatusCard({ 
  title, 
  value, 
  icon: Icon, 
  positive 
}: { 
  title: string; 
  value: string; 
  icon: any; 
  positive?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-md bg-muted/50">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${
        positive === undefined 
          ? "bg-primary/10 text-primary" 
          : positive 
            ? "bg-green-500/10 text-green-600 dark:text-green-400"
            : "bg-muted text-muted-foreground"
      }`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{title}</p>
        <p className="font-medium">{value}</p>
      </div>
    </div>
  );
}

function CitationCard({ 
  citation, 
  onViewMarkdown 
}: { 
  citation: KeywordDetail["citations"][0];
  onViewMarkdown: (id: number) => void;
}) {
  const statusConfig = {
    success: { icon: CheckCircle2, color: "text-green-500", label: "取得成功" },
    error: { icon: XCircle, color: "text-destructive", label: "取得失敗" },
    pending: { icon: Clock, color: "text-muted-foreground", label: "取得中" },
  };
  
  const config = statusConfig[citation.fetchStatus];
  const StatusIcon = config.icon;

  return (
    <Card className="hover-elevate" data-testid={`card-citation-${citation.citationId}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Globe className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-sm font-medium text-primary truncate">
                {citation.domain}
              </span>
            </div>
            <h4 className="font-medium line-clamp-2">{citation.title}</h4>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <StatusIcon className={`h-4 w-4 ${config.color}`} />
            <span className="text-xs text-muted-foreground">{config.label}</span>
          </div>
        </div>

        {citation.preview && (
          <div className="bg-muted/50 rounded-md p-3 mb-3 text-sm border-l-2 border-primary/30">
            <p className="line-clamp-3 text-muted-foreground italic">
              "{citation.preview}"
            </p>
          </div>
        )}

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            size="sm"
            variant="outline"
            onClick={() => onViewMarkdown(citation.citationId)}
            disabled={citation.fetchStatus !== "success"}
            data-testid={`button-view-markdown-${citation.citationId}`}
          >
            <FileText className="h-3 w-3 mr-1.5" />
            全文を見る
          </Button>
          <Button
            size="sm"
            variant="ghost"
            asChild
          >
            <a 
              href={citation.url} 
              target="_blank" 
              rel="noopener noreferrer"
              data-testid={`link-citation-${citation.citationId}`}
            >
              <ExternalLink className="h-3 w-3 mr-1.5" />
              原文を開く
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function MarkdownDialog({ 
  citationId, 
  open, 
  onOpenChange 
}: { 
  citationId: number | null; 
  open: boolean; 
  onOpenChange: (open: boolean) => void;
}) {
  const { data: citation, isLoading } = useQuery<CitationDetail>({
    queryKey: ["/api/citations", citationId],
    enabled: open && citationId !== null,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {citation?.title || "コンテンツ"}
          </DialogTitle>
          <DialogDescription>
            {citation?.url}
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="h-[60vh]">
          {isLoading ? (
            <div className="space-y-2 p-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          ) : citation?.contentMd ? (
            <div className="prose prose-sm dark:prose-invert max-w-none p-4 whitespace-pre-wrap">
              {citation.contentMd}
            </div>
          ) : (
            <div className="flex items-center justify-center py-8">
              <p className="text-muted-foreground">
                {citation?.errorMessage || "コンテンツを取得できませんでした"}
              </p>
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

function TodoItem({ todo }: { todo: KeywordDetail["todo"][0] }) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-md bg-amber-500/5 border border-amber-500/20">
      <Lightbulb className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
      <div>
        <h4 className="font-medium text-sm">{todo.title}</h4>
        <p className="text-sm text-muted-foreground mt-0.5">{todo.description}</p>
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-10 w-10" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-32" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function KeywordDetailPage() {
  const [, params] = useRoute("/keywords/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [markdownDialogOpen, setMarkdownDialogOpen] = useState(false);
  const [selectedCitationId, setSelectedCitationId] = useState<number | null>(null);

  const keywordId = params?.id ? parseInt(params.id) : null;

  const { data: detail, isLoading, error } = useQuery<KeywordDetail>({
    queryKey: ["/api/keywords", keywordId, "detail"],
    enabled: keywordId !== null,
  });

  const checkMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/keywords/${keywordId}/check`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/keywords", keywordId, "detail"] });
      queryClient.invalidateQueries({ queryKey: ["/api/keywords"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({
        title: "チェック完了",
        description: "最新の状態を取得しました",
      });
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "チェックに失敗しました",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="p-6">
        <DetailSkeleton />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="p-6">
        <Button
          variant="ghost"
          onClick={() => setLocation("/keywords")}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          一覧に戻る
        </Button>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">キーワードが見つかりませんでした</p>
            <Button 
              variant="outline" 
              className="mt-4" 
              onClick={() => setLocation("/keywords")}
              data-testid="button-back-to-list"
            >
              一覧に戻る
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { keyword, status, aiOverview, citations, todo } = detail;

  return (
    <div className="p-6">
      <Button
        variant="ghost"
        onClick={() => setLocation("/keywords")}
        className="mb-4"
        data-testid="button-back"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        一覧に戻る
      </Button>

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-bold" data-testid="text-keyword-title">
              {keyword.keyword}
            </h1>
            <PriorityBadge priority={keyword.priority} />
          </div>
          <p className="text-sm text-muted-foreground flex items-center gap-2 flex-wrap">
            <span>{keyword.locale}</span>
            <span>•</span>
            <span>{keyword.location}</span>
            <span>•</span>
            <span>{keyword.device}</span>
          </p>
        </div>
        <Button
          onClick={() => checkMutation.mutate()}
          disabled={checkMutation.isPending}
          data-testid="button-check-now"
        >
          {checkMutation.isPending ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4 mr-2" />
          )}
          今すぐチェック
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatusCard
          title="AI Overview"
          value={status.aiOverviewPresent ? "表示あり" : "表示なし"}
          icon={Sparkles}
          positive={status.aiOverviewPresent}
        />
        <StatusCard
          title="自社引用"
          value={status.ownedCited === null ? "未設定" : status.ownedCited ? "引用あり" : "引用なし"}
          icon={Building2}
          positive={status.ownedCited ?? undefined}
        />
        <StatusCard
          title="引用数"
          value={`${status.citationsCount} サイト`}
          icon={Globe}
        />
        <StatusCard
          title="最終チェック"
          value={status.lastCheckedAt 
            ? new Date(status.lastCheckedAt).toLocaleString("ja-JP", {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })
            : "未チェック"}
          icon={Clock}
        />
      </div>

      {status.diff && (status.diff.aiOverview !== "SAME" || status.diff.citationsAdded > 0 || status.diff.citationsRemoved > 0) && (
        <Card className="mb-6 border-amber-500/30 bg-amber-500/5">
          <CardContent className="py-4">
            <div className="flex items-center gap-2 mb-3">
              <Info className="h-4 w-4 text-amber-500" />
              <span className="font-medium text-sm">前回からの変化</span>
            </div>
            <div className="flex flex-wrap gap-3 text-sm">
              {status.diff.aiOverview === "NEW" && (
                <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 dark:text-blue-400">
                  AI Overview 新規出現
                </Badge>
              )}
              {status.diff.citationsAdded > 0 && (
                <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
                  <ArrowUp className="h-3 w-3" />
                  <span>引用 +{status.diff.citationsAdded}</span>
                </div>
              )}
              {status.diff.citationsRemoved > 0 && (
                <div className="flex items-center gap-1 text-red-600 dark:text-red-400">
                  <ArrowDown className="h-3 w-3" />
                  <span>引用 -{status.diff.citationsRemoved}</span>
                </div>
              )}
              {status.diff.domainsAdded.length > 0 && (
                <span className="text-muted-foreground">
                  新規ドメイン: {status.diff.domainsAdded.join(", ")}
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {!status.aiOverviewPresent ? (
        <Card className="mb-6">
          <CardContent className="py-8">
            <div className="flex flex-col items-center text-center">
              <div className="h-16 w-16 rounded-full bg-green-500/10 flex items-center justify-center mb-4">
                <CheckCircle2 className="h-8 w-8 text-green-500" />
              </div>
              <h3 className="font-semibold text-lg mb-2">
                AI Overviewは表示されていません
              </h3>
              <p className="text-muted-foreground max-w-md">
                現在このキーワードではAI Overviewは表示されていません（正常です）。
                AI Overviewが出現した場合は自動的に検知されます。
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2 mb-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                AI Overview 本文
              </CardTitle>
              <CardDescription>
                Google検索結果に表示されている内容
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-80">
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  {aiOverview?.text ? (
                    <p className="whitespace-pre-wrap leading-relaxed">
                      {aiOverview.text}
                    </p>
                  ) : (
                    <p className="text-muted-foreground italic">
                      本文を取得できませんでした
                    </p>
                  )}
                </div>
                {aiOverview?.snippets && aiOverview.snippets.length > 0 && (
                  <div className="mt-4 pt-4 border-t">
                    <p className="text-xs font-medium text-muted-foreground mb-2">
                      特徴的なフレーズ
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {aiOverview.snippets.map((snippet, i) => (
                        <Badge key={i} variant="outline" className="text-xs">
                          {snippet}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold flex items-center gap-2">
                <Globe className="h-4 w-4" />
                引用元 ({citations.length}件)
              </h3>
            </div>
            <ScrollArea className="h-[420px]">
              <div className="space-y-3 pr-4">
                {citations.length === 0 ? (
                  <Card>
                    <CardContent className="py-8 text-center">
                      <p className="text-muted-foreground">
                        引用元が見つかりませんでした
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  citations.map((citation) => (
                    <CitationCard
                      key={citation.citationId}
                      citation={citation}
                      onViewMarkdown={(id) => {
                        setSelectedCitationId(id);
                        setMarkdownDialogOpen(true);
                      }}
                    />
                  ))
                )}
              </div>
            </ScrollArea>
          </div>
        </div>
      )}

      {todo.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-amber-500" />
              次にやること
            </CardTitle>
            <CardDescription>
              状況に基づいた推奨アクション
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {todo.map((item, i) => (
                <TodoItem key={i} todo={item} />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <MarkdownDialog
        citationId={selectedCitationId}
        open={markdownDialogOpen}
        onOpenChange={setMarkdownDialogOpen}
      />
    </div>
  );
}
