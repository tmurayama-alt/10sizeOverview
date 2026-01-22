import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Search, 
  Building2, 
  TrendingUp, 
  RefreshCw, 
  AlertTriangle,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  XCircle,
  AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import type { Dashboard, Alert } from "@shared/schema";

function KPICard({ 
  title, 
  value, 
  subtitle, 
  icon: Icon, 
  testId 
}: { 
  title: string; 
  value: number | string | null; 
  subtitle?: string; 
  icon: any;
  testId: string;
}) {
  return (
    <Card className="hover-elevate" data-testid={testId}>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold" data-testid={`${testId}-value`}>
          {value ?? "-"}
        </div>
        {subtitle && (
          <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}

function AlertItem({ alert, onClick }: { alert: Alert; onClick: () => void }) {
  const typeConfig: Record<string, { color: string; icon: any; label: string }> = {
    NEW: { color: "bg-blue-500/10 text-blue-600 dark:text-blue-400", icon: Sparkles, label: "新規出現" },
    CHANGE: { color: "bg-amber-500/10 text-amber-600 dark:text-amber-400", icon: RefreshCw, label: "変化あり" },
    LOST: { color: "bg-red-500/10 text-red-600 dark:text-red-400", icon: XCircle, label: "引用消失" },
    ERROR: { color: "bg-destructive/10 text-destructive", icon: AlertTriangle, label: "エラー" },
  };

  const config = typeConfig[alert.type] || typeConfig.ERROR;
  const Icon = config.icon;

  return (
    <div 
      className="flex items-start gap-3 p-3 rounded-md hover-elevate cursor-pointer border border-transparent hover:border-border"
      onClick={onClick}
      data-testid={`alert-item-${alert.keywordId}`}
    >
      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${config.color}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium text-sm truncate">{alert.keyword}</span>
          <Badge variant="secondary" className="text-xs">
            {config.label}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
          {alert.message}
        </p>
        <p className="text-xs text-muted-foreground/70 mt-1">
          {new Date(alert.detectedAt).toLocaleDateString("ja-JP")}
        </p>
      </div>
      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {[...Array(6)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-4" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-24 mt-2" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-32" />
          </CardHeader>
          <CardContent className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-32" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function Overview() {
  const [, setLocation] = useLocation();
  
  const { data: dashboard, isLoading, error } = useQuery<Dashboard>({
    queryKey: ["/api/dashboard"],
  });

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">概要</h1>
          <p className="text-muted-foreground text-sm mt-1">
            AI Overviewの出現状況を確認できます
          </p>
        </div>
        <OverviewSkeleton />
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">概要</h1>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">データの読み込みに失敗しました</p>
            <Button variant="outline" className="mt-4" onClick={() => window.location.reload()} data-testid="button-reload-dashboard">
              再読み込み
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { kpi, alerts, weeklySummary } = dashboard;

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold" data-testid="text-overview-title">概要</h1>
        <p className="text-muted-foreground text-sm mt-1">
          AI Overviewの出現状況と変化を確認できます
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 mb-6">
        <KPICard
          title="監視キーワード数"
          value={kpi.keywordsTotal}
          icon={Search}
          testId="kpi-keywords-total"
        />
        <KPICard
          title="AI Overview出現"
          value={kpi.aiOverviewKeywords}
          subtitle={`${kpi.keywordsTotal > 0 ? Math.round((kpi.aiOverviewKeywords / kpi.keywordsTotal) * 100) : 0}%`}
          icon={Sparkles}
          testId="kpi-ai-overview"
        />
        <KPICard
          title="自社引用"
          value={kpi.ownedCitedKeywords}
          icon={Building2}
          testId="kpi-owned-cited"
        />
        <KPICard
          title="新規出現（7日）"
          value={kpi.newAiOverview7d}
          icon={TrendingUp}
          testId="kpi-new-7d"
        />
        <KPICard
          title="変化あり（7日）"
          value={kpi.changedCitations7d}
          icon={RefreshCw}
          testId="kpi-changed-7d"
        />
        <KPICard
          title="エラー（7日）"
          value={kpi.errors7d}
          icon={AlertTriangle}
          testId="kpi-errors-7d"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-primary" />
              要対応アラート
            </CardTitle>
            <CardDescription>
              確認が必要なキーワードがあります
            </CardDescription>
          </CardHeader>
          <CardContent>
            {alerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="h-10 w-10 text-green-500 mb-3" />
                <p className="text-sm font-medium">対応が必要な項目はありません</p>
                <p className="text-xs text-muted-foreground mt-1">
                  すべてのキーワードが正常に監視されています
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {alerts.map((alert, i) => (
                  <AlertItem 
                    key={i} 
                    alert={alert} 
                    onClick={() => setLocation(`/keywords/${alert.keywordId}`)}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              週次サマリー
            </CardTitle>
            <CardDescription>
              今週の状況をまとめて確認
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <p className="text-sm leading-relaxed" data-testid="text-weekly-summary">
                {weeklySummary.text}
              </p>
              {weeklySummary.highlights.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    ハイライト
                  </p>
                  <ul className="space-y-1.5 list-none p-0 m-0">
                    {weeklySummary.highlights.map((highlight, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm p-0 m-0">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary mt-2 shrink-0" />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="mt-4 pt-4 border-t">
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => {
                  const text = `${weeklySummary.text}\n\nハイライト:\n${weeklySummary.highlights.map(h => `- ${h}`).join('\n')}`;
                  navigator.clipboard.writeText(text);
                }}
                data-testid="button-copy-summary"
              >
                レポートをコピー
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
