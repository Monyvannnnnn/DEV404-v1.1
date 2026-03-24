import { supabase } from "@/integrations/supabase/client";

const LOCAL_GENERATE_URL = import.meta.env.VITE_LOCAL_GENERATE_URL;

interface GeneratePayload {
  prompt: string;
  model: string;
  image?: string;
}

export const invokeGenerateCode = async (payload: GeneratePayload) => {
  if (LOCAL_GENERATE_URL) {
    const response = await fetch(LOCAL_GENERATE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      throw new Error(
        data && typeof data.error === "string" && data.error.trim()
          ? data.error
          : `Local generate request failed with status ${response.status}`,
      );
    }

    return { data, error: null };
  }

  return supabase.functions.invoke("generate-code", {
    body: payload,
  });
};
