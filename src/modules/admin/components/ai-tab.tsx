"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { saveAiSettings, testAiSettings } from "@/modules/admin/actions";

type Settings = {
  provider: "anthropic" | "openai" | "azure_openai" | "ollama";
  baseUrl: string | null;
  model: string;
  enabled: boolean;
  hasKey: boolean;
} | null;

const MODEL_PLACEHOLDERS: Record<string, string> = {
  anthropic: "claude-sonnet-5",
  openai: "gpt-5.2",
  azure_openai: "your-deployment-name",
  ollama: "llama3.3",
};

export function AiTab({ settings }: { settings: Settings }) {
  const [pending, setPending] = useState(false);
  const [provider, setProvider] = useState(settings?.provider ?? "anthropic");
  const [enabled, setEnabled] = useState(settings?.enabled ?? true);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    const result = await saveAiSettings({
      provider,
      apiKey: String(form.get("apiKey") || "") || undefined,
      baseUrl: String(form.get("baseUrl") || "") || undefined,
      model: String(form.get("model")),
      enabled,
    });
    setPending(false);
    if (result?.serverError || result?.validationErrors) {
      toast.error(result.serverError ?? "Check the form");
      return;
    }
    toast.success("AI settings saved");
  }

  async function onTest() {
    setPending(true);
    const result = await testAiSettings({});
    setPending(false);
    if (result?.data?.ok) toast.success("Connection works");
    else toast.error(result?.data?.error ?? result?.serverError ?? "Connection failed");
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={onSubmit} className="max-w-md space-y-4">
          <p className="text-sm text-muted-foreground">
            Bring your own key. AI drafts executive summaries and finding
            narratives — always reviewed by an auditor before use. Features
            stay hidden until configured.
          </p>
          <div className="space-y-2">
            <Label htmlFor="ai-provider">Provider</Label>
            <NativeSelect
              id="ai-provider"
              value={provider}
              onChange={(e) => setProvider(e.target.value as typeof provider)}
            >
              <NativeSelectOption value="anthropic">Anthropic (Claude)</NativeSelectOption>
              <NativeSelectOption value="openai">OpenAI</NativeSelectOption>
              <NativeSelectOption value="azure_openai">Azure OpenAI</NativeSelectOption>
              <NativeSelectOption value="ollama">Ollama (local)</NativeSelectOption>
            </NativeSelect>
          </div>
          {provider !== "ollama" && (
            <div className="space-y-2">
              <Label htmlFor="ai-key">API key</Label>
              <Input
                id="ai-key"
                name="apiKey"
                type="password"
                placeholder={settings?.hasKey ? "•••••••• (stored — leave blank to keep)" : ""}
              />
              <p className="text-xs text-muted-foreground">
                Encrypted at rest with your APP_ENCRYPTION_KEY; never shown again.
              </p>
            </div>
          )}
          {(provider === "azure_openai" || provider === "ollama") && (
            <div className="space-y-2">
              <Label htmlFor="ai-base">Base URL</Label>
              <Input
                id="ai-base"
                name="baseUrl"
                defaultValue={settings?.baseUrl ?? ""}
                placeholder={
                  provider === "ollama"
                    ? "http://localhost:11434/v1"
                    : "https://your-resource.openai.azure.com"
                }
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="ai-model">Model</Label>
            <Input
              id="ai-model"
              name="model"
              required
              defaultValue={settings?.model ?? ""}
              placeholder={MODEL_PLACEHOLDERS[provider]}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={enabled} onCheckedChange={(v) => setEnabled(v === true)} />
            AI features enabled
          </label>
          <div className="flex gap-2">
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
            <Button type="button" variant="outline" disabled={pending} onClick={onTest}>
              Test connection
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
