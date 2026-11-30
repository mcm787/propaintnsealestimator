import { createContext, useContext, useState, ReactNode } from 'react';

type Language = 'english' | 'spanish';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations = {
  english: {
    // Header
    appTitle: "Borinquen Painting Pro Estimator",
    appSubtitle: "Professional painting estimates in seconds",
    
    // Project Types
    interior: "Interior Painting",
    exterior: "Exterior Painting",
    roofWaterproofing: "Roof Waterproofing",
    
    // Common
    calculate: "Calculate Complete Estimate",
    save: "Save",
    load: "Load",
    addRoom: "Add Room",
    manualNotes: "Manual Notes",
    manualNotesPlaceholder: "Add any additional notes or special requirements here...",
    delete: "Delete",
    
    // Client Info Form Labels
    clientInformation: "Client Information",
    clientNameLabel: "Client Name",
    clientNamePlaceholder: "John Doe",
    phoneNumber: "Phone Number",
    phoneNumberPlaceholder: "(555) 123-4567",
    emailAddress: "Email Address",
    emailPlaceholder: "john@example.com",
    propertyAddress: "Property Address",
    addressPlaceholder: "123 Main St, City, State",
    projectDescriptionPlaceholder: "Describe the painting project details...",
    
    // Room Calculator Labels
    roomType: "Room Type",
    roomName: "Room Name",
    roomNamePlaceholder: "Room Name (e.g., Master Bedroom)",
    wallArea: "Wall Area (sq ft)",
    ceilingArea: "Ceiling Area (sq ft)",
    trimBaseboards: "Trim/Baseboards (linear ft)",
    doorsWindows: "Doors & Windows (count)",
    wallPaintFinish: "Wall Paint Finish",
    ceilingFinish: "Ceiling Finish",
    numberOfCoats: "Number of Coats",
    surfaceCondition: "Surface Condition",
    includePrimer: "Include Primer",
    
    // Room Types
    kitchen: "Kitchen",
    bathroom: "Bathroom",
    bedroom: "Bedroom",
    laundryRoom: "Laundry Room",
    other: "Other",
    
    // Paint Finishes
    flatMatte: "Flat/Matte",
    eggshell: "Eggshell",
    satin: "Satin",
    semiGloss: "Semi-Gloss",
    highGloss: "High Gloss",
    professional: "Professional",
    
    // Surface Conditions
    goodCondition: "Good Condition",
    fairCondition: "Fair (Minor Repairs)",
    poorCondition: "Poor (Major Prep)",
    
    // Coats
    oneCoat: "1 Coat",
    twoCoats: "2 Coats",
    threeCoats: "3 Coats",
    
    // Save/Load Dialog
    roomsAndAreas: "Rooms & Areas",
    saveProject: "Save Project",
    loadProject: "Load Project",
    projectName: "Project name",
    enterProjectName: "Enter a name for this project to save it locally",
    selectSavedProject: "Select a saved project to load",
    noSavedProjects: "No saved projects",
    savedAt: "Saved at",
    
    // Client Info
    clientName: "Client Name",
    clientAddress: "Address",
    clientPhone: "Phone",
    clientEmail: "Email",
    projectDescription: "Project Description",
    
    // Pricing
    pricingConfiguration: "Pricing Configuration",
    paintCostPerGallon: "Paint Cost per Gallon ($)",
    primerCostPerGallon: "Primer Cost per Gallon ($)",
    laborType: "Labor Type",
    laborRate: "Labor Rate per Hour ($)",
    trimCost: "Trim Cost per Linear Ft ($)",
    doorWindowCost: "Door/Window Cost ($)",
    coveragePerGallon: "Coverage per Gallon (sq ft)",
    taxRate: "Tax Rate (%)",
    
    // Results
    resultsTitle: "Estimate Results",
    totalSquareFeetResults: "Total Square Feet",
    paintNeeded: "Paint Needed",
    primerNeeded: "Primer Needed",
    estimatedLaborHours: "Estimated Labor Hours",
    paintCost: "Paint Cost",
    primerCost: "Primer Cost",
    laborCost: "Labor Cost",
    prepMaterials: "Prep & Materials",
    taxIncluded: "Tax (included in materials)",
    totalEstimate: "Total Estimate",
    generatePDF: "Generate Quote PDF",
    
    // Roof Waterproofing
    roofDimensions: "Roof Dimensions",
    length: "Length (feet)",
    width: "Width (feet)",
    totalSquareFeet: "Total Square Feet",
    roofSealerPails: "Roof Sealer Pails (5 Gallon)",
    addPailLine: "Add Pail Line",
    productName: "Product Name",
    coveragePerPail: "Coverage per Pail (sq ft)",
    pailsNeeded: "Pails Needed",
    pricePerPail: "Price per Pail ($)",
    additionalProducts: "Additional Products",
    addProductLine: "Add Product Line",
    selectProduct: "Select a product",
    otherManual: "Other (Manual Entry)",
    totalPailsCost: "Total Pails Cost",
    totalProductsCost: "Total Products Cost",
    quantity: "Quantity",
    price: "Price ($)",
    laborPricing: "Labor Pricing",
    pricePerSquareFoot: "Price per Square Foot ($)",
    totalLaborCost: "Total Labor Cost",
    pail: "pail",
    pails: "pails",
    squareFeet: "sq ft",
    
    // Labor Types
    laborInteriorResidential: "Interior Residential Painting Labor",
    laborInteriorCommercial: "Interior Commercial Painting Labor",
    laborExteriorResidential: "Exterior Residential Painting Labor",
    laborExteriorCommercial: "Exterior Commercial Painting Labor",
    
    // Footer
    footerText: "© 2024 Pro Estimator. Professional estimates for your painting projects.",
  },
  spanish: {
    // Header
    appTitle: "Borinquen Painting Pro Estimador",
    appSubtitle: "Estimados profesionales de pintura en segundos",
    
    // Project Types
    interior: "Pintura Interior",
    exterior: "Pintura Exterior",
    roofWaterproofing: "Sellado de Techo",
    
    // Common
    calculate: "Calcular Estimado Completo",
    save: "Guardar",
    load: "Cargar",
    addRoom: "Agregar Habitación",
    manualNotes: "Notas Manuales",
    manualNotesPlaceholder: "Agregue notas adicionales o requisitos especiales aquí...",
    delete: "Eliminar",
    
    // Client Info Form Labels
    clientInformation: "Información del Cliente",
    clientNameLabel: "Nombre del Cliente",
    clientNamePlaceholder: "Juan Pérez",
    phoneNumber: "Número de Teléfono",
    phoneNumberPlaceholder: "(555) 123-4567",
    emailAddress: "Correo Electrónico",
    emailPlaceholder: "juan@ejemplo.com",
    propertyAddress: "Dirección de la Propiedad",
    addressPlaceholder: "123 Calle Principal, Ciudad, Estado",
    projectDescriptionPlaceholder: "Describa los detalles del proyecto de pintura...",
    
    // Room Calculator Labels
    roomType: "Tipo de Habitación",
    roomName: "Nombre de la Habitación",
    roomNamePlaceholder: "Nombre de la Habitación (ej., Dormitorio Principal)",
    wallArea: "Área de Pared (pies cuadrados)",
    ceilingArea: "Área del Techo (pies cuadrados)",
    trimBaseboards: "Molduras/Zócalos (pies lineales)",
    doorsWindows: "Puertas y Ventanas (cantidad)",
    wallPaintFinish: "Acabado de Pintura de Pared",
    ceilingFinish: "Acabado del Techo",
    numberOfCoats: "Número de Capas",
    surfaceCondition: "Condición de la Superficie",
    includePrimer: "Incluir Primer",
    
    // Room Types
    kitchen: "Cocina",
    bathroom: "Baño",
    bedroom: "Dormitorio",
    laundryRoom: "Cuarto de Lavado",
    other: "Otro",
    
    // Paint Finishes
    flatMatte: "Plano/Mate",
    eggshell: "Cáscara de Huevo",
    satin: "Satinado",
    semiGloss: "Semi-Brillante",
    highGloss: "Brillo Alto",
    professional: "Profesional",
    
    // Surface Conditions
    goodCondition: "Buena Condición",
    fairCondition: "Regular (Reparaciones Menores)",
    poorCondition: "Mala (Preparación Mayor)",
    
    // Coats
    oneCoat: "1 Capa",
    twoCoats: "2 Capas",
    threeCoats: "3 Capas",
    
    // Save/Load Dialog
    roomsAndAreas: "Habitaciones y Áreas",
    saveProject: "Guardar Proyecto",
    loadProject: "Cargar Proyecto",
    projectName: "Nombre del proyecto",
    enterProjectName: "Ingrese un nombre para guardar este proyecto localmente",
    selectSavedProject: "Seleccione un proyecto guardado para cargar",
    noSavedProjects: "No hay proyectos guardados",
    savedAt: "Guardado en",
    
    // Client Info
    clientName: "Nombre del Cliente",
    clientAddress: "Dirección",
    clientPhone: "Teléfono",
    clientEmail: "Correo Electrónico",
    projectDescription: "Descripción del Proyecto",
    
    // Pricing
    pricingConfiguration: "Configuración de Precios",
    paintCostPerGallon: "Costo de Pintura por Galón ($)",
    primerCostPerGallon: "Costo de Primer por Galón ($)",
    laborType: "Tipo de Mano de Obra",
    laborRate: "Mano de Obra por Hora ($)",
    trimCost: "Costo de Moldura por Pie Lineal ($)",
    doorWindowCost: "Costo de Puerta/Ventana ($)",
    coveragePerGallon: "Cobertura por Galón (pies cuadrados)",
    taxRate: "Tasa de Impuesto (%)",
    
    // Results
    resultsTitle: "Resultados del Estimado",
    totalSquareFeetResults: "Total de Pies Cuadrados",
    paintNeeded: "Pintura Necesaria",
    primerNeeded: "Primer Necesario",
    estimatedLaborHours: "Horas de Mano de Obra Estimadas",
    paintCost: "Costo de Pintura",
    primerCost: "Costo de Primer",
    laborCost: "Costo de Mano de Obra",
    prepMaterials: "Preparación y Materiales",
    taxIncluded: "Impuesto (incluido en materiales)",
    totalEstimate: "Total del Estimado",
    generatePDF: "Generar Cotización PDF",
    
    // Roof Waterproofing
    roofDimensions: "Dimensiones del Techo",
    length: "Longitud (pies)",
    width: "Ancho (pies)",
    totalSquareFeet: "Total de Pies Cuadrados",
    roofSealerPails: "Pailas de Sellador de Techo (5 Galones)",
    addPailLine: "Agregar Línea de Paila",
    productName: "Nombre del Producto",
    coveragePerPail: "Cobertura por Paila (pies cuadrados)",
    pailsNeeded: "Pailas Necesarias",
    pricePerPail: "Precio por Paila ($)",
    additionalProducts: "Productos Adicionales",
    addProductLine: "Agregar Línea de Producto",
    selectProduct: "Seleccione un producto",
    otherManual: "Otro (Entrada Manual)",
    totalPailsCost: "Costo Total de Pailas",
    totalProductsCost: "Costo Total de Productos",
    quantity: "Cantidad",
    price: "Precio ($)",
    laborPricing: "Precio de Mano de Obra",
    pricePerSquareFoot: "Precio por Pie Cuadrado ($)",
    totalLaborCost: "Costo Total de Mano de Obra",
    pail: "paila",
    pails: "pailas",
    squareFeet: "pies cuadrados",
    
    // Labor Types
    laborInteriorResidential: "Mano de Obra Pintura Interior Residencial",
    laborInteriorCommercial: "Mano de Obra Pintura Interior Comercial",
    laborExteriorResidential: "Mano de Obra Pintura Exterior Residencial",
    laborExteriorCommercial: "Mano de Obra Pintura Exterior Comercial",
    
    // Footer
    footerText: "© 2024 Pro Estimador. Estimados profesionales para sus proyectos de pintura.",
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguage] = useState<Language>('english');

  const t = (key: string): string => {
    return translations[language][key as keyof typeof translations.english] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
