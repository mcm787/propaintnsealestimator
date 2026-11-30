import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Download } from "lucide-react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  image?: string;
}

interface ColorVisualizerProps {
  onAIImageGenerated?: (image: string) => void;
}

const ColorVisualizer = ({ onAIImageGenerated }: ColorVisualizerProps) => {
  const { language } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
  };

  const downloadImage = (dataUrl: string, filename: string) => {
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImageUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error(language === "spanish" ? "La imagen es muy grande (max 10MB)" : "Image too large (max 10MB)");
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const base64 = ev.target?.result as string;
      setUploadedImage(base64);
    };
    reader.readAsDataURL(file);
  }, [language]);

  const sendMessage = async () => {
    if (!uploadedImage && !inputText.trim()) {
      toast.error(language === "spanish" ? "Suba una foto y escriba qué colores desea" : "Upload a photo and describe the colors you want");
      return;
    }

    if (!uploadedImage) {
      toast.error(language === "spanish" ? "Por favor suba una foto primero" : "Please upload a photo first");
      return;
    }

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      text: inputText || (language === "spanish" ? "Aplica colores a esta imagen" : "Apply colors to this image"),
      image: uploadedImage
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setIsLoading(true);
    scrollToBottom();

    try {
      const { data, error } = await supabase.functions.invoke("color-visualizer", {
        body: {
          imageBase64: uploadedImage,
          prompt: userMsg.text,
          language
        }
      });

      if (error) throw error;

      if (data?.error) {
        throw new Error(data.error);
      }

      const assistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        text: data?.text || (language === "spanish" ? "Aquí está tu visualización:" : "Here's your visualization:"),
        image: data?.image
      };

      setMessages((prev) => [...prev, assistantMsg]);

      // Notify parent about the new AI-generated image
      if (data?.image && onAIImageGenerated) {
        onAIImageGenerated(data.image);
      }
    } catch (err: any) {
      console.error("Color visualizer error:", err);
      const errorMsg = err?.message || "Unknown error";
      toast.error(language === "spanish" ? `Error: ${errorMsg}` : `Error: ${errorMsg}`);

      setMessages((prev) => [
      ...prev,
      {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        text: language === "spanish" ? `Lo siento, hubo un error procesando la imagen. ${errorMsg}` : `Sorry, there was an error processing the image. ${errorMsg}`
      }]
      );
    } finally {
      setIsLoading(false);
      scrollToBottom();
    }
  };

  const clearChat = () => {
    setMessages([]);
    setUploadedImage(null);
    setInputText("");
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="rounded-2xl border border-border/50 bg-card shadow-[var(--shadow-elevated)] overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-border/50 flex items-center justify-between bg-muted/30">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
              {language === "spanish" ? "Visualizador de Colores AI" : "AI Color Visualizer"}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {language === "spanish" ?
              "Suba una foto y describa los colores que desea aplicar" :
              "Upload a photo and describe the colors you want to apply"}
            </p>
          </div>
          {messages.length > 0 &&
          <Button variant="ghost" size="sm" onClick={clearChat} className="text-xs font-semibold text-muted-foreground hover:text-foreground">
              {language === "spanish" ? "Limpiar" : "Clear"}
            </Button>
          }
        </div>

        {/* Chat Messages */}
        <div className="min-h-[240px] max-h-[500px] overflow-y-auto space-y-4 p-4 sm:p-6">
          {messages.length === 0 &&
          <div className="flex flex-col items-center justify-center h-[200px] text-muted-foreground text-sm text-center gap-3">
              <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center text-3xl">
                UPLOAD PICTURE 
              </div>
              <p className="max-w-xs">
                {language === "spanish" ?
              "Suba una foto y escriba los colores que quiere ver aplicados" :
              "Upload a photo and type the colors you want to see applied"}
              </p>
            </div>
          }

          {messages.map((msg) =>
          <div
            key={msg.id}
            className={`flex flex-col gap-2 ${msg.role === "user" ? "items-end" : "items-start"}`}>
            
              <div
              className={`max-w-[85%] rounded-2xl p-3.5 ${
              msg.role === "user" ?
              "bg-primary text-primary-foreground rounded-br-sm" :
              "bg-muted/50 border border-border/50 rounded-bl-sm"}`
              }>
              
                <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                {msg.image &&
              <div className="relative mt-2.5 group">
                    <img
                  src={msg.image}
                  alt={msg.role === "user" ? "Uploaded" : "AI Result"}
                  className="rounded-xl max-w-full max-h-[300px] object-contain" />
                
                    <Button
                  variant="secondary"
                  size="sm"
                  className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg shadow-md h-8 px-2.5 gap-1.5 text-xs font-semibold"
                  onClick={() => downloadImage(msg.image!, `color-visualizer-${msg.id}.png`)}>
                  
                      <Download className="w-3.5 h-3.5" />
                      {language === "spanish" ? "Descargar" : "Download"}
                    </Button>
                  </div>
              }
              </div>
            </div>
          )}

          {isLoading &&
          <div className="flex items-start">
              <div className="bg-muted/50 border border-border/50 rounded-2xl rounded-bl-sm p-3.5">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 bg-primary/70 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-primary/70 rounded-full animate-bounce" style={{ animationDelay: "0.15s" }} />
                  <div className="w-2 h-2 bg-primary/70 rounded-full animate-bounce" style={{ animationDelay: "0.3s" }} />
                  <span className="text-xs text-muted-foreground ml-2 font-medium">
                    {language === "spanish" ? "Procesando..." : "Processing..."}
                  </span>
                </div>
              </div>
            </div>
          }

          <div ref={chatEndRef} />
        </div>

        {/* Upload Preview */}
        {uploadedImage &&
        <div className="px-4 sm:px-6 pb-2">
            <div className="relative inline-block">
              <img src={uploadedImage} alt="Preview" className="h-14 rounded-xl border border-border/50 object-cover shadow-sm" />
              <button
              onClick={() => {
                setUploadedImage(null);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-destructive text-destructive-foreground rounded-full text-[10px] flex items-center justify-center shadow-md font-bold">
              
                ×
              </button>
            </div>
          </div>
        }

        {/* Input Area */}
        <div className="p-3 sm:p-4 border-t border-border/50 bg-muted/20">
          <div className="flex gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload} />
            
            <Button
              variant="outline"
              size="icon"
              className="shrink-0 h-10 w-10 rounded-xl border-border/50 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}>
              
              📎
            </Button>
            <Input
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
              language === "spanish" ?
              "Ej: Pinta las paredes en azul cielo..." :
              "E.g.: Paint the walls sky blue..."
              }
              disabled={isLoading}
              className="rounded-xl bg-card border-border/50"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }} />
            
            <Button
              onClick={sendMessage}
              disabled={isLoading}
              className="shrink-0 rounded-xl font-bold px-5 shadow-md">
              
              {language === "spanish" ? "Enviar" : "Send"}
            </Button>
          </div>
        </div>
      </div>
    </div>);

};

export default ColorVisualizer;