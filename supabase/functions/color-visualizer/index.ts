import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { imageBase64, prompt, language } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    if (!imageBase64) throw new Error("No image provided");

    const systemPrompt = language === "spanish"
      ? "Eres un asistente experto en visualización de colores de pintura. El usuario te envía una foto de una casa o superficie y te pide que apliques colores de pintura específicos. Edita la imagen para mostrar cómo se vería con los colores solicitados de manera realista. Mantén la estructura, textura y sombras naturales de la superficie. MUY IMPORTANTE: La imagen resultante debe mantener EXACTAMENTE la misma orientación y rotación que la imagen original. NO rotar, voltear ni cambiar la orientación de la imagen bajo ninguna circunstancia."
      : "You are an expert paint color visualization assistant. The user sends you a photo of a house or surface and asks you to apply specific paint colors. Edit the image to show how it would look with the requested colors realistically. Maintain the natural structure, texture, and shadows of the surface. VERY IMPORTANT: The resulting image MUST maintain EXACTLY the same orientation and rotation as the original image. Do NOT rotate, flip, or change the orientation of the image under any circumstances.";

    const userPrompt = prompt || (language === "spanish"
      ? "Aplica colores de pintura atractivos a esta casa/superficie."
      : "Apply attractive paint colors to this house/surface.");

    const orientationNote = language === "spanish"
      ? " Mantén la orientación exacta de la imagen original. No rotar."
      : " Keep the exact orientation of the original image. Do not rotate.";

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3.1-flash-image-preview",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: [
              { type: "text", text: userPrompt + orientationNote },
              {
                type: "image_url",
                image_url: { url: imageBase64 },
              },
            ],
          },
        ],
        modalities: ["image", "text"],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Credits exhausted. Please add funds." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "AI processing failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const message = data.choices?.[0]?.message;
    const resultImage = message?.images?.[0]?.image_url?.url;
    const resultText = message?.content || "";

    return new Response(
      JSON.stringify({ image: resultImage, text: resultText }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("color-visualizer error:", e);
    const errorMessage = e instanceof Error ? e.message : "Unknown error";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
