import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLanguage } from "@/contexts/LanguageContext";

interface ClientInfo {
  name: string;
  address: string;
  phone: string;
  email: string;
  projectDescription: string;
  manualNotes: string;
}

interface ClientInfoFormProps {
  clientInfo: ClientInfo;
  onChange: (info: ClientInfo) => void;
}

const ClientInfoForm = ({ clientInfo, onChange }: ClientInfoFormProps) => {
  const { t } = useLanguage();
  
  const handleChange = (field: keyof ClientInfo, value: string) => {
    onChange({ ...clientInfo, [field]: value });
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
        <span className="w-1 h-5 bg-primary rounded-full" />
        {t("clientInformation")}
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="clientName" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("clientNameLabel")}</Label>
          <Input
            id="clientName"
            placeholder={t("clientNamePlaceholder")}
            value={clientInfo.name}
            onChange={(e) => handleChange("name", e.target.value)}
            className="h-10 bg-muted/50 border-border/50 focus:border-primary transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="clientPhone" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("phoneNumber")}</Label>
          <Input
            id="clientPhone"
            type="tel"
            placeholder={t("phoneNumberPlaceholder")}
            value={clientInfo.phone}
            onChange={(e) => handleChange("phone", e.target.value)}
            className="h-10 bg-muted/50 border-border/50 focus:border-primary transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="clientEmail" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("emailAddress")}</Label>
          <Input
            id="clientEmail"
            type="email"
            placeholder={t("emailPlaceholder")}
            value={clientInfo.email}
            onChange={(e) => handleChange("email", e.target.value)}
            className="h-10 bg-muted/50 border-border/50 focus:border-primary transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="clientAddress" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("propertyAddress")}</Label>
          <Input
            id="clientAddress"
            placeholder={t("addressPlaceholder")}
            value={clientInfo.address}
            onChange={(e) => handleChange("address", e.target.value)}
            className="h-10 bg-muted/50 border-border/50 focus:border-primary transition-colors"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="projectDescription" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("projectDescription")}</Label>
        <Textarea
          id="projectDescription"
          placeholder={t("projectDescriptionPlaceholder")}
          value={clientInfo.projectDescription}
          onChange={(e) => handleChange("projectDescription", e.target.value)}
          rows={3}
          className="bg-muted/50 border-border/50 focus:border-primary transition-colors"
        />
      </div>
    </div>
  );
};

export default ClientInfoForm;
