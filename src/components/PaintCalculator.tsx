import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import jsPDF from "jspdf";

interface CalculationResults {
  squareFeet: number;
  paintGallons: number;
  paintCost: number;
  laborHours: number;
  laborCost: number;
  prepMaterialsCost: number;
  totalCost: number;
}

const PaintCalculator = () => {
  const [squareFeet, setSquareFeet] = useState<string>("");
  const [projectType, setProjectType] = useState<"interior" | "exterior">("interior");
  const [results, setResults] = useState<CalculationResults | null>(null);

  // Constants for calculations - adjusted based on project type
  const COVERAGE_PER_GALLON = projectType === "exterior" ? 300 : 350; // sq ft per gallon
  const PAINT_COST_PER_GALLON = projectType === "exterior" ? 55 : 45; // dollars (exterior more expensive)
  const LABOR_RATE_PER_HOUR = 50; // dollars
  const HOURS_PER_100_SQFT = projectType === "exterior" ? 2.0 : 1.5; // hours (exterior takes longer)
  const PREP_MATERIALS_PERCENTAGE = projectType === "exterior" ? 0.20 : 0.15; // exterior needs more prep

  const calculateEstimate = () => {
    const sqFt = parseFloat(squareFeet);

    if (isNaN(sqFt) || sqFt <= 0) {
      toast.error("Please enter a valid square footage");
      return;
    }

    // Calculate paint needed (2 coats)
    const gallonsNeeded = Math.ceil((sqFt * 2) / COVERAGE_PER_GALLON);
    const paintCost = gallonsNeeded * PAINT_COST_PER_GALLON;

    // Calculate labor
    const laborHours = Math.ceil((sqFt / 100) * HOURS_PER_100_SQFT);
    const laborCost = laborHours * LABOR_RATE_PER_HOUR;

    // Calculate prep materials
    const prepMaterialsCost = paintCost * PREP_MATERIALS_PERCENTAGE;

    // Total
    const totalCost = paintCost + laborCost + prepMaterialsCost;

    const calculationResults: CalculationResults = {
      squareFeet: sqFt,
      paintGallons: gallonsNeeded,
      paintCost,
      laborHours,
      laborCost,
      prepMaterialsCost,
      totalCost,
    };

    setResults(calculationResults);
    toast.success("Estimate calculated successfully!");
  };

  const generatePDF = () => {
    if (!results) {
      toast.error("Please calculate an estimate first");
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header
    doc.setFillColor(226, 80, 96);
    doc.rect(0, 0, pageWidth, 40, "F");
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.text("Paint Job Estimate", pageWidth / 2, 25, { align: "center" });

    // Reset text color
    doc.setTextColor(0, 0, 0);

    // Date
    doc.setFontSize(10);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, 55);

    // Project Details
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Project Details", 20, 70);
    
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text(`Square Footage: ${results.squareFeet.toLocaleString()} sq ft`, 20, 80);

    // Cost Breakdown
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Cost Breakdown", 20, 100);

    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    let yPos = 110;

    doc.text(`Paint (${results.paintGallons} gallons @ $${PAINT_COST_PER_GALLON}/gal):`, 25, yPos);
    doc.text(`$${results.paintCost.toFixed(2)}`, pageWidth - 50, yPos);
    yPos += 10;

    doc.text(`Labor (${results.laborHours} hours @ $${LABOR_RATE_PER_HOUR}/hr):`, 25, yPos);
    doc.text(`$${results.laborCost.toFixed(2)}`, pageWidth - 50, yPos);
    yPos += 10;

    doc.text(`Prep Materials & Supplies:`, 25, yPos);
    doc.text(`$${results.prepMaterialsCost.toFixed(2)}`, pageWidth - 50, yPos);
    yPos += 15;

    // Total
    doc.setDrawColor(226, 80, 96);
    doc.setLineWidth(0.5);
    doc.line(20, yPos, pageWidth - 20, yPos);
    yPos += 10;

    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Total Estimate:", 25, yPos);
    doc.text(`$${results.totalCost.toFixed(2)}`, pageWidth - 50, yPos);

    // Footer
    doc.setFontSize(10);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(128, 128, 128);
    doc.text(
      "This estimate is valid for 30 days. Final costs may vary based on site conditions.",
      pageWidth / 2,
      280,
      { align: "center" }
    );

    // Save PDF
    doc.save(`paint-estimate-${Date.now()}.pdf`);
    toast.success("PDF generated successfully!");
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <Card className="p-8 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)] transition-shadow duration-300">
        <h2 className="text-3xl font-bold mb-6 bg-[var(--gradient-primary)] bg-clip-text text-transparent">
          Painting Estimate Calculator
        </h2>

        <div className="space-y-6">
          <div className="space-y-2">
            <Label className="text-base font-semibold">Project Type</Label>
            <div className="flex gap-3">
              <Button
                type="button"
                variant={projectType === "interior" ? "default" : "outline"}
                onClick={() => setProjectType("interior")}
                className="flex-1 h-12"
              >
                Interior Painting
              </Button>
              <Button
                type="button"
                variant={projectType === "exterior" ? "default" : "outline"}
                onClick={() => setProjectType("exterior")}
                className="flex-1 h-12"
              >
                Exterior Painting
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="squareFeet" className="text-base font-semibold">
              Square Footage to Paint
            </Label>
            <Input
              id="squareFeet"
              type="number"
              placeholder="Enter square feet"
              value={squareFeet}
              onChange={(e) => setSquareFeet(e.target.value)}
              className="text-lg"
              onKeyPress={(e) => e.key === "Enter" && calculateEstimate()}
            />
          </div>

          <Button
            onClick={calculateEstimate}
            className="w-full h-12 text-base font-semibold bg-[var(--gradient-primary)] hover:opacity-90 transition-opacity"
          >
            Calculate Estimate
          </Button>

          {results && (
            <div className="mt-8 space-y-4 p-6 bg-muted rounded-lg">
              <h3 className="text-xl font-bold text-primary">Estimate Breakdown</h3>

              <div className="space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-border">
                  <span className="text-muted-foreground">Paint Needed:</span>
                  <span className="font-semibold">{results.paintGallons} gallons</span>
                </div>

                <div className="flex justify-between items-center pb-2 border-b border-border">
                  <span className="text-muted-foreground">Paint Cost:</span>
                  <span className="font-semibold">${results.paintCost.toFixed(2)}</span>
                </div>

                <div className="flex justify-between items-center pb-2 border-b border-border">
                  <span className="text-muted-foreground">Labor ({results.laborHours} hours):</span>
                  <span className="font-semibold">${results.laborCost.toFixed(2)}</span>
                </div>

                <div className="flex justify-between items-center pb-2 border-b border-border">
                  <span className="text-muted-foreground">Prep Materials:</span>
                  <span className="font-semibold">${results.prepMaterialsCost.toFixed(2)}</span>
                </div>

                <div className="flex justify-between items-center pt-3 text-lg">
                  <span className="font-bold text-primary">Total Estimate:</span>
                  <span className="font-bold text-primary text-2xl">
                    ${results.totalCost.toFixed(2)}
                  </span>
                </div>
              </div>

              <Button
                onClick={generatePDF}
                variant="outline"
                className="w-full mt-4 h-11 font-semibold border-2 hover:bg-accent hover:text-accent-foreground transition-colors"
              >
                Generate PDF Estimate
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export default PaintCalculator;
