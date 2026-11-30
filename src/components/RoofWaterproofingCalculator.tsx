import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLanguage } from "@/contexts/LanguageContext";

const ROOF_PRODUCTS = [
  { name: "Siliconizer 1000™ (100% Silicone)", price: 249.99 },
  { name: "Urethanizer™ (Acrylic Urethane)", price: 168.00 },
  { name: "Ultra-Siliconizer™", price: 130.90 },
  { name: "Cool-Guard™ (Insulating)", price: 179.99 },
  { name: "Siliconizer Plus™ (Tan/White)", price: 93.73 },
  { name: "White-Seal Plus™ (Roof & RV) 5gl", price: 90.15 },
  { name: "White-Seal Plus™ (Roof & RV) 1gl", price: 22.00 },
  { name: "White-Seal™", price: 74.98 },
  { name: "Dura-Life™ (Roof Paint)", price: 164.00 },
  { name: "Aqua-Proof™ Roof Primer", price: 168.00 },
  { name: "Aqua-Proof™ Wall Primer (Gray) 5gl", price: 136.00 },
  { name: "Aqua-Proof™ Wall Primer (Gray) 1gl", price: 28.98 },
  { name: "Aqua-Proof™ Prep (Membrane)", price: 44.98 },
  { name: "AS-210 Roof & Wall Primer 5gl", price: 76.00 },
  { name: "AS-210 Roof & Wall Primer 1gl", price: 15.73 },
  { name: "Wall-Prep™ Primer (Ultra White)", price: 22.98 },
  { name: "Concrebond™ (White/Blue)", price: 18.00 },
  { name: "Concrepatch™ (Ready-to-Use) 5gl", price: 29.68 },
  { name: "Concrepatch™ (Ready-to-Use) 1gl", price: 9.88 },
  { name: "Prime-Coat™ Acrylic Primer", price: 22.98 },
  { name: "Super Dry™ Oil-Based Enamel", price: 16.48 },
  { name: "Sistema Cintron Cintronator Top Coat™", price: 299.00 },
  { name: "Sistema Cintron Cintronator Primer Coat™", price: 280.00 },
  { name: "Sistema Cintron The King of Silicone™", price: 269.00 },
  { name: "Sistema Cintron Cintronator Base Coat™", price: 240.00 },
  { name: "Sistema Cintron Bleed Blocker Sealer™", price: 195.00 },
  { name: "Sistema Cintrón Sealer™", price: 190.00 },
  { name: "Sistema Cintrón La Maravilla 5gl™", price: 300.00 },
  { name: "SISTEMA CINTRON WONDERFUL™", price: 170.00 },
  { name: "Sistema Cintron Clear 800 Primer™", price: 165.00 },
  { name: "CINTROPRO™", price: 160.00 },
  { name: "CINTROPRO PRIMER™", price: 160.00 },
  { name: "CINTRO PRO REJUVENATOR™", price: 99.00 },
  { name: "CINTROPRO DUCK PRO SEAL™", price: 99.00 },
  { name: "Sistema Cintron Lithium Densifier™", price: 90.00 },
];

const ADDITIONAL_PRODUCTS = [
  { name: "Siliconizer™ Crack Filler", price: 24.99 },
  { name: "Rapidset Cemento Reductor Empozamientos", price: 49.99 },
  { name: "Sistema Cintrón La Maravilla 2gl™", price: 170.00 },
];

export interface PailLine {
  id: string;
  productName: string;
  coveragePerPail: number;
  quantity: number;
  pricePerPail: number;
}

export interface ProductLine {
  id: string;
  productName: string;
  quantity: number;
  price: number;
}

export interface RoofProject {
  length: number;
  width: number;
  squareFeet: number;
  pailLines: PailLine[];
  productLines: ProductLine[];
  laborPricePerSqFt: number;
}

interface Props {
  project: RoofProject;
  onChange: (project: RoofProject) => void;
}

const RoofWaterproofingCalculator = ({ project, onChange }: Props) => {
  const { t } = useLanguage();
  
  const handleDimensionChange = (field: 'length' | 'width', value: string) => {
    const numValue = parseFloat(value) || 0;
    const newLength = field === 'length' ? numValue : project.length;
    const newWidth = field === 'width' ? numValue : project.width;
    const squareFeet = newLength * newWidth;
    
    const updatedPailLines = project.pailLines.map(line => ({
      ...line,
      quantity: line.coveragePerPail > 0 ? Math.ceil(squareFeet / line.coveragePerPail) : 0
    }));
    
    onChange({
      ...project,
      length: newLength,
      width: newWidth,
      squareFeet,
      pailLines: updatedPailLines
    });
  };

  const addPailLine = () => {
    const newLine: PailLine = {
      id: Date.now().toString(),
      productName: "",
      coveragePerPail: 175,
      quantity: project.squareFeet > 0 ? Math.ceil(project.squareFeet / 175) : 0,
      pricePerPail: 0
    };
    
    onChange({
      ...project,
      pailLines: [...project.pailLines, newLine]
    });
  };

  const addProductLine = () => {
    const newLine: ProductLine = {
      id: Date.now().toString(),
      productName: "",
      quantity: 1,
      price: 0
    };
    
    onChange({
      ...project,
      productLines: [...project.productLines, newLine]
    });
  };

  const updatePailLine = (id: string, field: keyof PailLine, value: string | number) => {
    const updatedLines = project.pailLines.map(line => {
      if (line.id === id) {
        const updated = { ...line, [field]: value };
        
        if (field === 'coveragePerPail') {
          const coverage = parseFloat(value as string) || 0;
          updated.coveragePerPail = coverage;
          updated.quantity = coverage > 0 ? Math.ceil(project.squareFeet / coverage) : 0;
        }
        
        return updated;
      }
      return line;
    });
    
    onChange({
      ...project,
      pailLines: updatedLines
    });
  };

  const deletePailLine = (id: string) => {
    onChange({
      ...project,
      pailLines: project.pailLines.filter(line => line.id !== id)
    });
  };

  const updateProductLine = (id: string, field: keyof ProductLine, value: string | number) => {
    const updatedLines = project.productLines.map(line => {
      if (line.id === id) {
        return { ...line, [field]: value };
      }
      return line;
    });
    
    onChange({
      ...project,
      productLines: updatedLines
    });
  };

  const deleteProductLine = (id: string) => {
    if (project.productLines.length === 1) return;
    onChange({
      ...project,
      productLines: project.productLines.filter(line => line.id !== id)
    });
  };

  const totalPailCost = project.pailLines.reduce((sum, line) => sum + (line.quantity * line.pricePerPail), 0);
  const totalProductCost = project.productLines.reduce((sum, line) => sum + (line.quantity * line.price), 0);
  const laborCost = project.squareFeet * project.laborPricePerSqFt;

  const sectionClass = "rounded-2xl border border-border/50 bg-card p-4 sm:p-6 shadow-[var(--shadow-card)]";
  const labelClass = "text-[10px] font-semibold uppercase tracking-wider text-muted-foreground";
  const inputClass = "bg-muted/50 border-border/50 focus:border-primary transition-colors";

  return (
    <div className="space-y-4">
      <div className={sectionClass}>
        <h3 className="text-lg font-bold tracking-tight text-foreground mb-4 flex items-center gap-2">
          <span className="w-1 h-5 bg-primary rounded-full" />
          {t("roofDimensions")}
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="roofLength" className={labelClass}>{t("length")}</Label>
            <Input id="roofLength" type="number" step="0.1" value={project.length || ''} onChange={(e) => handleDimensionChange('length', e.target.value)} placeholder="e.g., 30" className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="roofWidth" className={labelClass}>{t("width")}</Label>
            <Input id="roofWidth" type="number" step="0.1" value={project.width || ''} onChange={(e) => handleDimensionChange('width', e.target.value)} placeholder="e.g., 40" className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <Label className={labelClass}>{t("totalSquareFeet")}</Label>
            <div className="flex h-10 w-full rounded-md border border-border/50 bg-muted/30 px-3 py-2 text-sm items-center">
              <span className="font-bold text-foreground">{project.squareFeet.toFixed(0)} sq ft</span>
            </div>
          </div>
        </div>
      </div>

      <div className={sectionClass}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="w-1 h-5 bg-primary rounded-full" />
            {t("roofSealerPails")}
          </h3>
          <Button onClick={addPailLine} size="sm" className="font-bold shadow-md text-xs">
            {t("addPailLine")}
          </Button>
        </div>

        <div className="space-y-3">
          {project.pailLines.map((line) => (
            <div key={line.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end p-3 bg-muted/30 rounded-xl border border-border/30">
              <div className="md:col-span-4 space-y-1.5">
                <Label className={labelClass}>{t("productName")}</Label>
                <Select
                  value={ROOF_PRODUCTS.some(p => p.name === line.productName) ? line.productName : (line.productName ? "__other__" : "")}
                  onValueChange={(value) => {
                    if (value === "__other__") {
                      const updatedLines = project.pailLines.map(l => {
                        if (l.id === line.id) {
                          return { ...l, productName: '', pricePerPail: 0 };
                        }
                        return l;
                      });
                      onChange({ ...project, pailLines: updatedLines });
                    } else {
                      const product = ROOF_PRODUCTS.find(p => p.name === value);
                      const updatedLines = project.pailLines.map(l => {
                        if (l.id === line.id) {
                          return { ...l, productName: value, pricePerPail: product ? product.price : l.pricePerPail };
                        }
                        return l;
                      });
                      onChange({ ...project, pailLines: updatedLines });
                    }
                  }}
                >
                  <SelectTrigger className={inputClass}>
                    <SelectValue placeholder={t("selectProduct")} />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {ROOF_PRODUCTS.map((product) => (
                      <SelectItem key={product.name} value={product.name} className="text-xs">
                        {product.name} - ${product.price.toFixed(2)}
                      </SelectItem>
                    ))}
                    <SelectItem value="__other__" className="text-xs font-semibold">
                      {t("otherManual")}
                    </SelectItem>
                  </SelectContent>
                </Select>
                {!ROOF_PRODUCTS.some(p => p.name === line.productName) && (
                  <Input
                    type="text"
                    value={line.productName}
                    onChange={(e) => updatePailLine(line.id, 'productName', e.target.value)}
                    placeholder="e.g., Custom Product"
                    className={`${inputClass} mt-1.5`}
                  />
                )}
              </div>
              <div className="md:col-span-2 space-y-1.5">
                <Label htmlFor={`coverage-${line.id}`} className={labelClass}>{t("coveragePerPail")}</Label>
                <Input id={`coverage-${line.id}`} type="number" step="1" value={line.coveragePerPail || ''} onChange={(e) => updatePailLine(line.id, 'coveragePerPail', e.target.value)} placeholder="e.g., 175" className={inputClass} />
              </div>
              <div className="md:col-span-2 space-y-1.5">
                <Label className={labelClass}>{t("pailsNeeded")}</Label>
                <div className="flex h-10 w-full rounded-md border border-border/50 bg-muted/30 px-3 py-2 text-sm items-center">
                  <span className="font-bold">{line.quantity} pails</span>
                </div>
              </div>
              <div className="md:col-span-3 space-y-1.5">
                <Label htmlFor={`pailPrice-${line.id}`} className={labelClass}>{t("pricePerPail")}</Label>
                <Input id={`pailPrice-${line.id}`} type="number" step="0.01" value={line.pricePerPail || ''} onChange={(e) => updatePailLine(line.id, 'pricePerPail', parseFloat(e.target.value) || 0)} placeholder="e.g., 250.00" className={inputClass} />
              </div>
              <div className="md:col-span-1 flex items-end justify-end">
                <Button onClick={() => deletePailLine(line.id)} size="sm" variant="destructive" className="text-xs">
                  {t("delete")}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={sectionClass}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="w-1 h-5 bg-primary rounded-full" />
            {t("additionalProducts")}
          </h3>
          <Button onClick={addProductLine} size="sm" className="font-bold shadow-md text-xs">
            {t("addProductLine")}
          </Button>
        </div>

        <div className="space-y-3">
          {project.productLines.map((line) => (
            <div key={line.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end p-3 bg-muted/30 rounded-xl border border-border/30">
              <div className="md:col-span-5 space-y-1.5">
                <Label className={labelClass}>{t("productName")}</Label>
                <Select
                  value={ADDITIONAL_PRODUCTS.some(p => p.name === line.productName) ? line.productName : (line.productName ? "__other__" : "")}
                  onValueChange={(value) => {
                    if (value === "__other__") {
                      updateProductLine(line.id, 'productName', '');
                      updateProductLine(line.id, 'price', 0);
                    } else {
                      const product = ADDITIONAL_PRODUCTS.find(p => p.name === value);
                      const updatedLines = project.productLines.map(l => {
                        if (l.id === line.id) {
                          return { ...l, productName: value, price: product ? product.price : l.price };
                        }
                        return l;
                      });
                      onChange({ ...project, productLines: updatedLines });
                    }
                  }}
                >
                  <SelectTrigger className={inputClass}>
                    <SelectValue placeholder={t("selectProduct")} />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {ADDITIONAL_PRODUCTS.map((product) => (
                      <SelectItem key={product.name} value={product.name} className="text-xs">
                        {product.name} - ${product.price.toFixed(2)}
                      </SelectItem>
                    ))}
                    <SelectItem value="__other__" className="text-xs font-semibold">
                      {t("otherManual")}
                    </SelectItem>
                  </SelectContent>
                </Select>
                {!ADDITIONAL_PRODUCTS.some(p => p.name === line.productName) && (
                  <Input
                    type="text"
                    value={line.productName}
                    onChange={(e) => updateProductLine(line.id, 'productName', e.target.value)}
                    placeholder="e.g., Primer, Sealant"
                    className={`${inputClass} mt-1.5`}
                  />
                )}
              </div>
              <div className="md:col-span-3 space-y-1.5">
                <Label htmlFor={`prodQty-${line.id}`} className={labelClass}>{t("quantity")}</Label>
                <Input id={`prodQty-${line.id}`} type="number" step="1" value={line.quantity || ''} onChange={(e) => updateProductLine(line.id, 'quantity', parseFloat(e.target.value) || 0)} placeholder="e.g., 2" className={inputClass} />
              </div>
              <div className="md:col-span-3 space-y-1.5">
                <Label htmlFor={`prodPrice-${line.id}`} className={labelClass}>{t("price")}</Label>
                <Input id={`prodPrice-${line.id}`} type="number" step="0.01" value={line.price || ''} onChange={(e) => updateProductLine(line.id, 'price', parseFloat(e.target.value) || 0)} placeholder="e.g., 75.00" className={inputClass} />
              </div>
              <div className="md:col-span-1 flex items-end justify-end">
                <Button onClick={() => deleteProductLine(line.id)} size="sm" variant="destructive" disabled={project.productLines.length === 1} className="text-xs">
                  {t("delete")}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={sectionClass}>
        <h3 className="text-lg font-bold tracking-tight text-foreground mb-4 flex items-center gap-2">
          <span className="w-1 h-5 bg-primary rounded-full" />
          {t("laborPricing")}
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="laborPrice" className={labelClass}>{t("pricePerSquareFoot")}</Label>
            <Input id="laborPrice" type="number" step="0.01" value={project.laborPricePerSqFt || ''} onChange={(e) => onChange({ ...project, laborPricePerSqFt: parseFloat(e.target.value) || 0 })} placeholder="e.g., 2.00" className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <Label className={labelClass}>{t("totalSquareFeet")}</Label>
            <div className="flex h-10 w-full rounded-md border border-border/50 bg-muted/30 px-3 py-2 text-sm items-center">
              <span className="font-medium">{project.squareFeet.toFixed(0)} sq ft</span>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className={labelClass}>{t("totalLaborCost")}</Label>
            <div className="flex h-10 w-full rounded-md border border-border/50 bg-muted/30 px-3 py-2 text-sm items-center">
              <span className="font-bold text-foreground">${laborCost.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoofWaterproofingCalculator;
