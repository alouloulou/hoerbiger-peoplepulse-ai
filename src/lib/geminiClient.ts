export interface GeminiResult {
  data: string;
  modelUsed: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
}

const FALLBACK_MODELS = [
  "gemini-3.1-flash-lite",
  "gemini-3.1-flash-lite-preview",
  "gemini-3-flash-preview",
  "gemini-3.6-flash",
  "gemini-3.7-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
  "gemini-3.5-flash-lite",
];

function getApiKey(): string {
  return (process.env.API_KEY || process.env.GEMINI_API_KEY || "").trim();
}

export async function callGemini(
  systemPrompt: string,
  userPrompt: string,
  options?: { requestedModel?: string; jsonMode?: boolean; temperature?: number }
): Promise<GeminiResult> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("Missing API_KEY in .env.local");

  const requested = options?.requestedModel || "gemini-3.1-flash-lite";
  const candidates = [requested, ...FALLBACK_MODELS.filter((m) => m !== requested)];
  const jsonMode = options?.jsonMode ?? false;
  const temperature = options?.temperature ?? 0.25;

  let lastError = "Unknown Gemini error";

  for (const model of candidates) {
    const start = Date.now();
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature,
            maxOutputTokens: 2200,
            ...(jsonMode ? { responseMimeType: "application/json" } : {}),
          },
        }),
        signal: AbortSignal.timeout(30000),
      });

      if (!resp.ok) {
        const errText = await resp.text();
        lastError = `HTTP ${resp.status} (${model}): ${errText.slice(0, 160)}`;
        if (resp.status === 429 || resp.status === 503 || resp.status === 404) continue;
        throw new Error(lastError);
      }

      const json = await resp.json();
      const rawText: string =
        json?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text || "")
          .join("")
          .trim() || "";
      if (!rawText) {
        lastError = `Empty response from ${model}`;
        continue;
      }

      let cleaned = jsonMode
        ? rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim()
        : rawText;

      if (jsonMode) {
        const first = cleaned.indexOf("{");
        const last = cleaned.lastIndexOf("}");
        if (first >= 0 && last > first) cleaned = cleaned.slice(first, last + 1);
        try {
          JSON.parse(cleaned);
        } catch (parseErr) {
          lastError = `Invalid JSON from ${model}: ${
            parseErr instanceof Error ? parseErr.message : String(parseErr)
          }`;
          continue;
        }
      }

      return {
        data: cleaned,
        modelUsed: model,
        latencyMs: Date.now() - start,
        inputTokens: json?.usageMetadata?.promptTokenCount || 0,
        outputTokens: json?.usageMetadata?.candidatesTokenCount || 0,
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  throw new Error(`All Gemini models failed. Last error: ${lastError}`);
}
