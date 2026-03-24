import { useState } from "react";
import { toast } from "sonner";
import { DEFAULT_AI_MODEL, MODEL_LABELS, MODEL_MAP, type AIModel } from "@/lib/ai-models";
import { invokeGenerateCode } from "@/lib/generate-client";
import { resolveGenerateErrorMessage } from "@/lib/generate-code";

export interface ChatSession {
  id: string;
  prompt: string;
  timestamp: Date;
  model: string;
}

export interface GeneratedCode {
  html: string;
  css: string;
  js: string;
}

export function useCodeGenerator() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentCode, setCurrentCode] = useState<GeneratedCode | null>(null);
  const [selectedModel, setSelectedModel] = useState<AIModel>(DEFAULT_AI_MODEL);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<"html" | "css" | "js" | "preview">("html");

  const generate = async (prompt: string) => {
    setIsGenerating(true);

    const session: ChatSession = {
      id: crypto.randomUUID(),
      prompt,
      timestamp: new Date(),
      model: MODEL_LABELS[selectedModel],
    };

    try {
      const { data, error } = await invokeGenerateCode({ prompt, model: MODEL_MAP[selectedModel] });

      if (error) throw error;

      if (data?.error) {
        throw new Error(data.error);
      }

      if (!data?.code?.html) {
        throw new Error("Invalid response from AI");
      }

      const code: GeneratedCode = {
        html: data.code.html || "",
        css: data.code.css || "",
        js: data.code.js || "",
      };

      setCurrentCode(code);
      setSessions((prev) => [session, ...prev]);
      setActiveTab("html");
    } catch (err) {
      console.error("Generation error:", err);
      toast.error(await resolveGenerateErrorMessage(err));
    } finally {
      setIsGenerating(false);
    }
  };

  return {
    sessions,
    currentCode,
    selectedModel,
    setSelectedModel,
    isGenerating,
    activeTab,
    setActiveTab,
    generate,
  };
}
