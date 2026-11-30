import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

class BadRequestError extends Error {}

serve(async (req) => {
  try {
    if (req.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (req.method !== "POST") {
      throw new BadRequestError("Method not allowed");
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      throw new BadRequestError("Request body must be valid JSON");
    }
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      throw new BadRequestError("Request body must be a JSON object");
    }
    const payload = body as Record<string, unknown>;
    const imageBase64 = payload.imageBase64;
    const mimeType = payload.mimeType;

    if (typeof imageBase64 !== "string" || !imageBase64) {
      throw new BadRequestError("No image provided");
    }
    if (typeof mimeType !== "string" || !/^image\/(jpeg|png|webp)$/.test(mimeType)) {
      throw new BadRequestError("Unsupported image type");
    }

    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured");
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [
              {
                text: "Estimate the room's interior wall area and ceiling area in square feet from this photo. Estimate the number of visible doors and windows combined. Return only the requested measurements as JSON. If the photo does not provide enough information to estimate reliably, make a reasonable conservative estimate.",
              },
              { inline_data: { mime_type: mimeType, data: imageBase64 } },
            ],
          }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                wallArea: { type: "NUMBER" },
                ceilingArea: { type: "NUMBER" },
                doorsWindows: { type: "INTEGER" },
              },
              required: ["wallArea", "ceilingArea", "doorsWindows"],
            },
          },
        }),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Gemini API error:", response.status, errorText);
      throw new Error(`Gemini API request failed (${response.status})`);
    }

    const result = await response.json();
    const resultText = result.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof resultText !== "string") {
      throw new Error("Gemini did not return room measurements");
    }

    const measurements = JSON.parse(resultText);
    const { wallArea, ceilingArea, doorsWindows } = measurements;
    if (
      !Number.isFinite(wallArea) || wallArea < 0 ||
      !Number.isFinite(ceilingArea) || ceilingArea < 0 ||
      !Number.isInteger(doorsWindows) || doorsWindows < 0
    ) {
      throw new Error("Gemini returned invalid room measurements");
    }

    return new Response(JSON.stringify({ wallArea, ceilingArea, doorsWindows }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("analyze-room-photo error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: error instanceof BadRequestError ? 400 : 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
