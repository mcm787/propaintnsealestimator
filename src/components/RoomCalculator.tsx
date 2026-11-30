import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";

export interface Room {
  id: string;
  name: string;
  roomType: string;
  wallArea: number;
  ceilingArea: number;
  trimLength: number;
  doorsWindows: number;
  paintFinish: string;
  ceilingFinish: string;
  numberOfCoats: number;
  includePrimer: boolean;
  surfaceCondition: string;
}

interface RoomCalculatorProps {
  room: Room;
  onUpdate: (room: Room) => void;
  onDelete: () => void;
}

const PAINT_FINISHES = [
  { value: "flat", labelKey: "flatMatte", multiplier: 1.0 },
  { value: "eggshell", labelKey: "eggshell", multiplier: 1.1 },
  { value: "satin", labelKey: "satin", multiplier: 1.15 },
  { value: "semi-gloss", labelKey: "semiGloss", multiplier: 1.2 },
  { value: "gloss", labelKey: "highGloss", multiplier: 1.25 },
  { value: "professional", labelKey: "professional", multiplier: 1.3 },
];

const SURFACE_CONDITIONS = [
  { value: "good", labelKey: "goodCondition", multiplier: 1.1 },
  { value: "fair", labelKey: "fairCondition", multiplier: 1.265 },
  { value: "poor", labelKey: "poorCondition", multiplier: 1.485 },
];

const ROOM_TYPES = [
  { value: "kitchen", labelKey: "kitchen" },
  { value: "bathroom", labelKey: "bathroom" },
  { value: "bedroom", labelKey: "bedroom" },
  { value: "laundry", labelKey: "laundryRoom" },
  { value: "other", labelKey: "other" },
];

const RoomCalculator = ({ room, onUpdate, onDelete }: RoomCalculatorProps) => {
  const { t } = useLanguage();
  
  const handleChange = (field: keyof Room, value: any) => {
    onUpdate({ ...room, [field]: value });
  };

  return (
    <div className="p-3 sm:p-4 space-y-3 rounded-xl bg-card border border-border/50 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)] transition-shadow duration-300">
      <div className="flex items-center justify-between gap-2">
        <div className="flex-1 flex gap-2 min-w-0">
          <Select value={room.roomType} onValueChange={(value) => handleChange("roomType", value)}>
            <SelectTrigger className="w-[120px] sm:w-[160px] text-xs sm:text-sm bg-muted/50 border-border/50">
              <SelectValue placeholder={t("roomType")} />
            </SelectTrigger>
            <SelectContent className="bg-popover">
              {ROOM_TYPES.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {t(type.labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            placeholder={t("roomNamePlaceholder")}
            value={room.name}
            onChange={(e) => handleChange("name", e.target.value)}
            className="text-sm font-semibold flex-1 min-w-0 bg-muted/50 border-border/50"
          />
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onDelete}
          className="text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0 text-xs px-2"
        >
          {t("delete")}
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
        <div className="space-y-1">
          <Label htmlFor={`wallArea-${room.id}`} className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{t("wallArea")}</Label>
          <Input
            id={`wallArea-${room.id}`}
            type="number"
            placeholder="0"
            value={room.wallArea || ""}
            onChange={(e) => handleChange("wallArea", parseFloat(e.target.value) || 0)}
            className="h-9 text-sm bg-muted/50 border-border/50"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor={`ceilingArea-${room.id}`} className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{t("ceilingArea")}</Label>
          <Input
            id={`ceilingArea-${room.id}`}
            type="number"
            placeholder="0"
            value={room.ceilingArea || ""}
            onChange={(e) => handleChange("ceilingArea", parseFloat(e.target.value) || 0)}
            className="h-9 text-sm bg-muted/50 border-border/50"
          />
        </div>


        <div className="space-y-1">
          <Label htmlFor={`doorsWindows-${room.id}`} className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{t("doorsWindows")}</Label>
          <Input
            id={`doorsWindows-${room.id}`}
            type="number"
            placeholder="0"
            value={room.doorsWindows || ""}
            onChange={(e) => handleChange("doorsWindows", parseInt(e.target.value) || 0)}
            className="h-9 text-sm bg-muted/50 border-border/50"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor={`paintFinish-${room.id}`} className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{t("wallPaintFinish")}</Label>
          <Select value={room.paintFinish} onValueChange={(value) => handleChange("paintFinish", value)}>
            <SelectTrigger id={`paintFinish-${room.id}`} className="h-9 text-sm bg-muted/50 border-border/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover">
              {PAINT_FINISHES.map((finish) => (
                <SelectItem key={finish.value} value={finish.value}>
                  {t(finish.labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label htmlFor={`coats-${room.id}`} className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{t("numberOfCoats")}</Label>
          <Select
            value={room.numberOfCoats.toString()}
            onValueChange={(value) => handleChange("numberOfCoats", parseInt(value))}
          >
            <SelectTrigger id={`coats-${room.id}`} className="h-9 text-sm bg-muted/50 border-border/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover">
              <SelectItem value="1">{t("oneCoat")}</SelectItem>
              <SelectItem value="2">{t("twoCoats")}</SelectItem>
              <SelectItem value="3">{t("threeCoats")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label htmlFor={`condition-${room.id}`} className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{t("surfaceCondition")}</Label>
          <Select value={room.surfaceCondition} onValueChange={(value) => handleChange("surfaceCondition", value)}>
            <SelectTrigger id={`condition-${room.id}`} className="h-9 text-sm bg-muted/50 border-border/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover">
              {SURFACE_CONDITIONS.map((condition) => (
                <SelectItem key={condition.value} value={condition.value}>
                  {t(condition.labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center h-9 mt-auto">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={room.includePrimer}
              onChange={(e) => handleChange("includePrimer", e.target.checked)}
              className="w-4 h-4 rounded border-border text-primary focus:ring-primary accent-primary"
            />
            <span className="text-xs font-semibold text-foreground">{t("includePrimer")}</span>
          </label>
        </div>
      </div>
    </div>
  );
};

export { PAINT_FINISHES, SURFACE_CONDITIONS, ROOM_TYPES };
export default RoomCalculator;
