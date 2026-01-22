import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import {
  Plus,
  Search,
  RefreshCw,
  Sparkles,
  Building2,
  ArrowUp,
  ArrowDown,
  Minus,
  AlertCircle,
  Loader2,
  Filter,
} from "lucide-react";
import type { KeywordsList, KeywordListItem, Priority, ChangeType } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertKeywordSchema, type InsertKeyword } from "@shared/schema";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

function PriorityBadge({ priority }: { priority: Priority }) {
  const config: Record<Priority, { variant: "default" | "secondary" | "outline"; label: string }> = {
    High: { variant: "default", label: "高" },
    Medium: { variant: "secondary", label: "中" },
    Low: { variant: "outline", label: "低" },
  };
  const c = config[priority];
  return <Badge variant={c.variant}>{c.label}</Badge>;
}

function ChangeIndicator({ change }: { change: ChangeType }) {
  if (change === "NEW") {
    return (
      <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 dark:text-blue-400">
        <Sparkles className="h-3 w-3 mr-1" />
        NEW
      </Badge>
    );
  }
  if (change === "CHANGE") {
    return (
      <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 dark:text-amber-400">
        <RefreshCw className="h-3 w-3 mr-1" />
        変化
      </Badge>
    );
  }
  if (change === "LOST") {
    return (
      <Badge variant="secondary" className="bg-red-500/10 text-red-600 dark:text-red-400">
        <ArrowDown className="h-3 w-3 mr-1" />
        消失
      </Badge>
    );
  }
  return <span className="text-muted-foreground">-</span>;
}

function KeywordRow({ 
  item, 
  onCheck, 
  isChecking,
  onClick 
}: { 
  item: KeywordListItem; 
  onCheck: (id: number) => void;
  isChecking: boolean;
  onClick: () => void;
}) {
  return (
    <TableRow 
      className="cursor-pointer hover-elevate" 
      onClick={onClick}
      data-testid={`row-keyword-${item.keywordId}`}
    >
      <TableCell className="font-medium max-w-xs truncate">
        {item.keyword}
      </TableCell>
      <TableCell>
        <PriorityBadge priority={item.priority} />
      </TableCell>
      <TableCell>
        {item.aiOverview ? (
          <Badge variant="secondary" className="bg-green-500/10 text-green-600 dark:text-green-400">
            <Sparkles className="h-3 w-3 mr-1" />
            あり
          </Badge>
        ) : (
          <span className="text-muted-foreground text-sm">なし</span>
        )}
      </TableCell>
      <TableCell>
        {item.ownedCited === null ? (
          <span className="text-muted-foreground text-sm">-</span>
        ) : item.ownedCited ? (
          <Badge variant="secondary" className="bg-primary/10 text-primary">
            <Building2 className="h-3 w-3 mr-1" />
            あり
          </Badge>
        ) : (
          <span className="text-muted-foreground text-sm">なし</span>
        )}
      </TableCell>
      <TableCell className="text-center">
        {item.citationsCount}
      </TableCell>
      <TableCell>
        <ChangeIndicator change={item.change} />
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {item.lastCheckedAt 
          ? new Date(item.lastCheckedAt).toLocaleDateString("ja-JP", {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })
          : "-"}
      </TableCell>
      <TableCell onClick={(e) => e.stopPropagation()}>
        <Button
          size="sm"
          variant="outline"
          disabled={isChecking}
          onClick={(e) => {
            e.stopPropagation();
            onCheck(item.keywordId);
          }}
          data-testid={`button-check-${item.keywordId}`}
        >
          {isChecking ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <RefreshCw className="h-3 w-3" />
          )}
          <span className="ml-1.5">チェック</span>
        </Button>
      </TableCell>
    </TableRow>
  );
}

function AddKeywordDialog({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm<InsertKeyword>({
    resolver: zodResolver(insertKeywordSchema),
    defaultValues: {
      keyword: "",
      priority: "Medium",
      locale: "ja-JP",
      location: "Tokyo, Japan",
      device: "desktop",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertKeyword) => {
      return apiRequest("POST", "/api/keywords", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/keywords"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({
        title: "キーワードを追加しました",
        description: "監視を開始します",
      });
      setOpen(false);
      form.reset();
      onSuccess();
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "キーワードの追加に失敗しました",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertKeyword) => {
    createMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-add-keyword">
          <Plus className="h-4 w-4 mr-2" />
          キーワード追加
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>新しいキーワードを追加</DialogTitle>
          <DialogDescription>
            監視したいキーワードを入力してください
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="keyword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>キーワード</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="例: 生成AI 導入 手順" 
                      {...field}
                      data-testid="input-keyword"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="priority"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>重要度</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-priority">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="High">高</SelectItem>
                      <SelectItem value="Medium">中</SelectItem>
                      <SelectItem value="Low">低</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button 
                type="submit" 
                disabled={createMutation.isPending}
                data-testid="button-submit-keyword"
              >
                {createMutation.isPending && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                追加
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function Keywords() {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const { toast } = useToast();
  const [checkingId, setCheckingId] = useState<number | null>(null);

  const { data: keywords, isLoading, refetch } = useQuery<KeywordsList>({
    queryKey: ["/api/keywords"],
  });

  const checkMutation = useMutation({
    mutationFn: async (keywordId: number) => {
      setCheckingId(keywordId);
      return apiRequest("POST", `/api/keywords/${keywordId}/check`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/keywords"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({
        title: "チェック完了",
        description: "キーワードの最新状態を取得しました",
      });
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "チェックに失敗しました",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setCheckingId(null);
    },
  });

  const filteredItems = keywords?.items.filter((item) => {
    const matchesSearch = item.keyword.toLowerCase().includes(search.toLowerCase());
    
    if (filter === "all") return matchesSearch;
    if (filter === "ai_overview") return matchesSearch && item.aiOverview;
    if (filter === "no_ai_overview") return matchesSearch && !item.aiOverview;
    if (filter === "owned") return matchesSearch && item.ownedCited;
    if (filter === "not_owned") return matchesSearch && item.ownedCited === false;
    if (filter === "changed") return matchesSearch && item.change !== "NONE" && item.change !== "SAME";
    if (filter === "high") return matchesSearch && item.priority === "High";
    return matchesSearch;
  }) || [];

  return (
    <div className="p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-keywords-title">
            キーワード一覧
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            監視中のキーワードと状態を確認できます
          </p>
        </div>
        <AddKeywordDialog onSuccess={() => refetch()} />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="キーワードを検索..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                data-testid="input-search"
              />
            </div>
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-full sm:w-48" data-testid="select-filter">
                <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">すべて</SelectItem>
                <SelectItem value="ai_overview">AI Overviewあり</SelectItem>
                <SelectItem value="no_ai_overview">AI Overviewなし</SelectItem>
                <SelectItem value="owned">自社引用あり</SelectItem>
                <SelectItem value="not_owned">自社引用なし</SelectItem>
                <SelectItem value="changed">変化あり</SelectItem>
                <SelectItem value="high">重要度 高</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Search className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground font-medium">
                {keywords?.items.length === 0 
                  ? "まだキーワードが登録されていません"
                  : "条件に一致するキーワードがありません"}
              </p>
              <p className="text-sm text-muted-foreground/70 mt-1">
                {keywords?.items.length === 0 
                  ? "「キーワード追加」ボタンから登録できます"
                  : "検索条件を変更してください"}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>キーワード</TableHead>
                    <TableHead>重要度</TableHead>
                    <TableHead>AI Overview</TableHead>
                    <TableHead>自社引用</TableHead>
                    <TableHead className="text-center">引用数</TableHead>
                    <TableHead>変化</TableHead>
                    <TableHead>最終チェック</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.map((item) => (
                    <KeywordRow
                      key={item.keywordId}
                      item={item}
                      onCheck={(id) => checkMutation.mutate(id)}
                      isChecking={checkingId === item.keywordId}
                      onClick={() => setLocation(`/keywords/${item.keywordId}`)}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {keywords && keywords.total > 0 && (
        <div className="mt-4 text-sm text-muted-foreground text-center">
          {filteredItems.length} / {keywords.total} 件表示
        </div>
      )}
    </div>
  );
}
