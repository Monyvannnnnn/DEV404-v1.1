import { FunctionsHttpError } from "@supabase/supabase-js";

const parseErrorPayload = async (response: Response) => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

export const resolveGenerateErrorMessage = async (error: unknown) => {
  if (error instanceof FunctionsHttpError) {
    const response = error.context as Response;
    const payload = await parseErrorPayload(response);
    const payloadError =
      payload && typeof payload.error === "string" && payload.error.trim()
        ? payload.error.trim()
        : null;

    if (response.status === 404) {
      return "The generate-code function is not available. Deploy or serve the Supabase function from backend/supabase/functions/generate-code.";
    }

    if (response.status === 401 || response.status === 403) {
      return payloadError || "Supabase rejected the request. Check your publishable key and function access settings.";
    }

    if (response.status === 500) {
      return payloadError || "The backend failed while generating code. Check the function logs and GEMINI_API_KEY secret.";
    }

    if (payloadError) {
      return payloadError;
    }
  }

  return error instanceof Error ? error.message : "Generation failed";
};
