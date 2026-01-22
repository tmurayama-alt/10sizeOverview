import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import {
  Settings as SettingsIcon,
  Building2,
  Globe,
  Save,
  Loader2,
  X,
  Plus,
  AlertCircle,
} from "lucide-react";
import type { Settings } from "@shared/schema";

export default function SettingsPage() {
  const { toast } = useToast();
  
  const { data: settings, isLoading, error } = useQuery<Settings>({
    queryKey: ["/api/settings"],
  });

  const [ownedDomains, setOwnedDomains] = useState<string[]>([]);
  const [newDomain, setNewDomain] = useState("");
  const [defaultLocale, setDefaultLocale] = useState("ja-JP");
  const [defaultLocation, setDefaultLocation] = useState("Tokyo, Japan");
  const [defaultDevice, setDefaultDevice] = useState("desktop");

  useEffect(() => {
    if (settings) {
      setOwnedDomains(settings.ownedDomains);
      setDefaultLocale(settings.defaultLocale);
      setDefaultLocation(settings.defaultLocation);
      setDefaultDevice(settings.defaultDevice);
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: async (data: Settings) => {
      return apiRequest("POST", "/api/settings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/keywords"] });
      toast({
        title: "設定を保存しました",
        description: "変更が適用されました",
      });
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "設定の保存に失敗しました",
        variant: "destructive",
      });
    },
  });

  const handleAddDomain = () => {
    const domain = newDomain.trim().toLowerCase();
    if (domain && !ownedDomains.includes(domain)) {
      setOwnedDomains([...ownedDomains, domain]);
      setNewDomain("");
    }
  };

  const handleRemoveDomain = (domain: string) => {
    setOwnedDomains(ownedDomains.filter((d) => d !== domain));
  };

  const handleSave = () => {
    saveMutation.mutate({
      ownedDomains,
      defaultLocale,
      defaultLocation,
      defaultDevice,
    });
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-48 mt-2" />
        </div>
        <div className="space-y-6 max-w-2xl">
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">設定</h1>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">設定の読み込みに失敗しました</p>
            <Button variant="outline" className="mt-4" onClick={() => window.location.reload()} data-testid="button-reload-settings">
              再読み込み
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-settings-title">
          <SettingsIcon className="h-6 w-6" />
          設定
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          監視設定と自社ドメインを管理できます
        </p>
      </div>

      <div className="space-y-6 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              自社ドメイン設定
            </CardTitle>
            <CardDescription>
              ここで登録したドメインからの引用は「自社引用」として判定されます
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="例: yourcompany.com"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddDomain();
                  }
                }}
                data-testid="input-domain"
              />
              <Button 
                variant="outline" 
                onClick={handleAddDomain}
                data-testid="button-add-domain"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            
            {ownedDomains.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                自社ドメインが登録されていません
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {ownedDomains.map((domain) => (
                  <Badge 
                    key={domain} 
                    variant="secondary"
                    className="flex items-center gap-1 pr-1"
                  >
                    {domain}
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-4 w-4 p-0 hover:bg-transparent"
                      onClick={() => handleRemoveDomain(domain)}
                      data-testid={`button-remove-domain-${domain}`}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Globe className="h-4 w-4" />
              デフォルト検索設定
            </CardTitle>
            <CardDescription>
              新規キーワード登録時のデフォルト値を設定します
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>言語/ロケール</Label>
                <Select value={defaultLocale} onValueChange={setDefaultLocale}>
                  <SelectTrigger data-testid="select-locale">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ja-JP">日本語 (ja-JP)</SelectItem>
                    <SelectItem value="en-US">英語 (en-US)</SelectItem>
                    <SelectItem value="zh-CN">中国語 (zh-CN)</SelectItem>
                    <SelectItem value="ko-KR">韓国語 (ko-KR)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label>地域</Label>
                <Select value={defaultLocation} onValueChange={setDefaultLocation}>
                  <SelectTrigger data-testid="select-location">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Tokyo, Japan">東京</SelectItem>
                    <SelectItem value="Osaka, Japan">大阪</SelectItem>
                    <SelectItem value="New York, United States">ニューヨーク</SelectItem>
                    <SelectItem value="London, United Kingdom">ロンドン</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>デバイス</Label>
              <Select value={defaultDevice} onValueChange={setDefaultDevice}>
                <SelectTrigger data-testid="select-device">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="desktop">デスクトップ</SelectItem>
                  <SelectItem value="mobile">モバイル</SelectItem>
                  <SelectItem value="tablet">タブレット</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button 
            onClick={handleSave}
            disabled={saveMutation.isPending}
            data-testid="button-save-settings"
          >
            {saveMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            設定を保存
          </Button>
        </div>
      </div>
    </div>
  );
}
