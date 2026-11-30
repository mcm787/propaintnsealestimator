import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AdvancedPaintCalculator from "@/components/AdvancedPaintCalculator";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/hooks/useAuth";

const Index = () => {
  const [activeTab, setActiveTab] = useState("estimate");
  const { language, setLanguage, t } = useLanguage();
  const { signOut, user } = useAuth();

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <header className="relative bg-secondary text-secondary-foreground overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(0_72%_51%/0.15),transparent_60%)]" />
        <div className="container mx-auto px-3 sm:px-6 py-5 sm:py-8 relative z-10">
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight">
                <span className="gradient-text">{t('appTitle')}</span>
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground font-medium tracking-wide uppercase">
                {t('appSubtitle')}
              </p>
            </div>
            <div className="flex gap-1 shrink-0 bg-muted/20 p-1 rounded-lg backdrop-blur-sm border border-border/30">
              <Button variant="ghost" onClick={() => setLanguage('english')} size="sm" className={`font-bold text-xs px-3 ${language === 'english' ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground'}`}>EN</Button>
              <Button variant="ghost" onClick={() => setLanguage('spanish')} size="sm" className={`font-bold text-xs px-3 ${language === 'spanish' ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground'}`}>ES</Button>
            </div>
            <Button variant="ghost" size="sm" onClick={signOut} className="text-xs font-bold text-muted-foreground hover:text-foreground shrink-0" title={user?.email || ""}>
              {language === "spanish" ? "Salir" : "Sign out"}
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-2 sm:px-4 py-4 sm:py-8 overflow-x-hidden">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-1 mb-5 sm:mb-8 h-12 bg-muted/50 backdrop-blur-sm p-1 rounded-xl">
            <TabsTrigger value="estimate" className="text-sm sm:text-base font-bold rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-md">
              {language === "spanish" ? "Estimador" : "Estimator"}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="estimate">
            <AdvancedPaintCalculator />
          </TabsContent>
        </Tabs>
      </main>

      <footer className="border-t border-border/50 mt-8 py-5">
        <div className="container mx-auto px-4 text-center">
          <p className="text-xs text-muted-foreground font-medium tracking-wide">{t('footerText')}</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
