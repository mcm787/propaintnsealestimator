import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import jsPDF from "jspdf";
import ClientInfoForm from "./ClientInfoForm";
import RoomCalculator, { Room, SURFACE_CONDITIONS } from "./RoomCalculator";
import RoofWaterproofingCalculator, { RoofProject } from "./RoofWaterproofingCalculator";
import borinquenLogo from "@/assets/borinquen-logo.png";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useLanguage } from "@/contexts/LanguageContext";
import ContractReviewDialog from "./ContractReviewDialog";
import { ContractDocumentData, ContractMaterialLine } from "@/lib/generateContractPdf";

const fmt = (n: number, decimals = 2) =>
  n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";

interface ClientInfo {
  name: string;
  address: string;
  phone: string;
  email: string;
  projectDescription: string;
  manualNotes: string;
}

interface ProjectCosts {
  paintCost: number;
  primerCost: number;
  laborCost: number;
  prepCost: number;
  pailsCost?: number;
  subtotal: number;
  tax: number;
  total: number;
  breakdown: Array<{
    roomName: string;
    paintGallons: number;
    primerGallons: number;
    laborHours: number;
    roomCost: number;
  }>;
}

const AdvancedPaintCalculator = () => {
  const { language, t } = useLanguage();
  const [projectType, setProjectType] = useState<"interior" | "exterior" | "roofWaterproofing">("interior");
  const [clientInfo, setClientInfo] = useState<ClientInfo>({
    name: "",
    address: "",
    phone: "",
    email: "",
    projectDescription: "Cubierta de piso y muebles. Se corregirán las grietas y huecos donde sea necesario. Se aplicará primer en areas necesarias y dos capas de pintura en todas las paredes y a los plafones.",
    manualNotes: ""
  });

  const [rooms, setRooms] = useState<Room[]>([
    {
      id: "1",
      name: "",
      roomType: "other",
      wallArea: 0,
      ceilingArea: 0,
      trimLength: 0,
      doorsWindows: 0,
      paintFinish: "flat",
      ceilingFinish: "flat",
      numberOfCoats: 2,
      includePrimer: true,
      surfaceCondition: "good"
    }
  ]);

  const [taxRate, setTaxRate] = useState<string>("11.5");
  const [results, setResults] = useState<ProjectCosts | null>(null);
  const [savedProjects, setSavedProjects] = useState<any[]>([]);
  const [projectName, setProjectName] = useState<string>("");
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [projectStatus, setProjectStatus] = useState<string>("draft");
  const [preparedShareFile, setPreparedShareFile] = useState<File | null>(null);
  const [isPreparingShare, setIsPreparingShare] = useState(false);
  const [isPrepCostManuallyEdited, setIsPrepCostManuallyEdited] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showLoadDialog, setShowLoadDialog] = useState(false);
  const [showContractDialog, setShowContractDialog] = useState(false);
  const [contractDraft, setContractDraft] = useState<ContractDocumentData | null>(null);
  const [quoteCredit, setQuoteCredit] = useState<string>("0");
  const [overridePaintQty, setOverridePaintQty] = useState<string>("");
  const [overridePrimerQty, setOverridePrimerQty] = useState<string>("");
  const [overridePrepCost, setOverridePrepCost] = useState<string>("");
  const [isAnalyzingPhoto, setIsAnalyzingPhoto] = useState(false);
  
  const [pdfItems, setPdfItems] = useState<Record<string, boolean>>({});
  const isIncluded = (key: string) => pdfItems[key] !== false;
  const toggleItem = (key: string) => setPdfItems((prev) => ({ ...prev, [key]: prev[key] === false }));
  
  const PdfToggle = ({ itemKey }: {itemKey: string;}) => (
    <input
      type="checkbox"
      checked={isIncluded(itemKey)}
      onChange={() => toggleItem(itemKey)}
      className="w-4 h-4 rounded border-border accent-primary shrink-0"
      aria-label="Include in PDF" 
    />
  );

  const [roofProject, setRoofProject] = useState<RoofProject>({
    length: 0,
    width: 0,
    squareFeet: 0,
    pailLines: [{ id: "1", productName: "", coveragePerPail: 175, quantity: 0, pricePerPail: 0 }],
    productLines: [{ id: "1", productName: "", quantity: 1, price: 0 }],
    laborPricePerSqFt: 2.0
  });

  const INTERIOR_PRODUCTS = [
    { name: "ProMar® 200 Zero VOC Interior Latex", price: 58.10 },
    { name: "ProMar® 200 Interior Alkyd Enamel", price: 64.73 },
    { name: "ProMar® 200 HP (High Performance) Interior", price: 67.46 },
    { name: "ProMar® 400 Zero VOC Interior Latex", price: 49.13 },
    { name: "ProMar® 700 Interior Latex", price: 38.21 },
    { name: "ProMar® Ceiling Paint", price: 40.94 },
    { name: "Lanco Ultra Premium Stain Killer Primer", price: 32.00 },
  ];

  const EXTERIOR_PRODUCTS = [
    { name: "Emerald® Rain Refresh™ Exterior", retail: 145.99, pro: 85.45, contractor: 460.00 },
    { name: "Emerald® Urethane Trim Enamel", retail: 128.49, pro: 74.95, contractor: 405.00 },
    { name: "Emerald® Exterior Acrylic", retail: 120.49, pro: 74.44, contractor: 380.00 },
    { name: "Duration® Exterior Acrylic", retail: 113.99, pro: 67.50, contractor: 335.00 },
    { name: "Latitude™ Exterior Acrylic", retail: 106.99, pro: 67.49, contractor: 300.00 },
    { name: "SnapDry™ Door & Trim", retail: 106.99, pro: 59.45, contractor: 340.00 },
    { name: "Porch & Floor Enamel", retail: 92.99, pro: 49.95, contractor: 265.00 },
    { name: "SuperPaint® Exterior Acrylic", retail: 92.49, pro: 56.55, contractor: 245.00 },
    { name: "WoodScapes® Solid Color Stain", retail: 82.49, pro: 48.00, contractor: 230.00 },
    { name: "A-100® Exterior Acrylic", retail: 71.49, pro: 45.15, contractor: 170.00 },
    { name: "Lanco Ultra Premium Stain Killer Primer", retail: 32.00, pro: 32.00, contractor: 32.00 },
  ];

  const [paintProductLines, setPaintProductLines] = useState<Array<{
    id: string;
    productName: string;
    customProductName?: string;
    type: 'paint' | 'primer';
    quantity: number;
    quantityOverridden?: boolean;
    pricePerUnit: number;
    coveragePerGallon: number;
  }>>([]);

  const addPaintProduct = () => {
    setPaintProductLines([...paintProductLines, {
      id: Date.now().toString(),
      productName: "",
      customProductName: "",
      type: "paint",
      quantity: 1,
      quantityOverridden: false,
      pricePerUnit: 0,
      coveragePerGallon: projectType === "exterior" ? 300 : 350
    }]);
  };

  const updatePaintProduct = (id: string, field: string, value: any) => {
    setPaintProductLines(paintProductLines.map((p) => {
      if (p.id !== id) return p;
      if (field === "productName" && projectType === "exterior") {
        const found = EXTERIOR_PRODUCTS.find((ep) => ep.name === value);
        if (found) return { ...p, productName: value, pricePerUnit: found.pro };
      }
      if (field === "productName" && projectType === "interior") {
        const found = INTERIOR_PRODUCTS.find((ip) => ip.name === value);
        if (found) return { ...p, productName: value, pricePerUnit: found.price };
      }
      return { ...p, [field]: value };
    }));
  };

  const deletePaintProduct = (id: string) => {
    setPaintProductLines(paintProductLines.filter((p) => p.id !== id));
  };

  const [paintCostPerGallon, setPaintCostPerGallon] = useState<string>(projectType === "exterior" ? "55" : "45");
  const [primerCostPerGallon, setPrimerCostPerGallon] = useState<string>(projectType === "exterior" ? "42" : "35");
  const [laborType, setLaborType] = useState<string>("interior");
  const [laborRatePerHour, setLaborRatePerHour] = useState<string>("20");
  const [trimCostPerLinearFt, setTrimCostPerLinearFt] = useState<string>(projectType === "exterior" ? "3.5" : "2.5");
  const [doorWindowCost, setDoorWindowCost] = useState<string>(projectType === "exterior" ? "50" : "35");
  const [coveragePerGallon, setCoveragePerGallon] = useState<string>("350");

  const getTermsText = (lang: 'english' | 'spanish', total: number | null) => {
    const seventyLabel = total !== null ? '$' + fmt(total * 0.70) : '(70% of total)';
    const thirtyLabel = total !== null ? '$' + fmt(Math.max(0, total * 0.30 - 500)) : '(30% minus $500)';
    if (lang === 'spanish') {
      return `Un deposito de $500.00 dolares es requerido para reservar espacio en agenda. Este deposito no es reembolsable. Antes de comenzar la obra se requiere el pago de ${seventyLabel} y una vez se termine la obra, se requiere el pago de ${thirtyLabel}. Se ofrece 1 año de garantia por mano de obra y adherencia correcta. No se garantiza problemas estucturales por humedad, salitre, filtraciones y falta de mantenimiento.`;
    }
    return `A deposit of $500.00 is required to reserve space in our schedule. This deposit is non-refundable. Before starting the work, a payment of ${seventyLabel} is required and once the work is completed, a payment of ${thirtyLabel} is required. A 1-year warranty is offered for workmanship and proper adhesion. Structural problems due to moisture, saltpeter, leaks, and lack of maintenance are not covered.`;
  };

  const getRoofTermsText = (lang: 'english' | 'spanish', total: number | null) => {
    const seventyLabel = total !== null ? '$' + fmt(total * 0.70) : '$70%';
    const thirtyLabel = total !== null ? '$' + fmt(Math.max(0, total * 0.30 - 500)) : '$30%-500';
    if (lang === 'spanish') {
      return `Un deposito de $500.00 dolares es requerido para reservar espacio en agenda. Este deposito no es reembolsable. Antes de comenzar la obra se requiere el pago de ${seventyLabel} y una vez se termine la obra, se requiere el pago de ${thirtyLabel}. De encontrar daños ocultos se le notificara al cliente para que el trabajo y materiales adicionales a utilizar le sean facturados. Cantidad de dias de trabajo acordados son estimados ya que la lluvia puede crear atrasos en obras de exterior. Estimado valido por 30 dias.`;
    }
    return `A deposit of $500.00 is required to reserve space in our schedule. This deposit is non-refundable. Before starting the work, a payment of ${seventyLabel} is required and once the work is completed, a payment of ${thirtyLabel} is required. If hidden damage is found, the client will be notified so that additional work and materials can be invoiced. Agreed work days are estimates as rain can create delays in exterior work. Estimate valid for 30 days.`;
  };

  const defaultTerms = { english: getTermsText('english', null), spanish: getTermsText('spanish', null) };
  const defaultRoofTerms = { english: getRoofTermsText('english', null), spanish: getRoofTermsText('spanish', null) };
  const [pdfTerms, setPdfTerms] = useState<string>(defaultTerms[language]);
  const [pdfRoofTerms, setPdfRoofTerms] = useState<string>(defaultRoofTerms[language]);
  const [termsManuallyEdited, setTermsManuallyEdited] = useState(false);
  const [roofTermsManuallyEdited, setRoofTermsManuallyEdited] = useState(false);

  useEffect(() => {
    if (!termsManuallyEdited) setPdfTerms(getTermsText(language, results?.total ?? null));
    if (!roofTermsManuallyEdited) setPdfRoofTerms(getRoofTermsText(language, results?.total ?? null));
  }, [language]);

  const getDefaultProjectDescription = (lang: 'english' | 'spanish', type?: string) => {
    if (type === 'roofWaterproofing') {
      if (lang === 'spanish') return ["Limpieza y preparación: Se lavará a presión.", "Se dispondrá del escombro de material de sellado anterior removido durante el lavado.", "Se corrigen las grietas, se reducen empozamientos y se corrigen desagües.", "Se crean canaletas y/o sabaletas.", "Se aplicará primer y sellador según las capas necesarias."].join("\n");
      return ["Cleaning and preparation: Pressure washing will be performed.", "Debris from previous sealing material removed during washing will be disposed of.", "Cracks will be corrected, ponding reduced, and drains repaired.", "Gutters and/or channels will be created.", "Primer and sealer will be applied according to the necessary coats."].join("\n");
    }
    if (type === 'interior') {
      if (lang === 'spanish') return ["Cubierta de piso y muebles.", "Se corregirán las grietas y huecos donde sea necesario.", "Se aplicará primer en areas necesarias.", "Se aplicarán dos capas de pintura en todas las paredes y a los plafones."].join("\n");
      return ["Floor and furniture covering.", "Cracks and holes will be corrected where necessary.", "Primer will be applied in necessary areas.", "Two coats of paint will be applied on all walls and ceilings."].join("\n");
    }
    if (lang === 'spanish') return ["Limpieza y preparación: Se lavará a presión.", "Se dispondrá de la mayoria del escombro de material removido.", "Reparaciones: Se corregirán las grietas, huecos y se resanará donde sea necesario.", "Aplicación: Se aplicará primer en areas necesarias y dos capas de pintura."].join("\n");
    return ["Cleaning and preparation: Pressure washing will be performed.", "Most debris from removed material will be disposed of.", "Repairs: Cracks and holes will be corrected and patching done where necessary.", "Application: Primer will be applied in necessary areas and two coats of paint."].join("\n");
  };

  const getRoofDefaultNotes = (sqft: number, lang: 'english' | 'spanish') => {
    const maintenanceCost = sqft > 0 ? `$${fmt(sqft * 0.15)}` : lang === 'spanish' ? "$.15 x pies cuadrados" : "$.15 x square feet";
    if (lang === 'spanish') return `Todo sellado de techo incluye garantia de 10 años. Para mantener su garantía vigente, es necesario realizar un mantenimiento de limpieza anual con BPSI por un costo de ${maintenanceCost}, el cual podria aumentar levemente segun el mercado. El incumplimiento de este mantenimiento, así como los daños provocados o causados por desastres atmosféricos, anularán la cobertura automáticamente. Cualquier instalación o perforación posterior en el techo debe ser evaluada y reparada por nuestra empresa para evitar la pérdida de la garantía. De ser necesario el cliente es responsable de remover sus placas solares antes de comenzar el proyecto , y cualquier problema oculto detectado durante la remoción de material que requiera labor adicional tendrá un costo adicional dependiendo el trabajo a realizar.`;
    return `All roof waterproofing includes a 10-year warranty. To maintain your warranty, an annual cleaning maintenance with BPSI is required at a cost of ${maintenanceCost}, which may increase slightly according to the market. Failure to perform this maintenance, as well as damage caused by atmospheric disasters, will automatically void the coverage. Any subsequent installation or perforation on the roof must be evaluated and repaired by our company to avoid loss of warranty. If necessary, the client is responsible for removing their solar panels before starting the project, and any hidden problem detected during material removal that requires additional labor will have an additional cost depending on the work to be performed.`;
  };

  const [descManuallyEdited, setDescManuallyEdited] = useState(false);
  const [notesManuallyEdited, setNotesManuallyEdited] = useState(false);

  useEffect(() => {
    if (projectType === "roofWaterproofing") {
      if (!notesManuallyEdited) {
        setClientInfo((prev) => ({ ...prev, manualNotes: getRoofDefaultNotes(roofProject.squareFeet, language) }));
      }
    } else {
      setClientInfo((prev) => {
        const isRoofNote = prev.manualNotes.startsWith("Todo sellado de techo incluye garantia de 10 años") || prev.manualNotes.startsWith("All roof waterproofing includes a 10-year warranty");
        return isRoofNote ? { ...prev, manualNotes: "" } : prev;
      });
    }
  }, [projectType, roofProject.squareFeet, language]);

  useEffect(() => {
    if (!descManuallyEdited) {
      setClientInfo((prev) => ({ ...prev, projectDescription: getDefaultProjectDescription(language, projectType) }));
    }
  }, [language, projectType]);

  const fetchProjects = useCallback(async () => {
    const { data, error } = await supabase.from('projects').select('*').order('created_at', { ascending: false });
    if (error) console.error('Error loading projects:', error);
    else setSavedProjects(data || []);
  }, []);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  const saveProject = async () => {
    if (!projectName.trim()) {
      toast.error(language === "spanish" ? "Por favor ingrese un nombre de proyecto" : "Please enter a project name");
      return;
    }
    const projectData = {
      name: projectName,
      project_type: projectType,
      client_info: clientInfo as any,
      rooms: rooms as any,
      roof_project: roofProject as any,
      status: projectStatus,
      pricing: {
        taxRate, paintCostPerGallon, primerCostPerGallon, laborType, laborRatePerHour, trimCostPerLinearFt, doorWindowCost, coveragePerGallon, quoteCredit, overridePaintQty, overridePrimerQty, overridePrepCost, pdfTerms, pdfRoofTerms, termsManuallyEdited, roofTermsManuallyEdited, descManuallyEdited, notesManuallyEdited, language
      } as any,
      paint_product_lines: paintProductLines as any
    };

    let error;
    if (currentProjectId) {
      const { error: updateError } = await supabase.from('projects').update(projectData).eq('id', currentProjectId);
      error = updateError;
    } else {
      const { data, error: insertError } = await supabase.from('projects').insert(projectData).select().single();
      error = insertError;
      if (data) setCurrentProjectId(data.id);
    }

    if (error) {
      toast.error(language === "spanish" ? "Error al guardar proyecto" : "Error saving project");
      console.error(error);
    } else {
      toast.success(language === "spanish" ? `¡Proyecto "${projectName}" guardado!` : `Project "${projectName}" saved!`);
      setProjectName("");
      setShowSaveDialog(false);
      fetchProjects();
    }
  };

  const loadProject = (project: any) => {
    setCurrentProjectId(project.id);
    setProjectStatus(project.status || "draft");
    setProjectType(project.project_type);
    setClientInfo(project.client_info);
    setRooms(project.rooms);
    if (project.roof_project) setRoofProject(project.roof_project);
    const p = project.pricing || {};
    setTaxRate(p.taxRate || "11.5");
    setPaintCostPerGallon(p.paintCostPerGallon || "45");
    setPrimerCostPerGallon(p.primerCostPerGallon || "35");
    setLaborType(p.laborType || "interior");
    setLaborRatePerHour(p.laborRatePerHour || "50");
    setTrimCostPerLinearFt(p.trimCostPerLinearFt || "2.5");
    setDoorWindowCost(p.doorWindowCost || "35");
    setCoveragePerGallon(p.coveragePerGallon || "350");
    setQuoteCredit(p.quoteCredit ?? "0");
    setOverridePaintQty(p.overridePaintQty ?? "");
    setOverridePrimerQty(p.overridePrimerQty ?? "");
    setOverridePrepCost(p.overridePrepCost ?? "");
    if (p.pdfTerms != null) setPdfTerms(p.pdfTerms);
    if (p.pdfRoofTerms != null) setPdfRoofTerms(p.pdfRoofTerms);
    setTermsManuallyEdited(!!p.termsManuallyEdited);
    setRoofTermsManuallyEdited(!!p.roofTermsManuallyEdited);
    setDescManuallyEdited(!!p.descManuallyEdited);
    setNotesManuallyEdited(!!p.notesManuallyEdited);
    if (project.paint_product_lines) setPaintProductLines(project.paint_product_lines);
    toast.success(language === "spanish" ? `¡Proyecto "${project.name}" cargado!` : `Project "${project.name}" loaded!`);
    setShowLoadDialog(false);
  };

  const deleteProject = async (id: string) => {
    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (error) toast.error("Error deleting project");
    else {
      toast.success("Project deleted");
      fetchProjects();
    }
  };

  const addRoom = () => {
    setRooms([...rooms, {
      id: Date.now().toString(), name: "", roomType: "other", wallArea: 0, ceilingArea: 0, trimLength: 0, doorsWindows: 0, paintFinish: "flat", ceilingFinish: "flat", numberOfCoats: 2, includePrimer: true, surfaceCondition: "good"
    }]);
  };

  const updateRoom = (id: string, updatedRoom: Room) => {
    setRooms(rooms.map((room) => room.id === id ? updatedRoom : room));
  };

  const deleteRoom = (id: string) => {
    if (rooms.length === 1) {
      toast.error(language === "spanish" ? "Debe tener al menos una habitación" : "You must have at least one room");
      return;
    }
    setRooms(rooms.filter((room) => room.id !== id));
  };

  const calculateEstimate = () => {
    if (projectType === "roofWaterproofing") calculateRoofWaterproofingEstimate();
    else calculatePaintingEstimate();
  };

  const calculateRoofWaterproofingEstimate = () => {
    const laborCost = roofProject.squareFeet * roofProject.laborPricePerSqFt;
    const totalPailsCost = roofProject.pailLines.reduce((sum, line) => sum + line.quantity * line.pricePerPail, 0);
    const totalProductCost = roofProject.productLines.reduce((sum, line) => sum + line.quantity * line.price, 0);
    const totalMaterialsCost = totalPailsCost + totalProductCost;
    const taxMultiplier = parseFloat(taxRate) / 100;
    const materialsTax = totalMaterialsCost * taxMultiplier;
    const totalMaterialsWithTax = totalMaterialsCost + materialsTax;
    const breakdown: ProjectCosts["breakdown"] = roofProject.pailLines.map((line) => ({
      roomName: line.productName || (language === "spanish" ? "Sellador de Techo" : "Roof Sealer"),
      paintGallons: line.quantity, primerGallons: 0, laborHours: 0, roomCost: 0
    }));
    const creditAmount = parseFloat(quoteCredit) || 0;
    const total = laborCost + totalMaterialsWithTax - creditAmount;

    setResults({ paintCost: totalProductCost, pailsCost: totalPailsCost, primerCost: 0, laborCost, prepCost: 0, subtotal: totalMaterialsCost + laborCost + materialsTax, tax: materialsTax, total: total, breakdown });
    if (!termsManuallyEdited) setPdfTerms(getTermsText(language, total));
    if (!roofTermsManuallyEdited) setPdfRoofTerms(getRoofTermsText(language, total));
    toast.success(language === "spanish" ? "¡Estimado de sellado de techo calculado!" : "Roof waterproofing estimate calculated!");
  };

  const calculatePaintingEstimate = () => {
    let totalLaborCost = 0;
    let calcPrepCost = 0;
    const breakdown: ProjectCosts["breakdown"] = [];
    const paintProducts = paintProductLines.filter(p => p.type === 'paint');
    const primerProducts = paintProductLines.filter(p => p.type === 'primer');

    const effectivePaintCoverage = paintProducts.length > 0 ? paintProducts.reduce((sum, p) => sum + p.coveragePerGallon, 0) / paintProducts.length : parseFloat(coveragePerGallon);
    const effectivePrimerCoverage = primerProducts.length > 0 ? primerProducts.reduce((sum, p) => sum + p.coveragePerGallon, 0) / primerProducts.length : parseFloat(coveragePerGallon);

    let calcPaintGallons = 0;
    let calcPrimerGallons = 0;

    rooms.forEach((room) => {
      const totalWallArea = room.wallArea * room.numberOfCoats;
      const totalCeilingArea = room.ceilingArea * room.numberOfCoats;
      const combinedArea = totalWallArea + totalCeilingArea;
      calcPaintGallons += Math.ceil(combinedArea / effectivePaintCoverage);
      if (room.includePrimer) calcPrimerGallons += Math.ceil((room.wallArea + room.ceilingArea) / effectivePrimerCoverage);
    });

    const distribute = (products: typeof paintProductLines, calcTotal: number) => {
      const overriddenSum = products.filter(p => p.quantityOverridden).reduce((s, p) => s + p.quantity, 0);
      const autoProducts = products.filter(p => !p.quantityOverridden);
      const remaining = Math.max(calcTotal - overriddenSum, 0);
      if (autoProducts.length > 0) {
        const per = Math.round((remaining / autoProducts.length) * 10) / 10;
        autoProducts.forEach(p => { p.quantity = per; });
      }
      return overriddenSum + autoProducts.reduce((s, p) => s + p.quantity, 0);
    };

    const usePaintQty = paintProducts.length > 0 ? distribute(paintProducts, calcPaintGallons) : calcPaintGallons;
    const usePrimerQty = primerProducts.length > 0 ? distribute(primerProducts, calcPrimerGallons) : calcPrimerGallons;

    if (paintProducts.length > 0 || primerProducts.length > 0) {
      setPaintProductLines(prev => prev.map(p => {
        if (p.quantityOverridden) return p;
        const match = [...paintProducts, ...primerProducts].find(x => x.id === p.id);
        return match ? { ...p, quantity: match.quantity } : p;
      }));
    }

    const paintRatio = calcPaintGallons > 0 ? usePaintQty / calcPaintGallons : 1;
    const primerRatio = calcPrimerGallons > 0 ? usePrimerQty / calcPrimerGallons : 1;

    const totalPaintCost = paintProducts.length > 0 ? paintProducts.reduce((sum, p) => sum + p.quantity * p.pricePerUnit, 0) : usePaintQty * parseFloat(paintCostPerGallon);
    const totalPrimerCost = primerProducts.length > 0 ? primerProducts.reduce((sum, p) => sum + p.quantity * p.pricePerUnit, 0) : usePrimerQty * parseFloat(primerCostPerGallon);

    rooms.forEach((room) => {
      const conditionMultiplier = SURFACE_CONDITIONS.find((c) => c.value === room.surfaceCondition)?.multiplier || 1;
      const combinedArea = (room.wallArea * room.numberOfCoats) + (room.ceilingArea * room.numberOfCoats);
      const roomCalcPaint = Math.ceil(combinedArea / effectivePaintCoverage);
      const paintGallons = roomCalcPaint * paintRatio;
      let primerGallons = 0;
      if (room.includePrimer) primerGallons = Math.ceil((room.wallArea + room.ceilingArea) / effectivePrimerCoverage) * primerRatio;

      const baseHours = combinedArea / 100 * 1.5;
      const trimHours = room.trimLength / 20 * 0.5;
      const doorWindowHours = room.doorsWindows * 0.75;
      const totalHours = Math.ceil((baseHours + trimHours + doorWindowHours) * conditionMultiplier);
      const roomLaborCost = totalHours * parseFloat(laborRatePerHour);

      calcPrepCost += (room.trimLength * parseFloat(trimCostPerLinearFt)) + (room.doorsWindows * parseFloat(doorWindowCost));
      totalLaborCost += roomLaborCost;

      breakdown.push({ roomName: room.name || "Unnamed Room", paintGallons: Math.round(paintGallons * 10) / 10, primerGallons: Math.round(primerGallons * 10) / 10, laborHours: totalHours, roomCost: roomLaborCost });
    });

    const totalPrepCost = isPrepCostManuallyEdited ? (parseFloat(overridePrepCost) || 0) : calcPrepCost;
    if (!isPrepCostManuallyEdited) setOverridePrepCost(calcPrepCost.toFixed(2));

    const taxMultiplier = parseFloat(taxRate) / 100;
    const materialsCost = totalPaintCost + totalPrimerCost + totalPrepCost;
    const materialsTax = materialsCost * taxMultiplier;
    const subtotal = materialsCost + materialsTax + totalLaborCost;
    const total = subtotal - (parseFloat(quoteCredit) || 0);

    setResults({ paintCost: totalPaintCost, primerCost: totalPrimerCost, laborCost: totalLaborCost, prepCost: totalPrepCost, subtotal, tax: materialsTax, total, breakdown });
    if (!termsManuallyEdited) setPdfTerms(getTermsText(language, total));
    toast.success(language === "spanish" ? "¡Estimado calculado exitosamente!" : "Estimate calculated successfully!");
  };

  const handleAIPhotoEstimate = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzingPhoto(true);
    const toastId = toast.loading(language === "spanish" ? "Analizando foto con IA..." : "Analyzing photo with AI...");

    try {
      const imageUrl = URL.createObjectURL(file);
      let compressedImage: Blob;
      try {
        const image = new Image();
        await new Promise<void>((resolve, reject) => {
          image.onload = () => resolve();
          image.onerror = () => reject(new Error("Failed to load image"));
          image.src = imageUrl;
        });

        const scale = Math.min(1, 1024 / image.naturalWidth);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Unable to process image");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);

        compressedImage = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (blob) => blob ? resolve(blob) : reject(new Error("Unable to compress image")),
            "image/jpeg",
            0.8,
          );
        });
      } finally {
        URL.revokeObjectURL(imageUrl);
      }

      const base64String = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result;
          if (typeof result !== "string") {
            reject(new Error("Unable to read compressed image"));
            return;
          }
          resolve(result.split(",")[1]);
        };
        reader.onerror = () => reject(reader.error || new Error("Unable to read compressed image"));
        reader.readAsDataURL(compressedImage);
      });

      const { data, error } = await supabase.functions.invoke("analyze-room-photo", {
        body: { imageBase64: base64String, mimeType: "image/jpeg" },
      });

      if (error) {
        let errorMessage = error.message || "Failed to call Edge Function";
        if (error.context instanceof Response) {
          const responseText = await error.context.clone().text();
          if (responseText) {
            try {
              const responseBody = JSON.parse(responseText);
              errorMessage = responseBody.error || responseBody.message || responseText;
            } catch {
              errorMessage = responseText;
            }
          }
        }
        throw new Error(errorMessage);
      }
      if (data?.error) throw new Error(data.error);

      const newRoom: Room = {
        id: Date.now().toString(),
        name: "AI Estimated Room",
        roomType: "other",
        wallArea: data.wallArea || 0,
        ceilingArea: data.ceilingArea || 0,
        trimLength: 0,
        doorsWindows: data.doorsWindows || 0,
        paintFinish: "flat",
        ceilingFinish: "flat",
        numberOfCoats: 2,
        includePrimer: true,
        surfaceCondition: "good"
      };

      setRooms(prev => [...prev, newRoom]);
      toast.success(language === "spanish" ? "¡Habitación añadida por IA!" : "Room added by AI!", { id: toastId });
    } catch (err: any) {
      console.error("AI Error:", err);
      toast.error("Error: " + (err.message || "Failed to analyze image"), { id: toastId });
    } finally {
      setIsAnalyzingPhoto(false);
    }
  };

  const buildPDFDoc = async () => {
    if (!results) {
      toast.error(language === "spanish" ? "Por favor calcule un estimado primero" : "Please calculate an estimate first");
      return null;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPos = 10;

    const quoteNumber = Math.floor(100000 + Math.random() * 900000);
    const projectTypeLabel = language === "spanish" ? (projectType === "roofWaterproofing" ? "Sellado de Techo" : projectType === "interior" ? "Interior" : "Exterior") : (projectType === "roofWaterproofing" ? "Roof Waterproofing" : projectType === "interior" ? "Interior" : "Exterior");
    const fileName = language === "spanish" ? `${projectTypeLabel} ${clientInfo.name || 'Cliente'} ${quoteNumber}.pdf` : `${projectTypeLabel} ${clientInfo.name || 'Client'} ${quoteNumber}.pdf`;

    const t = {
      english: {
        title: projectType === "roofWaterproofing" ? "ROOF WATERPROOFING QUOTE" : "PAINT JOB QUOTE",
        quoteNumber: "Quote #", date: "Date", clientInfo: "CLIENT INFORMATION", name: "Name", address: "Address", phone: "Phone", email: "Email", projectDesc: "PROJECT DESCRIPTION", roomBreakdown: projectType === "roofWaterproofing" ? "MATERIALS BREAKDOWN" : "ROOM-BY-ROOM BREAKDOWN", paint: "Paint", primer: "Primer", labor: "Labor", roomTotal: "Room Total", costSummary: "COST SUMMARY", paintMaterials: "Paint Materials:", primerCost: "Primer:", laborType: "LABOR TYPE", laborCost: "Labor:", prepMaterials: "Prep & Materials:", totalEstimate: "TOTAL ESTIMATE:", additionalNotes: "ADDITIONAL NOTES", additionalProducts: "ADDITIONAL PRODUCTS", totalPailsCost: "Total Pails Cost:", totalProductsCost: "Total Products Cost:", terms: "", roofTerms: "", roofDimensions: "Roof Dimensions", squareFeet: "Square Feet", pailsNeeded: "5 Gallon Pails Needed", productName: "Product", quantity: "Quantity", laborPerSqFt: "Labor ($/sq ft)", pail: "pail", pails: "pails"
      },
      spanish: {
        title: projectType === "roofWaterproofing" ? "COTIZACIÓN DE SELLADO DE TECHO" : "COTIZACIÓN DE PINTURA",
        quoteNumber: "Cotización #", date: "Fecha", clientInfo: "INFORMACIÓN DEL CLIENTE", name: "Nombre", address: "Dirección", phone: "Teléfono", email: "Correo Electrónico", projectDesc: "DESCRIPCIÓN DEL PROYECTO", roomBreakdown: projectType === "roofWaterproofing" ? "DESGLOSE DE MATERIALES" : "DESGLOSE POR HABITACIÓN", paint: "Pintura", primer: "Primer", labor: "Mano de Obra", roomTotal: "Total de Habitación", costSummary: "RESUMEN DE COSTOS", paintMaterials: "Materiales de Pintura:", primerCost: "Primer:", laborType: "TIPO DE MANO DE OBRA", laborCost: "Mano de Obra:", prepMaterials: "Prep. y Materiales:", totalEstimate: "TOTAL DEL ESTIMADO:", additionalNotes: "NOTAS ADICIONALES", additionalProducts: "PRODUCTOS ADICIONALES", totalPailsCost: "Costo Total de Pailas:", totalProductsCost: "Costo Total de Productos:", terms: "", roofTerms: "", roofDimensions: "Dimensiones del Techo", squareFeet: "Pies Cuadrados", pailsNeeded: "Pailas de 5 Galones Necesarias", productName: "Producto", quantity: "Cantidad", laborPerSqFt: "Mano de Obra ($/pie cuadrado)", pail: "paila", pails: "pailas"
      }
    }[language];

    const logoImg = new Image();
    logoImg.src = borinquenLogo;
    await new Promise<void>((resolve) => { logoImg.onload = () => resolve(); logoImg.onerror = () => resolve(); });

    const canvas = document.createElement('canvas');
    canvas.width = logoImg.width; canvas.height = logoImg.height;
    const ctx = canvas.getContext('2d');
    if(ctx && logoImg.width > 0) ctx.drawImage(logoImg, 0, 0);
    const compressedLogo = logoImg.width > 0 ? canvas.toDataURL('image/jpeg', 0.8) : '';

    doc.setDrawColor(30, 30, 30); doc.setLineWidth(1.5); doc.line(10, 8, pageWidth - 10, 8);
    if (compressedLogo) doc.addImage(compressedLogo, 'JPEG', pageWidth - 55, 10, 42, 42);

    doc.setTextColor(20, 20, 20); doc.setFontSize(22); doc.setFont("helvetica", "bold"); doc.text(t.title, 10, 24);

    const now = new Date();
    const monthNames = language === 'spanish' ? ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentDate = `${now.getDate()}/${monthNames[now.getMonth()]}/${now.getFullYear()}`;

    doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.setTextColor(80, 80, 80); doc.text(`${t.quoteNumber}${quoteNumber}  |  ${t.date}: ${currentDate}`, 10, 32);

    doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.setTextColor(40, 40, 40); doc.text("BORINQUEN PAINTING SERVICES INC.", pageWidth - 10, 44, { align: 'right' });
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(100, 100, 100); doc.text("HC 1 Box 14525, AGUADILLA PR. 00603", pageWidth - 10, 49, { align: 'right' }); doc.text("787-431-3936 | borinquenpainting@gmail.com", pageWidth - 10, 54, { align: 'right' });

    yPos = 58;
    doc.setDrawColor(200, 200, 200); doc.setLineWidth(0.3); doc.line(10, yPos, pageWidth - 10, yPos); yPos += 8;

    if (projectType !== "roofWaterproofing") {
      doc.setFontSize(12); doc.setFont("helvetica", "bold"); doc.setTextColor(30, 30, 30);
      doc.text(projectType === "exterior" ? (language === "spanish" ? "Pintura Exterior" : "Exterior Painting") : (language === "spanish" ? "Pintura Interior" : "Interior Painting"), 10, yPos);
      yPos += 8;
    }

    if (clientInfo.name) {
      doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.setTextColor(120, 120, 120); doc.text(t.clientInfo, 10, yPos); yPos += 6;
      doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.setTextColor(30, 30, 30); doc.text(`${t.name}: ${clientInfo.name}`, 10, yPos); yPos += 5;
      if (clientInfo.address) { doc.text(`${t.address}: ${clientInfo.address}`, 10, yPos); yPos += 5; }
      if (clientInfo.phone) { doc.text(`${t.phone}: ${clientInfo.phone}`, 10, yPos); yPos += 5; }
      if (clientInfo.email) { doc.text(`${t.email}: ${clientInfo.email}`, 10, yPos); yPos += 5; }
      yPos += 3;
    }

    if (clientInfo.projectDescription) {
      doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.setTextColor(120, 120, 120); doc.text(t.projectDesc, 10, yPos); yPos += 6;
      doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.setTextColor(30, 30, 30);
      const descItems = clientInfo.projectDescription.split(/\r?\n|(?<=\.)\s+/).map((s: string) => s.replace(/^[-•*]\s*/, "").trim()).filter((s: string) => s.length > 0);
      descItems.forEach((item: string) => {
        const lines = doc.splitTextToSize(`•  ${item}`, pageWidth - 26);
        lines.forEach((line: string, i: number) => doc.text(line, 13, yPos + i * 4.5));
        yPos += lines.length * 4.5 + 1;
      });
      yPos += 3;
    }

    doc.setDrawColor(200, 200, 200); doc.setLineWidth(0.3); doc.line(10, yPos, pageWidth - 10, yPos); yPos += 7;

    if (projectType === "roofWaterproofing") {
      doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.setTextColor(120, 120, 120); doc.text(`${t.roofDimensions}: ${roofProject.squareFeet.toFixed(0)} ${t.squareFeet}`.toUpperCase(), 10, yPos); yPos += 7;
      doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.setTextColor(30, 30, 30);
      roofProject.pailLines.forEach((line) => {
        doc.text(`${line.productName || (language === 'spanish' ? 'Sellador de Techo' : 'Roof Sealer')}: ${line.quantity} ${line.quantity === 1 ? t.pail : t.pails}`, 10, yPos); yPos += 5;
      });
      yPos += 3;
      const validProducts = roofProject.productLines.filter((p) => p.productName && (p.quantity > 0 || p.price > 0));
      if (validProducts.length > 0) {
        doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.setTextColor(120, 120, 120); doc.text(t.additionalProducts, 10, yPos); yPos += 6;
        doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.setTextColor(30, 30, 30);
        validProducts.forEach((product) => { doc.text(`${product.productName}: ${language === "spanish" ? "Cant." : "Qty"} ${product.quantity}`, 10, yPos); yPos += 5; });
        yPos += 3;
      }
    } else {
      const totalPaintGallons = results.breakdown.reduce((sum, room) => sum + room.paintGallons, 0);
      const totalPrimerGallons = results.breakdown.reduce((sum, room) => sum + room.primerGallons, 0);
      const totalSquareFootage = rooms.reduce((sum, room) => sum + room.wallArea + room.ceilingArea, 0);
      const showPaintGal = isIncluded("paintCost") && totalPaintGallons > 0;
      const showPrimerGal = isIncluded("primerCost") && totalPrimerGallons > 0;
      const totalParts: string[] = [];
      if (showPaintGal) totalParts.push(`${totalPaintGallons.toFixed(1)}${language === "spanish" ? "gal pintura" : "gal paint"}`);
      if (showPrimerGal) totalParts.push(`${totalPrimerGallons.toFixed(1)}gal primer`);
      totalParts.push(`${totalSquareFootage.toFixed(0)} ${language === "spanish" ? "pies²" : "sq ft"}`);

      doc.setFontSize(10); doc.setFont("helvetica", "bold"); doc.setTextColor(30, 30, 30); doc.text(`Total: ${totalParts.join(" | ")}`, 10, yPos); yPos += 7;

      const validPaintProducts = paintProductLines.filter((p) => p.productName && p.productName !== "__custom" || p.customProductName).filter((p) => p.type === "primer" ? showPrimerGal : showPaintGal);
      if (validPaintProducts.length > 0) {
        doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.setTextColor(120, 120, 120);
        const productsHeading = showPaintGal && showPrimerGal ? (language === "spanish" ? "PRODUCTOS DE PINTURA Y PRIMER" : "PAINT & PRIMER PRODUCTS") : showPrimerGal ? (language === "spanish" ? "PRODUCTOS DE PRIMER" : "PRIMER PRODUCTS") : (language === "spanish" ? "PRODUCTOS DE PINTURA" : "PAINT PRODUCTS");
        doc.text(productsHeading, 10, yPos); yPos += 6;
        doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.setTextColor(30, 30, 30);
        validPaintProducts.forEach((product) => {
          const displayName = product.productName === "__custom" ? (product.customProductName || "") : product.productName;
          const typeLabel = product.type === "paint" ? (language === "spanish" ? "Pintura" : "Paint") : "Primer";
          doc.text(`${displayName} (${typeLabel})`, 10, yPos); yPos += 5;
        });
        yPos += 3;
      }
    }

    const costItems: [string, string][] = [];
    const creditAmount = parseFloat(quoteCredit) || 0;
    const creditLabel = language === 'spanish' ? 'Crédito de Cotización:' : 'Quote Credit:';
    const taxLabel = language === 'spanish' ? `Impuesto (${taxRate}%):` : `Tax (${taxRate}%):`;
    let includedTotal = 0; let fullTotal = 0;
    
    const pushItem = (key: string, label: string, value: string, amount: number) => {
      fullTotal += amount; if (!isIncluded(key)) return; costItems.push([label, value]); includedTotal += amount;
    };

    if (projectType === "roofWaterproofing") {
      if (results.pailsCost !== undefined && results.pailsCost > 0) pushItem("pailsCost", t.totalPailsCost, `$${fmt(results.pailsCost)}`, results.pailsCost);
      if (results.paintCost > 0) pushItem("productsCost", t.totalProductsCost, `$${fmt(results.paintCost)}`, results.paintCost);
      if (results.tax > 0) pushItem("tax", taxLabel, `$${fmt(results.tax)}`, results.tax);
      if (creditAmount !== 0) pushItem("credit", creditLabel, creditAmount > 0 ? `-$${fmt(creditAmount)}` : `+$${fmt(Math.abs(creditAmount))}`, -creditAmount);
      pushItem("labor", t.laborCost, `$${fmt(results.laborCost)}`, results.laborCost);
    } else {
      pushItem("paintCost", t.paintMaterials, `$${fmt(results.paintCost)}`, results.paintCost);
      const hasPrimer = results.breakdown.some((room) => room.primerGallons > 0);
      if (hasPrimer) pushItem("primerCost", t.primerCost, `$${fmt(results.primerCost)}`, results.primerCost);
      if (results.prepCost > 0) pushItem("prepCost", t.prepMaterials, `$${fmt(results.prepCost)}`, results.prepCost);
      if (results.pailsCost != null && results.pailsCost > 0) pushItem("pailsCost", language === "spanish" ? "Pailas/Selladores:" : "Pails/Sealers:", `$${fmt(results.pailsCost)}`, results.pailsCost);
      if (results.tax > 0) pushItem("tax", taxLabel, `$${fmt(results.tax)}`, results.tax);
      if (creditAmount !== 0) pushItem("credit", creditLabel, creditAmount > 0 ? `-$${fmt(creditAmount)}` : `+$${fmt(Math.abs(creditAmount))}`, -creditAmount);
      pushItem("labor", t.laborCost, `$${fmt(results.laborCost)}`, results.laborCost);
    }

    if (costItems.length > 0) {
      doc.setDrawColor(200, 200, 200); doc.setLineWidth(0.3); doc.line(10, yPos, pageWidth - 10, yPos); yPos += 7;
      doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.setTextColor(120, 120, 120); doc.text(t.costSummary, 10, yPos); yPos += 7;
      doc.setFontSize(11); doc.setFont("helvetica", "normal"); doc.setTextColor(30, 30, 30);
      costItems.forEach(([label, value]) => { doc.text(label, 10, yPos); doc.text(value, pageWidth - 10, yPos, { align: 'right' }); yPos += 6; });
    }

    yPos += 2;
    if (yPos + 20 > pageHeight - 10) { doc.addPage(); yPos = 20; }

    doc.setDrawColor(30, 30, 30); doc.setLineWidth(0.8); doc.line(10, yPos, pageWidth - 10, yPos); yPos += 8;
    const liveTotal = costItems.length > 0 ? includedTotal : fullTotal;
    doc.setFontSize(16); doc.setFont("helvetica", "bold"); doc.setTextColor(20, 20, 20);
    doc.text(t.totalEstimate, 10, yPos); doc.text(`$${fmt(liveTotal)}`, pageWidth - 10, yPos, { align: 'right' });

    if (clientInfo.manualNotes) {
      yPos += 10; doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.setTextColor(120, 120, 120); doc.text(t.additionalNotes, 10, yPos); yPos += 6;
      doc.setFontSize(9); doc.setFont("helvetica", "normal"); doc.setTextColor(50, 50, 50);
      const notesLines = doc.splitTextToSize(clientInfo.manualNotes, pageWidth - 20);
      notesLines.forEach((line: string) => { doc.text(line, 10, yPos); yPos += 4.5; });
    }

    const termsText = (projectType === "roofWaterproofing" ? pdfRoofTerms : pdfTerms).split(/\r?\n+/).map((s: string) => s.replace(/^[-•*]\s*/, "").trim()).filter((s: string) => s.length > 0).join(" ");
    doc.setFontSize(10); doc.setFont("helvetica", "bold"); doc.setTextColor(100, 100, 100);
    const termsTitle = language === "spanish" ? "TÉRMINOS Y CONDICIONES" : "TERMS & CONDITIONS";
    const termsLineHeight = 3.8; doc.setFont("helvetica", "normal"); doc.setFontSize(8.5);
    const termsLines = doc.splitTextToSize(termsText, pageWidth - 20);
    const termsBlockHeight = 6 + termsLines.length * termsLineHeight;
    const minYPos = yPos + 10;
    const footerStartY = Math.max(pageHeight - 12 - termsBlockHeight, minYPos);

    doc.setDrawColor(210, 210, 210); doc.setLineWidth(0.2); doc.line(10, footerStartY - 3, pageWidth - 10, footerStartY - 3);
    doc.setFontSize(10); doc.setFont("helvetica", "bold"); doc.setTextColor(100, 100, 100); doc.text(termsTitle, 10, footerStartY);

    let termsY = footerStartY + 6; doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(80, 80, 80);
    termsLines.forEach((line: string) => { doc.text(line, 10, termsY); termsY += termsLineHeight; });

    return { doc, fileName };
  };

  const generatePDF = async () => {
    const result = await buildPDFDoc();
    if (!result) return;
    result.doc.save(result.fileName);
    toast.success(language === "spanish" ? "¡PDF profesional generado!" : "Professional PDF generated!");
  };

  const generatePDFBlob = async () => {
    const result = await buildPDFDoc();
    if (!result) return null;
    return result.doc.output('blob');
  };

  const generateReceipt = async () => {
    if (!results) return toast.error(language === "spanish" ? "Por favor calcule un estimado primero" : "Please calculate an estimate first");
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const deposit = 500; const total = results.total;
    const seventy = total * 0.70; const thirtyMinusDeposit = Math.max(0, total * 0.30 - deposit);
    const receiptNumber = Math.floor(100000 + Math.random() * 900000);
    const fileName = language === "spanish" ? `Recibo ${clientInfo.name || 'Deposito'} ${receiptNumber}.pdf` : `Receipt ${clientInfo.name || 'Deposit'} ${receiptNumber}.pdf`;

    const now = new Date();
    const monthNames = language === 'spanish' ? ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentDate = `${now.getDate()}/${monthNames[now.getMonth()]}/${now.getFullYear()}`;

    const logoImg = new Image(); logoImg.src = borinquenLogo;
    await new Promise<void>((resolve) => { logoImg.onload = () => resolve(); logoImg.onerror = () => resolve(); });
    const canvas = document.createElement('canvas'); canvas.width = logoImg.width; canvas.height = logoImg.height;
    const ctx = canvas.getContext('2d'); if(ctx && logoImg.width > 0) ctx.drawImage(logoImg, 0, 0);
    const compressedLogo = logoImg.width > 0 ? canvas.toDataURL('image/jpeg', 0.8) : '';

    doc.setDrawColor(30, 30, 30); doc.setLineWidth(1.5); doc.line(10, 8, pageWidth - 10, 8);
    if (compressedLogo) doc.addImage(compressedLogo, 'JPEG', pageWidth - 55, 10, 42, 42);
    doc.setTextColor(20, 20, 20); doc.setFontSize(22); doc.setFont("helvetica", "bold");
    doc.text(language === "spanish" ? "RECIBO DE DEPÓSITO" : "DEPOSIT RECEIPT", 10, 24);
    doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.setTextColor(80, 80, 80);
    doc.text(`${language === "spanish" ? "Recibo" : "Receipt"} #${receiptNumber}  |  ${language === "spanish" ? "Fecha" : "Date"}: ${currentDate}`, 10, 32);
    doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.setTextColor(40, 40, 40);
    doc.text("BORINQUEN PAINTING SERVICES INC.", pageWidth - 10, 44, { align: 'right' });
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(100, 100, 100);
    doc.text("HC 1 Box 14525, AGUADILLA PR. 00603", pageWidth - 10, 49, { align: 'right' });
    doc.text("787-431-3936 | borinquenpainting@gmail.com", pageWidth - 10, 54, { align: 'right' });
    let yPos = 58; doc.setDrawColor(200, 200, 200); doc.setLineWidth(0.3); doc.line(10, yPos, pageWidth - 10, yPos); yPos += 8;

    if (clientInfo.name) {
      doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.setTextColor(120, 120, 120);
      doc.text(language === "spanish" ? "INFORMACIÓN DEL CLIENTE" : "CLIENT INFORMATION", 10, yPos); yPos += 6;
      doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.setTextColor(30, 30, 30);
      doc.text(`${language === "spanish" ? "Nombre" : "Name"}: ${clientInfo.name}`, 10, yPos); yPos += 5;
      if (clientInfo.address) { doc.text(`${language === "spanish" ? "Dirección" : "Address"}: ${clientInfo.address}`, 10, yPos); yPos += 5; }
      if (clientInfo.phone) { doc.text(`${language === "spanish" ? "Teléfono" : "Phone"}: ${clientInfo.phone}`, 10, yPos); yPos += 5; }
      if (clientInfo.email) { doc.text(`${language === "spanish" ? "Correo" : "Email"}: ${clientInfo.email}`, 10, yPos); yPos += 5; }
      yPos += 5;
    }
    doc.setDrawColor(200, 200, 200); doc.setLineWidth(0.3); doc.line(10, yPos, pageWidth - 10, yPos); yPos += 8;
    doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.setTextColor(120, 120, 120); doc.text(language === "spanish" ? "CARGO" : "CHARGE", 10, yPos); yPos += 7;
    doc.setFontSize(12); doc.setFont("helvetica", "bold"); doc.setTextColor(30, 30, 30);
    doc.text(language === "spanish" ? "Depósito para reservar espacio en agenda" : "Deposit to reserve schedule space", 10, yPos); yPos += 8;
    doc.setDrawColor(30, 30, 30); doc.setLineWidth(0.8); doc.line(10, yPos, pageWidth - 10, yPos); yPos += 8;
    doc.setFontSize(18); doc.setFont("helvetica", "bold"); doc.setTextColor(20, 20, 20);
    doc.text(`${language === "spanish" ? "TOTAL COBRADO:" : "AMOUNT CHARGED:"}  $${fmt(deposit)}`, 10, yPos); yPos += 14;

    doc.setDrawColor(200, 200, 200); doc.setLineWidth(0.3); doc.line(10, yPos, pageWidth - 10, yPos); yPos += 8;
    doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.setTextColor(120, 120, 120); doc.text(language === "spanish" ? "DESGLOSE DE PAGOS DEL PROYECTO" : "PROJECT PAYMENT BREAKDOWN", 10, yPos); yPos += 8;
    doc.setFontSize(11); doc.setFont("helvetica", "normal"); doc.setTextColor(30, 30, 30);
    const paymentRows: [string, string][] = language === "spanish" ? [["Total del Estimado:", `$${fmt(total)}`], ["Depósito (no reembolsable):", `$${fmt(deposit)}`], ["Pago antes de comenzar:", `$${fmt(seventy)}`], ["Pago al completar:", `$${fmt(thirtyMinusDeposit)}`]] : [["Total Estimate:", `$${fmt(total)}`], ["Deposit (non-refundable):", `$${fmt(deposit)}`], ["Payment before starting:", `$${fmt(seventy)}`], ["Payment upon completion:", `$${fmt(thirtyMinusDeposit)}`]];
    paymentRows.forEach(([label, value]) => { doc.text(label, 10, yPos); doc.text(value, pageWidth - 10, yPos, { align: 'right' }); yPos += 7; });
    yPos += 5; doc.setDrawColor(200, 200, 200); doc.setLineWidth(0.3); doc.line(10, yPos, pageWidth - 10, yPos); yPos += 10;
    doc.setFontSize(9); doc.setFont("helvetica", "italic"); doc.setTextColor(80, 80, 80);
    const noteText = language === "spanish" ? "Este depósito de $500.00 no es reembolsable. El depósito se aplica al balance total del proyecto. Gracias por su preferencia." : "This $500.00 deposit is non-refundable. The deposit applies to the total project balance. Thank you for your business.";
    const noteLines = doc.splitTextToSize(noteText, pageWidth - 20);
    noteLines.forEach((line: string) => { doc.text(line, 10, yPos); yPos += 5; });
    doc.save(fileName); toast.success(language === "spanish" ? "¡Recibo de depósito generado!" : "Deposit receipt generated!");
  };

  const uploadToMega = async (file: File, fileType: 'photo' | 'video' | 'quote') => {
    if (!clientInfo.name) return toast.error(language === "spanish" ? "Por favor ingrese el nombre del cliente primero" : "Please enter the client name first");
    if (fileType === 'video' && file.size > 40 * 1024 * 1024) return toast.error(language === "spanish" ? "El video es muy grande (máximo 40MB)" : "Video is too large (max 40MB)");

    const toastId = toast.loading(language === "spanish" ? "Subiendo a MEGA..." : "Uploading to MEGA...");
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64String = (reader.result as string).split(',')[1];
        const { data, error } = await supabase.functions.invoke("upload-to-mega", {
          body: { fileData: base64String, fileName: file.name, clientName: clientInfo.name, fileType: fileType },
        });
        if (error) throw error;
        toast.success(language === "spanish" ? "¡Subido a MEGA!" : "Uploaded to MEGA!", { id: toastId });
      };
      reader.readAsDataURL(file);
    } catch (err: any) { toast.error("Upload failed: " + err.message, { id: toastId }); }
  };

  const openContractReview = () => {
    if (!results) {
      toast.error(language === "spanish" ? "Calcule un estimado primero." : "Calculate an estimate first.");
      return;
    }

    const included = (key: string, amount: number) => isIncluded(key) ? amount : 0;
    const appliedCredit = included("credit", parseFloat(quoteCredit) || 0);
    const labor = included("labor", results.laborCost);
    const tax = included("tax", results.tax);
    let paintMaterials = 0;
    let pails = 0;
    let additionalProducts = 0;
    let total: number;
    let materialLines: ContractMaterialLine[];

    if (projectType === "roofWaterproofing") {
      pails = included("pailsCost", results.pailsCost || 0);
      additionalProducts = included("productsCost", results.paintCost);
      total = pails + additionalProducts + tax + labor - appliedCredit;
      materialLines = [
        ...roofProject.pailLines
          .filter((line) => line.quantity > 0)
          .map((line) => ({
            name: line.productName || (language === "spanish" ? "Sellador de techo" : "Roof sealer"),
            quantity: `${line.quantity} ${language === "spanish" ? "pailas de 5 gal" : "5-gal pails"}`,
            specification: `${line.coveragePerPail} ${language === "spanish" ? "pies² por paila" : "sq ft per pail"}`,
          })),
        ...roofProject.productLines
          .filter((line) => line.productName && line.quantity > 0)
          .map((line) => ({
            name: line.productName,
            quantity: String(line.quantity),
            specification: language === "spanish" ? "Producto adicional" : "Additional product",
          })),
      ];
      additionalProducts -= appliedCredit;
    } else {
      const paintCost = included("paintCost", results.paintCost);
      const primerCost = included("primerCost", results.primerCost);
      const prepCost = included("prepCost", results.prepCost);
      pails = included("pailsCost", results.pailsCost || 0);
      paintMaterials = paintCost + primerCost + prepCost + pails - appliedCredit;
      total = paintMaterials + tax + labor;
      materialLines = paintProductLines
        .filter((line) => line.productName && line.quantity > 0)
        .map((line) => ({
          name: line.productName === "__custom" ? (line.customProductName || "") : line.productName,
          quantity: `${line.quantity} ${language === "spanish" ? "gal" : "gal"}`,
          specification: line.type === "primer" ? "Primer" : (language === "spanish" ? "Pintura" : "Paint"),
        }));
      if (materialLines.length === 0) {
        const paintGallons = results.breakdown.reduce((sum, room) => sum + room.paintGallons, 0);
        const primerGallons = results.breakdown.reduce((sum, room) => sum + room.primerGallons, 0);
        if (paintGallons > 0) {
          materialLines.push({
            name: language === "spanish" ? "Pintura" : "Paint",
            quantity: `${paintGallons.toFixed(1)} gal`,
            specification: "",
          });
        }
        if (primerGallons > 0) {
          materialLines.push({
            name: "Primer",
            quantity: `${primerGallons.toFixed(1)} gal`,
            specification: "",
          });
        }
      }
    }

    if (total <= 0) {
      toast.error(language === "spanish" ? "El total del estimado debe ser mayor que cero." : "The estimate total must be greater than zero.");
      return;
    }

    const now = new Date();
    const issueDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const contractNumber = Math.floor(100000 + Math.random() * 900000);
    const quoteNumber = Math.floor(100000 + Math.random() * 900000);
    const deposit = Math.min(500, total);
    const commencementPayment = Math.max(0, total * 0.7 - deposit);
    const finalBalance = Math.max(0, total - deposit - commencementPayment);

    setContractDraft({
      language,
      service: projectType === "roofWaterproofing" ? "roof" : "painting",
      contractNumber: `BPS-${now.getFullYear()}-${contractNumber}`,
      quoteReference: `EST-${quoteNumber}`,
      issueDate,
      clientName: clientInfo.name,
      clientId: "",
      phone: clientInfo.phone,
      email: clientInfo.email,
      propertyAddress: clientInfo.address,
      projectDescription: clientInfo.projectDescription,
      startDate: "",
      endDate: "",
      roofSquareFeet: roofProject.squareFeet,
      materialLines,
      paintMaterials,
      pails,
      additionalProducts,
      tax,
      labor,
      total,
      deposit,
      commencementPayment,
      finalBalance,
      quoteCredit: appliedCredit,
    });
    setShowContractDialog(true);
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4 sm:space-y-5 overflow-x-hidden">
      <div className="rounded-2xl border border-border/50 bg-card p-4 sm:p-6 shadow-[var(--shadow-card)]">
        <div className="mb-5">
          <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5 block">{language === "spanish" ? "Tipo de Proyecto" : "Project Type"}</Label>
          <div className="grid grid-cols-3 gap-2">
            <Button type="button" variant={projectType === "interior" ? "default" : "outline"} onClick={() => setProjectType("interior")} className={`h-11 text-xs sm:text-sm font-bold rounded-xl transition-all duration-200 ${projectType === "interior" ? "shadow-md" : "border-border/50"}`}>{t('interior')}</Button>
            <Button type="button" variant={projectType === "exterior" ? "default" : "outline"} onClick={() => setProjectType("exterior")} className={`h-11 text-xs sm:text-sm font-bold rounded-xl transition-all duration-200 ${projectType === "exterior" ? "shadow-md" : "border-border/50"}`}>{t('exterior')}</Button>
            <Button type="button" variant={projectType === "roofWaterproofing" ? "default" : "outline"} onClick={() => setProjectType("roofWaterproofing")} className={`h-11 text-xs sm:text-sm font-bold rounded-xl transition-all duration-200 ${projectType === "roofWaterproofing" ? "shadow-md" : "border-border/50"}`}>{t('roofWaterproofing')}</Button>
          </div>
        </div>

        <ClientInfoForm clientInfo={clientInfo} onChange={(info) => {
          if (info.projectDescription !== clientInfo.projectDescription) setDescManuallyEdited(true);
          setClientInfo(info);
        }} />
      </div>

      {projectType === "roofWaterproofing" ? (
        <div className="space-y-4">
          <RoofWaterproofingCalculator project={roofProject} onChange={setRoofProject} />
          <div className="pt-4 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
            <div><Label htmlFor="quoteCreditRoof">{language === "spanish" ? "Crédito de Cotización ($)" : "Quote Credit ($)"}</Label><Input id="quoteCreditRoof" type="number" step="0.01" value={quoteCredit} onChange={(e) => setQuoteCredit(e.target.value)} /></div>
            <div><Label htmlFor="taxRateRoof">{language === "spanish" ? "Impuesto (%)" : "Tax (%)"}</Label><Input id="taxRateRoof" type="number" step="0.01" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} /></div>
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <h3 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2"><span className="w-1 h-5 bg-primary rounded-full" />{t('roomsAndAreas')}</h3>
              <div className="flex gap-2">
                
                <Button variant="outline" className="relative overflow-hidden border-purple-500 text-purple-600 hover:bg-purple-50 font-bold shadow-md rounded-xl text-xs" asChild disabled={isAnalyzingPhoto}>
                  <label className="cursor-pointer">
                    {isAnalyzingPhoto ? "Analyzing..." : "📷 AI Photo Estimate"}
                    <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleAIPhotoEstimate} disabled={isAnalyzingPhoto} />
                  </label>
                </Button>

                <Button onClick={addRoom} className="font-bold shadow-md rounded-xl text-xs">{t('addRoom')}</Button>
              </div>
            </div>

            {rooms.map((room) => <RoomCalculator key={room.id} room={room} onUpdate={(updatedRoom) => updateRoom(room.id, updatedRoom)} onDelete={() => deleteRoom(room.id)} />)}
          </div>

          <div className="rounded-2xl border border-border/50 bg-card p-4 sm:p-6 shadow-[var(--shadow-card)]">
            <h3 className="text-xl font-bold tracking-tight text-foreground mb-5 flex items-center gap-2"><span className="w-1 h-5 bg-primary rounded-full" />{language === "spanish" ? "Productos, Precios y Configuración" : "Products, Pricing & Configuration"}</h3>
            <div className="mb-6">
              <div className="flex items-center justify-between flex-wrap gap-3 mb-3">
                <h4 className="text-lg font-semibold text-foreground">{language === "spanish" ? "Productos de Pintura y Primer" : "Paint & Primer Products"}</h4>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" className="border-green-500 text-green-600 hover:bg-green-50 hover:text-green-700" size="sm" onClick={() => { setOverridePaintQty(""); setOverridePrimerQty(""); setOverridePrepCost(""); setPaintProductLines(prev => prev.map(p => ({ ...p, quantity: 0, quantityOverridden: false }))); }}>{language === "spanish" ? "Resetear Cant." : "Reset Qty"}</Button>
                  <Button onClick={addPaintProduct} size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-md">{language === "spanish" ? "Agregar Pintura" : "Add Paint"}</Button>
                </div>
              </div>
              {paintProductLines.length === 0 && <p className="text-sm text-muted-foreground">{language === "spanish" ? "Agregue productos de pintura y primer para incluirlos en el estimado." : "Add paint and primer products to include them in the estimate."}</p>}
              <div className="space-y-3">
                {paintProductLines.map((product) => (
                  <div key={product.id} className="grid grid-cols-1 sm:grid-cols-8 gap-3 p-3 border rounded-lg bg-card">
                    <div className="sm:col-span-2">
                      <Label className="text-xs">{language === "spanish" ? "Nombre del Producto" : "Product Name"}</Label>
                      {projectType === "exterior" ? (
                        <select value={product.productName} onChange={(e) => updatePaintProduct(product.id, "productName", e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                          <option value="">{language === "spanish" ? "Seleccionar producto..." : "Select product..."}</option>
                          {EXTERIOR_PRODUCTS.map((ep) => <option key={ep.name} value={ep.name}>{ep.name} — ${ep.pro}</option>)}
                          <option value="__custom">{language === "spanish" ? "— Otro (escribir)" : "— Other (custom)"}</option>
                        </select>
                      ) : projectType === "interior" ? (
                        <select value={product.productName} onChange={(e) => updatePaintProduct(product.id, "productName", e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                          <option value="">{language === "spanish" ? "Seleccionar producto..." : "Select product..."}</option>
                          {INTERIOR_PRODUCTS.map((ip) => <option key={ip.name} value={ip.name}>{ip.name} — ${ip.price.toFixed(2)}</option>)}
                          <option value="__custom">{language === "spanish" ? "— Otro (escribir)" : "— Other (custom)"}</option>
                        </select>
                      ) : (<Input placeholder={language === "spanish" ? "ej., Pintura Behr" : "e.g., Behr Paint"} value={product.productName} onChange={(e) => updatePaintProduct(product.id, "productName", e.target.value)} />)}
                      {(projectType === "exterior" || projectType === "interior") && product.productName === "__custom" && (
                        <Input className="mt-1" placeholder={language === "spanish" ? "Nombre personalizado" : "Custom name"} value={product.customProductName || ""} onChange={(e) => setPaintProductLines(paintProductLines.map((p) => p.id === product.id ? { ...p, customProductName: e.target.value } : p))} />
                      )}
                    </div>
                    <div>
                      <Label className="text-xs">{language === "spanish" ? "Tipo" : "Type"}</Label>
                      <select value={product.type} onChange={(e) => updatePaintProduct(product.id, "type", e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                        <option value="paint">{language === "spanish" ? "Pintura" : "Paint"}</option>
                        <option value="primer">{language === "spanish" ? "Primer" : "Primer"}</option>
                      </select>
                    </div>
                    <div><Label className="text-xs">{language === "spanish" ? "Galones" : "Gallons"}</Label><Input type="number" step="0.1" min="0" value={product.quantity} onChange={(e) => { const val = parseFloat(e.target.value) || 0; setPaintProductLines(prev => prev.map(p => p.id === product.id ? { ...p, quantity: val, quantityOverridden: true } : p)); }} /></div>
                    <div><Label className="text-xs">{language === "spanish" ? "Precio/Unidad ($)" : "Price/Unit ($)"}</Label><Input type="number" step="0.01" value={product.pricePerUnit} onChange={(e) => updatePaintProduct(product.id, "pricePerUnit", parseFloat(e.target.value) || 0)} /></div>
                    <div><Label className="text-xs">{language === "spanish" ? "Cobertura Galon" : "Coverage/Gal (sq ft)"}</Label><Input type="number" step="1" value={product.coveragePerGallon} onChange={(e) => updatePaintProduct(product.id, "coveragePerGallon", parseFloat(e.target.value) || 350)} /></div>
                    <div className="flex items-end"><Button variant="destructive" size="sm" onClick={() => deletePaintProduct(product.id)} className="w-full">{t('delete')}</Button></div>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-4 border-t border-border">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div><Label htmlFor="overridePrepCost">{language === "spanish" ? "Prep. y Materiales ($)" : "Prep & Materials ($)"}</Label><Input id="overridePrepCost" type="number" step="0.01" min="0" value={overridePrepCost} placeholder={language === "spanish" ? "Auto-calculado" : "Auto-calculated"} onChange={(e) => { setOverridePrepCost(e.target.value); setIsPrepCostManuallyEdited(true); }} /></div>
                  <div><Label htmlFor="quoteCredit">{language === "spanish" ? "Crédito de Cotización ($)" : "Quote Credit ($)"}</Label><Input id="quoteCredit" type="number" step="0.01" value={quoteCredit} onChange={(e) => setQuoteCredit(e.target.value)} /></div>
                </div>
              </div>
            </div>
            <Separator className="my-4" />
            <details className="group">
              <summary className="cursor-pointer list-none flex items-center justify-between"><h4 className="text-lg font-semibold text-foreground">{t('pricingConfiguration')}</h4><span className="text-muted-foreground text-sm group-open:hidden">{language === "spanish" ? "Expandir" : "Expand"}</span><span className="text-muted-foreground text-sm hidden group-open:inline">{language === "spanish" ? "Colapsar" : "Collapse"}</span></summary>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <div><Label htmlFor="laborRate">{t('laborRate')}</Label><Input id="laborRate" type="number" step="0.01" value={laborRatePerHour} onChange={(e) => setLaborRatePerHour(e.target.value)} /></div>
                <div><Label htmlFor="doorWindowCost">{t('doorWindowCost')}</Label><Input id="doorWindowCost" type="number" step="0.01" value={doorWindowCost} onChange={(e) => setDoorWindowCost(e.target.value)} /></div>
                <div><Label htmlFor="taxRate">{t('taxRate')}</Label><Input id="taxRate" type="number" step="0.1" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} /></div>
              </div>
            </details>
          </div>
        </>
      )}

      <div className="rounded-2xl border border-border/50 bg-card p-3 sm:p-6 shadow-[var(--shadow-card)] overflow-x-auto">
        <details className="group mb-3">
          <summary className="cursor-pointer list-none flex items-center justify-between"><Label>{t('manualNotes')}</Label><span className="text-muted-foreground text-xs group-open:hidden">{language === "spanish" ? "Expandir" : "Expand"}</span><span className="text-muted-foreground text-xs hidden group-open:inline">{language === "spanish" ? "Colapsar" : "Collapse"}</span></summary>
          <textarea id="manualNotes" value={clientInfo.manualNotes} onChange={(e) => { setClientInfo({ ...clientInfo, manualNotes: e.target.value }); setNotesManuallyEdited(true); }} className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 mt-2" placeholder={t('manualNotesPlaceholder')} />
        </details>

        <details className="group mb-4">
          <summary className="cursor-pointer list-none flex items-center justify-between"><Label>{language === 'english' ? 'PDF Terms & Conditions' : 'Términos y Condiciones del PDF'}</Label><span className="text-muted-foreground text-xs group-open:hidden">{language === "spanish" ? "Expandir" : "Expand"}</span><span className="text-muted-foreground text-xs hidden group-open:inline">{language === "spanish" ? "Colapsar" : "Collapse"}</span></summary>
          <textarea id="pdfTerms" value={projectType === "roofWaterproofing" ? pdfRoofTerms : pdfTerms} onChange={(e) => { if (projectType === "roofWaterproofing") { setPdfRoofTerms(e.target.value); setRoofTermsManuallyEdited(true); } else { setPdfTerms(e.target.value); setTermsManuallyEdited(true); } }} className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 mt-2" placeholder={language === 'english' ? 'Enter terms and conditions for the PDF...' : 'Ingrese los términos y condiciones para el PDF...'} />
        </details>

        {currentProjectId && (
          <div className="flex items-center gap-3 mb-4 p-3 bg-muted/30 rounded-xl border border-border/50">
            <Label className="text-sm font-semibold shrink-0">{language === "spanish" ? "Estado del Proyecto:" : "Project Status:"}</Label>
            <select value={projectStatus} onChange={async (newStatus) => { setProjectStatus(newStatus.target.value); const { error } = await supabase.from('projects').update({ status: newStatus.target.value }).eq('id', currentProjectId); if (error) toast.error("Failed to update status"); else { toast.success(language === "spanish" ? "Estado actualizado" : "Status updated"); fetchProjects(); } }} className="flex h-10 w-[200px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 bg-background">
              <option value="draft">📝 {language === "spanish" ? "Borrador" : "Draft"}</option>
              <option value="pending_followup">⏳ {language === "spanish" ? "Pendiente" : "Pending Follow-up"}</option>
              <option value="approved">✅ {language === "spanish" ? "Aprobado" : "Approved"}</option>
              <option value="rejected">❌ {language === "spanish" ? "Rechazado" : "Rejected"}</option>
            </select>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          <Button onClick={calculateEstimate} className="h-12 text-sm font-bold shadow-md col-span-3 sm:col-span-1 rounded-xl">{t('calculate')}</Button>
          <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
            <DialogTrigger asChild><Button className="h-12 text-sm font-bold shadow-md bg-secondary hover:bg-secondary/90 text-secondary-foreground rounded-xl">{t('save')}</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{t('saveProject')}</DialogTitle><DialogDescription>{t('enterProjectName')}</DialogDescription></DialogHeader>
              <div className="space-y-4">
                <Input placeholder={t('projectName')} value={projectName} onChange={(e) => setProjectName(e.target.value)} />
                <Button onClick={saveProject} className="w-full">{t('saveProject')}</Button>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={showLoadDialog} onOpenChange={setShowLoadDialog}>
            <DialogTrigger asChild><Button variant="outline" className="h-12 text-sm font-bold shadow-md border-2 border-primary text-primary rounded-xl">{t('load')}</Button></DialogTrigger>
            <DialogContent className="max-h-[80vh] overflow-y-auto">
              <DialogHeader><DialogTitle>{t('loadProject')}</DialogTitle><DialogDescription>{t('selectSavedProject')}</DialogDescription></DialogHeader>
              <div className="space-y-2">
                {savedProjects.length === 0 ? <p className="text-muted-foreground text-center py-8">{t('noSavedProjects')}</p> : savedProjects.map((project) => (
                  <div key={project.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50">
                    <div className="flex-1">
                      <p className="font-semibold">{project.name}</p>
                      <p className="text-sm text-muted-foreground">{new Date(project.created_at).toLocaleDateString()}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={() => loadProject(project)} size="sm" variant="default">{t('load')}</Button>
                      <Button onClick={() => { loadProject(project); setCurrentProjectId(null); setProjectName(project.name + " (Copy)"); setProjectStatus("draft"); setShowSaveDialog(true); }} size="sm" variant="outline" className="text-blue-600 border-blue-600 hover:bg-blue-50">{language === "spanish" ? "Duplicar" : "Duplicate"}</Button>
                      <Button onClick={() => deleteProject(project.id)} size="sm" variant="destructive">{t('delete')}</Button>
                    </div>
                  </div>
                ))}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {results && (
        <div className="rounded-2xl border border-border/50 bg-card p-4 sm:p-6 shadow-[var(--shadow-elevated)]">
          <h3 className="text-xl font-bold tracking-tight text-foreground mb-6 flex items-center gap-2"><span className="w-1 h-5 bg-primary rounded-full" />{language === "spanish" ? "Resumen del Estimado" : "Estimate Summary"}</h3>
          <div className="space-y-6">
            {projectType === "roofWaterproofing" ? (
              <>
                <div>
                  <h4 className="text-lg font-semibold mb-3">{language === "spanish" ? "Desglose de Materiales" : "Materials Breakdown"}</h4>
                  <div className="space-y-2">
                    {roofProject.pailLines.map((line, index) => <div key={index} className="flex justify-between items-center p-3 bg-card rounded-lg"><div><span className="font-semibold">{line.productName || (language === "spanish" ? "Sellador de Techo" : "Roof Sealer")}</span><span className="text-sm text-muted-foreground ml-3">{line.quantity} {language === "spanish" ? "pailas" : "pails"} × {line.coveragePerPail} {language === "spanish" ? "pies²/paila" : "sq ft/pail"}</span></div></div>)}
                  </div>
                </div>
                {roofProject.productLines.filter((p) => p.productName && (p.quantity > 0 || p.price > 0)).length > 0 && (
                  <><Separator /><div><h4 className="text-lg font-semibold mb-3">{language === "spanish" ? "Productos Adicionales" : "Additional Products"}</h4><div className="space-y-2">{roofProject.productLines.filter((p) => p.productName && (p.quantity > 0 || p.price > 0)).map((product, index) => <div key={index} className="flex justify-between items-center p-3 bg-card rounded-lg"><div><span className="font-semibold">{product.productName}</span><span className="text-sm text-muted-foreground ml-3">{language === "spanish" ? "Cant:" : "Qty:"} {product.quantity}</span></div><span className="font-semibold">${fmt(product.price)}</span></div>)}</div></div></>
                )}
                <Separator />
                <div className="space-y-3">
                  <div className="flex justify-between text-base"><span className="text-muted-foreground">{language === "spanish" ? "Pies Cuadrados Totales:" : "Total Square Feet:"}</span><span className="font-semibold">{roofProject.squareFeet.toFixed(0)} {language === "spanish" ? "pies²" : "sq ft"}</span></div>
                  <div className="flex justify-between text-base"><span className="text-muted-foreground">{language === "spanish" ? "Pailas de 5 Galones:" : "5 Gallon Pails:"}</span><span className="font-semibold">{roofProject.pailLines.reduce((sum, line) => sum + line.quantity, 0)} {language === "spanish" ? "pailas" : "pails"}</span></div>
                  {results.pailsCost !== undefined && results.pailsCost > 0 && <div className="flex justify-between text-base"><span className="text-muted-foreground flex items-center gap-2"><PdfToggle itemKey="pailsCost" />{t('totalPailsCost')}</span><span className={`font-semibold ${isIncluded("pailsCost") ? "" : "line-through opacity-50"}`}>${fmt(results.pailsCost)}</span></div>}
                  {results.paintCost > 0 && <div className="flex justify-between text-base"><span className="text-muted-foreground flex items-center gap-2"><PdfToggle itemKey="productsCost" />{t('totalProductsCost')}</span><span className={`font-semibold ${isIncluded("productsCost") ? "" : "line-through opacity-50"}`}>${fmt(results.paintCost)}</span></div>}
                  {(results.tax > 0 || parseFloat(taxRate) > 0) && <div className="flex justify-between text-base"><span className="text-muted-foreground flex items-center gap-2"><PdfToggle itemKey="tax" />{language === "spanish" ? `Impuesto (${taxRate}%):` : `Tax (${taxRate}%):`}</span><span className={`font-semibold ${isIncluded("tax") ? "" : "line-through opacity-50"}`}>${fmt(results.tax)}</span></div>}
                  <div className="flex justify-between text-base"><span className="text-muted-foreground flex items-center gap-2"><PdfToggle itemKey="labor" />{language === "spanish" ? `Mano de Obra: ($${roofProject.laborPricePerSqFt}/pie²)` : `Labor: ($${roofProject.laborPricePerSqFt}/sq ft)`}</span><span className={`font-semibold ${isIncluded("labor") ? "" : "line-through opacity-50"}`}>${fmt(results.laborCost)}</span></div>
                  {(parseFloat(quoteCredit) || 0) !== 0 && <div className="flex justify-between text-base"><span className="text-muted-foreground flex items-center gap-2"><PdfToggle itemKey="credit" />{language === "spanish" ? "Crédito de Cotización:" : "Quote Credit:"}</span><span className={`font-semibold ${(parseFloat(quoteCredit) || 0) > 0 ? 'text-green-600' : 'text-red-600'} ${isIncluded("credit") ? "" : "line-through opacity-50"}`}>{(parseFloat(quoteCredit) || 0) > 0 ? `-$${fmt(parseFloat(quoteCredit))}` : `+$${fmt(Math.abs(parseFloat(quoteCredit)))}`}</span></div>}
                  <Separator className="my-4" />
                  <div className="flex justify-between items-center text-xl pt-2"><span className="font-bold text-primary">{language === "spanish" ? "Total del Estimado:" : "Total Estimate:"}</span><span className="font-bold text-primary text-3xl">${fmt((isIncluded("pailsCost") ? (results.pailsCost || 0) : 0) + (isIncluded("productsCost") ? results.paintCost : 0) + (isIncluded("tax") ? results.tax : 0) + (isIncluded("labor") ? results.laborCost : 0) - (isIncluded("credit") ? (parseFloat(quoteCredit) || 0) : 0))}</span></div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <h4 className="text-lg font-semibold mb-3">{language === "spanish" ? "Desglose por Habitación" : "Room Breakdown"}</h4>
                  <div className="space-y-2">
                    {results.breakdown.map((room, index) => <div key={index} className="flex justify-between items-center p-3 bg-card rounded-lg"><div><span className="font-semibold">{room.roomName}</span><span className="text-sm text-muted-foreground ml-3">{room.paintGallons}{language === "spanish" ? "gal pintura" : "gal paint"}, {room.primerGallons}gal primer, {room.laborHours}{language === "spanish" ? "hrs mano de obra" : "hrs labor"}</span></div><span className="font-semibold">${fmt(room.roomCost)}</span></div>)}
                  </div>
                </div>
                {paintProductLines.filter((p) => p.productName).length > 0 && (
                  <><Separator /><div><h4 className="text-lg font-semibold mb-3">{language === "spanish" ? "Productos de Pintura y Primer" : "Paint & Primer Products"}</h4><div className="space-y-2">{paintProductLines.filter((p) => p.productName).map((product, index) => <div key={index} className="flex justify-between items-center p-3 bg-card rounded-lg"><div><span className="font-semibold">{product.productName}</span><span className="text-sm text-muted-foreground ml-3">{product.type === "paint" ? language === "spanish" ? "Pintura" : "Paint" : "Primer"} — {language === "spanish" ? "Cant:" : "Qty:"} {product.quantity}</span></div><span className="font-semibold">${fmt(product.quantity * product.pricePerUnit)}</span></div>)}</div></div></>
                )}
                <Separator />
                <div className="space-y-3">
                  <div className="flex justify-between text-base"><span className="text-muted-foreground flex items-center gap-2"><PdfToggle itemKey="paintCost" />{language === "spanish" ? "Productos de Pintura:" : "Paint Materials:"}</span><span className={`font-semibold ${isIncluded("paintCost") ? "" : "line-through opacity-50"}`}>${fmt(results.paintCost)}</span></div>
                  {results.primerCost > 0 && <div className="flex justify-between text-base"><span className="text-muted-foreground flex items-center gap-2"><PdfToggle itemKey="primerCost" />Primer:</span><span className={`font-semibold ${isIncluded("primerCost") ? "" : "line-through opacity-50"}`}>${fmt(results.primerCost)}</span></div>}
                  {results.prepCost > 0 && <div className="flex justify-between text-base"><span className="text-muted-foreground flex items-center gap-2"><PdfToggle itemKey="prepCost" />{language === "spanish" ? "Prep. y Materiales:" : "Prep & Materials:"}</span><span className={`font-semibold ${isIncluded("prepCost") ? "" : "line-through opacity-50"}`}>${fmt(results.prepCost)}</span></div>}
                  {results.pailsCost != null && results.pailsCost > 0 && <div className="flex justify-between text-base"><span className="text-muted-foreground flex items-center gap-2"><PdfToggle itemKey="pailsCost" />{language === "spanish" ? "Pailas/Selladores:" : "Pails/Sealers:"}</span><span className={`font-semibold ${isIncluded("pailsCost") ? "" : "line-through opacity-50"}`}>${fmt(results.pailsCost)}</span></div>}
                  {results.tax > 0 && <div className="flex justify-between text-base"><span className="text-muted-foreground flex items-center gap-2"><PdfToggle itemKey="tax" />IVU ({taxRate}%):</span><span className={`font-semibold ${isIncluded("tax") ? "" : "line-through opacity-50"}`}>${fmt(results.tax)}</span></div>}
                  {(parseFloat(quoteCredit) || 0) !== 0 && <div className="flex justify-between text-base"><span className="text-muted-foreground flex items-center gap-2"><PdfToggle itemKey="credit" />{language === "spanish" ? "Crédito de Cotización:" : "Quote Credit:"}</span><span className={`font-semibold ${(parseFloat(quoteCredit) || 0) > 0 ? 'text-green-600' : 'text-red-600'} ${isIncluded("credit") ? "" : "line-through opacity-50"}`}>{(parseFloat(quoteCredit) || 0) > 0 ? `-$${fmt(parseFloat(quoteCredit))}` : `+$${fmt(Math.abs(parseFloat(quoteCredit)))}`}</span></div>}
                  <div className="flex justify-between text-base"><span className="text-muted-foreground flex items-center gap-2"><PdfToggle itemKey="labor" />{language === "spanish" ? "Mano de Obra:" : "Labor:"}</span><span className={`font-semibold ${isIncluded("labor") ? "" : "line-through opacity-50"}`}>${fmt(results.laborCost)}</span></div>
                  <Separator className="my-4" />
                  <div className="flex justify-between items-center text-xl pt-2"><span className="font-bold text-primary">{language === "spanish" ? "Total del Estimado:" : "Total Estimate:"}</span><span className="font-bold text-primary text-3xl">${fmt((isIncluded("paintCost") ? results.paintCost : 0) + (isIncluded("primerCost") ? results.primerCost : 0) + (isIncluded("prepCost") ? results.prepCost : 0) + (isIncluded("pailsCost") ? (results.pailsCost || 0) : 0) + (isIncluded("tax") ? results.tax : 0) + (isIncluded("labor") ? results.laborCost : 0) - (isIncluded("credit") ? (parseFloat(quoteCredit) || 0) : 0))}</span></div>
                </div>
              </>
            )}

            <div className="flex gap-3 mt-4">
              {preparedShareFile ? (
                <Button onClick={async () => {
                  const shareData = { files: [preparedShareFile], title: "Estimate", text: "Here is your estimate." };
                  if (navigator.canShare && navigator.canShare(shareData)) {
                    try { await navigator.share(shareData); } catch (e) {}
                  } else {
                    const url = URL.createObjectURL(preparedShareFile);
                    const a = document.createElement('a'); a.href = url; a.download = preparedShareFile.name; a.click();
                  }
                  setPreparedShareFile(null);
                }} className="flex-1 h-12 text-base font-bold rounded-xl shadow-md bg-green-600 hover:bg-green-700 text-white">
                  {language === "spanish" ? "Compartir PDF" : "Tap to Share PDF"}
                </Button>
              ) : (
                <Button onClick={async () => {
                  if (!results) return toast.error("Calculate an estimate first.");
                  setIsPreparingShare(true);
                  const pdfBlob = await generatePDFBlob();
                  if (pdfBlob) setPreparedShareFile(new File([pdfBlob], `Quote_${clientInfo.name}.pdf`, { type: 'application/pdf' }));
                  setIsPreparingShare(false);
                }} disabled={isPreparingShare} className="flex-1 h-12 text-base font-bold rounded-xl shadow-md">
                  {isPreparingShare ? "Preparing..." : (language === "spanish" ? "Preparar PDF" : "Prepare PDF")}
                </Button>
              )}
              <Button onClick={generatePDF} variant="outline" className="flex-1 h-12 text-base font-bold border-2 border-primary text-primary rounded-xl">
                {language === "spanish" ? "Descargar" : "Download"}
              </Button>
            </div>

            <Button
              onClick={openContractReview}
              variant="outline"
              className="mt-3 h-12 w-full border-2 border-secondary text-base font-bold text-secondary rounded-xl"
            >
              {language === "spanish" ? "Revisar y generar contrato" : "Review and generate contract"}
            </Button>

            <div className="mt-4 p-4 border border-border/50 rounded-xl bg-muted/20">
              <h4 className="text-sm font-bold mb-3">☁️ Cloud Upload (MEGA)</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Button variant="outline" className="relative overflow-hidden" asChild>
                  <label className="cursor-pointer">📷 Upload Photo<input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={async (e) => {
                    const file = e.target.files?.[0]; if (!file || !clientInfo.name) return toast.error("Enter client name first");
                    const reader = new FileReader(); reader.onload = async () => {
                      const base64 = (reader.result as string).split(',')[1];
                      await supabase.functions.invoke("upload-to-mega", { body: { fileData: base64, fileName: file.name, clientName: clientInfo.name, fileType: 'photo' } });
                      toast.success("Photo uploaded to MEGA!");
                    }; reader.readAsDataURL(file);
                  }} /></label>
                </Button>
                <Button variant="outline" className="relative overflow-hidden" asChild>
                  <label className="cursor-pointer">🎥 Upload Video<input type="file" accept="video/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={async (e) => {
                    const file = e.target.files?.[0]; if (!file || !clientInfo.name) return toast.error("Enter client name first");
                    const reader = new FileReader(); reader.onload = async () => {
                      const base64 = (reader.result as string).split(',')[1];
                      await supabase.functions.invoke("upload-to-mega", { body: { fileData: base64, fileName: file.name, clientName: clientInfo.name, fileType: 'video' } });
                      toast.success("Video uploaded to MEGA!");
                    }; reader.readAsDataURL(file);
                  }} /></label>
                </Button>
                <Button variant="outline" onClick={async () => {
                  if (!results || !clientInfo.name) return toast.error("Calculate and enter client name first");
                  const blob = await generatePDFBlob(); if (!blob) return;
                  const reader = new FileReader(); reader.onload = async () => {
                    const base64 = (reader.result as string).split(',')[1];
                    await supabase.functions.invoke("upload-to-mega", { body: { fileData: base64, fileName: `Quote_${clientInfo.name}.pdf`, clientName: clientInfo.name, fileType: 'quote' } });
                    toast.success("Quote uploaded to MEGA!");
                  }; reader.readAsDataURL(blob);
                }}>📄 Save Quote</Button>
              </div>
            </div>

            <Button onClick={generateReceipt} variant="outline" className="w-full h-12 mt-3 text-base font-bold border-2 border-foreground/20 text-foreground hover:bg-accent rounded-xl">
              {language === "spanish" ? "Recibo de Depósito $500" : "Deposit Receipt $500"}
            </Button>
          </div>
        </div>
      )}

      {contractDraft && (
        <ContractReviewDialog
          key={contractDraft.contractNumber}
          open={showContractDialog}
          onOpenChange={setShowContractDialog}
          initialData={contractDraft}
        />
      )}
    </div>
  );
};

export default AdvancedPaintCalculator;
