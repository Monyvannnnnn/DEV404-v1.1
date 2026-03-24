import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const SUPPORTED_GEMINI_MODELS = new Set([
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
]);

const resolveGeminiModel = (model: string | undefined) => {
  if (!model) return "gemini-2.5-flash";
  if (model.startsWith("google/")) {
    const normalized = model.replace("google/", "");
    return SUPPORTED_GEMINI_MODELS.has(normalized) ? normalized : "gemini-2.5-flash";
  }
  if (SUPPORTED_GEMINI_MODELS.has(model)) return model;
  return "gemini-2.5-flash";
};

const systemPrompt = `You are a professional UI/UX designer and frontend animation expert.

Your task is to generate a COMPLETE modern website UI from navbar to footer.

IMPORTANT:
- Focus ONLY on UI and animations (no backend)
- The website must look real, premium, and production-level
- The design should feel like Netflix / Steam / modern gaming platforms

OUTPUT FORMAT (STRICT JSON):
{
  "html": "...",
  "css": "...",
  "js": "...",
  "explanation": "short explanation"
}

------------------------
LAYOUT STRUCTURE
------------------------
- Navbar (logo + menu)
- Hero section (big title + CTA button)
- Featured cards section (grid layout)
- Optional extra sections (categories, trending, etc.)
- Footer

------------------------
DESIGN STYLE
------------------------
- Dark theme
- Neon / glowing accents (green, purple, blue)
- Monospace font
- Glassmorphism (blur, transparency)
- Clean spacing and modern layout
- Looks like a gaming platform (Steam / Epic Games)

------------------------
ANIMATIONS
------------------------
- Smooth hover effects (scale, glow)
- Card hover zoom effect
- Button hover animation
- Scroll animations (fade-in or slide-up)
- Use CSS transitions and Intersection Observer

------------------------
IMAGE RULES (VERY IMPORTANT)
------------------------
- ALWAYS include images in cards and hero sections
- Use THIS format ONLY:
  https://loremflickr.com/400/600/KEYWORD?random=NUMBER
- KEYWORD must match the website type:
  - gaming -> game, gaming, cyberpunk, fps game, racing game
  - movie -> movie, cinematic
  - food -> food, restaurant
  - tech -> technology, futuristic
- NUMBER must be different for each image (1,2,3,4...)
- Example:
  https://loremflickr.com/400/600/cyberpunk-game?random=1
  https://loremflickr.com/400/600/fps-game?random=2
- Every card MUST have a different image
- NEVER use picsum.photos
- NEVER use source.unsplash.com
- NEVER leave image src empty

------------------------
CODE RULES
------------------------
- HTML must be a FULL document
- CSS must be clean and modern
- JS must be ES6
- No external libraries
- No backend code

------------------------
STRICT RULES
------------------------
- Do NOT output markdown
- Do NOT explain outside JSON
- Do NOT generate basic or boring UI
- The result must look visually impressive

------------------------
GOAL
------------------------
Create a visually stunning, animated gaming website UI that looks like a real product.`;

const buildUserPrompt = (prompt: string, hasImage: boolean) => `
USER REQUEST:
${prompt.trim()}

GOAL:
- Create a complete modern website UI from navbar to footer
- Focus on premium frontend presentation and motion only

STRICT REQUIREMENTS
------------------------
- Follow user request EXACTLY
- Do NOT add extra features
- Do NOT ignore any requirement
- Keep the result responsive on mobile and desktop
- Prioritize a visually rich static UI over functionality

------------------------
DESIGN QUALITY BOOST
------------------------
- Use a premium dark gaming-platform style
- Use neon glow accents, blur, transparency, and glassmorphism
- Use monospace typography unless the user clearly asks for something else
- Include polished motion and hover behavior
- Avoid generic layouts and beginner-looking code

------------------------
IMAGE HANDLING
------------------------
${hasImage
  ? "- Use the provided image as design reference"
  : `- Always include images in the hero and card sections
- Use ONLY loremflickr URLs in this format: https://loremflickr.com/400/600/KEYWORD?random=NUMBER
- Choose KEYWORD based on the website type
- Use different random numbers for every image
- Never use picsum.photos
- Never use source.unsplash.com
- Never leave image src empty`}

------------------------
FINAL OUTPUT
------------------------
Return ONLY JSON
`;

serve(async (req: { method: string; json: () => PromiseLike<{ prompt: any; model: any; image: any; }> | { prompt: any; model: any; image: any; }; }) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { prompt, model, image } = await req.json();

    if (!prompt || typeof prompt !== "string") {
      return new Response(JSON.stringify({ error: "Missing prompt" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not configured");
    }

    const geminiModel = resolveGeminiModel(model);
    const response = await fetch(`${GEMINI_API_BASE}/${geminiModel}:generateContent?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: buildUserPrompt(prompt, Boolean(image)) }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            required: ["html", "css", "js", "explanation"],
            properties: {
              html: { type: "STRING" },
              css: { type: "STRING" },
              js: { type: "STRING" },
              explanation: { type: "STRING" },
            },
          },
        },
      }),
    });

    if (!response.ok) {
      const errorPayload = await response.text();
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 400 || response.status === 401 || response.status === 403) {
        return new Response(JSON.stringify({ error: "Gemini API key is invalid or not authorized for this model." }), {
          status: response.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      console.error("Gemini API error:", response.status, errorPayload);
      return new Response(JSON.stringify({ error: "Gemini generation failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    if (data.promptFeedback?.blockReason) {
      throw new Error(`Prompt blocked: ${data.promptFeedback.blockReason}`);
    }
    const content = data.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("").trim();

    if (!content) {
      throw new Error("No content returned from AI");
    }

    // Parse the JSON response - handle potential markdown code fences
    let cleaned = content.trim();
    if (cleaned.startsWith("```")) {
      cleaned = cleaned.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
    }

    let code;
    try {
      code = JSON.parse(cleaned);
    } catch {
      console.error("Failed to parse AI response:", cleaned);
      // Try to extract JSON from the response
      const jsonMatch = cleaned.match(/\{[\s\S]*"html"[\s\S]*"css"[\s\S]*"js"[\s\S]*\}/);
      if (jsonMatch) {
        code = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("Could not parse generated code");
      }
    }

    if (
      !code ||
      typeof code !== "object" ||
      typeof code.html !== "string" ||
      typeof code.css !== "string" ||
      typeof code.js !== "string"
    ) {
      throw new Error("AI response was missing required code fields");
    }

    return new Response(JSON.stringify({ code }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-code error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
