import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const SUPPORTED_GEMINI_MODELS = new Set([
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
]);

const envPath = join(process.cwd(), ".env");

if (existsSync(envPath)) {
  const envText = readFileSync(envPath, "utf8");
  for (const line of envText.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const equalsIndex = trimmed.indexOf("=");
    if (equalsIndex === -1) continue;
    const key = trimmed.slice(0, equalsIndex).trim();
    const rawValue = trimmed.slice(equalsIndex + 1).trim();
    const value = rawValue.replace(/^['"]|['"]$/g, "");
    if (!(key in process.env)) process.env[key] = value;
  }
}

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

const buildUserPrompt = (prompt, hasImage) => `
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

const resolveGeminiModel = (model) => {
  if (!model) return "gemini-2.5-flash";
  if (model.startsWith("google/")) {
    const normalized = model.replace("google/", "");
    return SUPPORTED_GEMINI_MODELS.has(normalized) ? normalized : "gemini-2.5-flash";
  }
  if (SUPPORTED_GEMINI_MODELS.has(model)) return model;
  return "gemini-2.5-flash";
};

const jsonResponse = (status, payload) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: corsHeaders,
  });

const parseGeneratedCode = (content) => {
  let cleaned = content.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    const jsonMatch = cleaned.match(/\{[\s\S]*"html"[\s\S]*"css"[\s\S]*"js"[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Could not parse generated code");
    return JSON.parse(jsonMatch[0]);
  }
};

const handler = async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const { prompt, model, image } = await request.json();
  if (!prompt || typeof prompt !== "string") {
    return jsonResponse(400, { error: "Missing prompt" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return jsonResponse(500, { error: "GEMINI_API_KEY is not configured in backend/.env" });
  }

  const geminiModel = resolveGeminiModel(model);
  const response = await fetch(`${GEMINI_API_BASE}/${geminiModel}:generateContent?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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
      return jsonResponse(429, { error: "Rate limit exceeded. Please try again in a moment." });
    }
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      return jsonResponse(response.status, {
        error: "Gemini API key is invalid or not authorized for this model.",
      });
    }
    console.error("Gemini API error:", response.status, errorPayload);
    return jsonResponse(500, { error: "Gemini generation failed" });
  }

  const data = await response.json();
  if (data.promptFeedback?.blockReason) {
    return jsonResponse(400, { error: `Prompt blocked: ${data.promptFeedback.blockReason}` });
  }

  const content = data.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("").trim();
  if (!content) {
    return jsonResponse(500, { error: "No content returned from AI" });
  }

  const code = parseGeneratedCode(content);
  if (
    !code ||
    typeof code !== "object" ||
    typeof code.html !== "string" ||
    typeof code.css !== "string" ||
    typeof code.js !== "string"
  ) {
    return jsonResponse(500, { error: "AI response was missing required code fields" });
  }

  return jsonResponse(200, { code, explanation: code.explanation || "" });
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host}`);
  if (url.pathname !== "/functions/v1/generate-code") {
    res.writeHead(404, corsHeaders);
    res.end(JSON.stringify({ error: "Not found" }));
    return;
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }

  const bodyText = Buffer.concat(chunks).toString("utf8") || "{}";

  try {
    const request = new Request(`http://${req.headers.host}${url.pathname}`, {
      method: req.method,
      headers: req.headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : bodyText,
    });
    const response = await handler(request);
    res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
    res.end(await response.text());
  } catch (error) {
    console.error("Local generate server error:", error);
    res.writeHead(500, corsHeaders);
    res.end(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }));
  }
});

const port = Number(process.env.PORT || 54321);
server.listen(port, "127.0.0.1", () => {
  console.log(`Local generate server listening on http://127.0.0.1:${port}/functions/v1/generate-code`);
});
