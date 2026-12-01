import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ContractDocumentData } from "@/lib/generateContractPdf";

interface ContractReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData: ContractDocumentData;
}

const ContractReviewDialog = ({ open, onOpenChange, initialData }: ContractReviewDialogProps) => {
  const [data, setData] = useState(initialData);
  const [isGenerating, setIsGenerating] = useState(false);
  const spanish = data.language === "spanish";

  const update = <K extends keyof ContractDocumentData>(field: K, value: ContractDocumentData[K]) =>
    setData((current) => ({ ...current, [field]: value }));

  const downloadContract = async () => {
    if (!data.clientName.trim()) {
      toast.error(spanish ? "Ingrese el nombre del cliente." : "Enter the client's name.");
      return;
    }
    if (!data.propertyAddress.trim()) {
      toast.error(spanish ? "Ingrese la dirección de la propiedad." : "Enter the property address.");
      return;
    }
    if (!data.contractNumber.trim() || !data.quoteReference.trim()) {
      toast.error(spanish ? "Complete los números del contrato y estimado." : "Enter the contract and quote numbers.");
      return;
    }
    if (!data.issueDate) {
      toast.error(spanish ? "Ingrese la fecha del contrato." : "Enter the contract date.");
      return;
    }

    setIsGenerating(true);
    try {
      const { generateContractPdf } = await import("@/lib/generateContractPdf");
      const pdfBytes = await generateContractPdf(data);
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const safeName = data.clientName
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "Client";
      link.href = url;
      link.download = `Contract_${safeName}_${data.contractNumber.replace(/[^a-zA-Z0-9-]/g, "")}.pdf`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      toast.success(spanish ? "Contrato generado y descargado." : "Contract generated and downloaded.");
      onOpenChange(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to generate the contract PDF.";
      toast.error(message);
      console.error("Contract PDF generation failed:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const currency = (amount: number) =>
    amount.toLocaleString("en-US", { style: "currency", currency: "USD" });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{spanish ? "Revisar contrato" : "Review contract"}</DialogTitle>
          <DialogDescription>
            {spanish
              ? "Revise los datos prellenados. Las firmas y fechas de firma permanecen en blanco."
              : "Review the prefilled details. Signature fields and signature dates remain blank."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="contractNumber">{spanish ? "Número de contrato" : "Contract number"}</Label>
            <Input id="contractNumber" value={data.contractNumber} onChange={(e) => update("contractNumber", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="quoteReference">{spanish ? "Referencia del estimado" : "Quote reference"}</Label>
            <Input id="quoteReference" value={data.quoteReference} onChange={(e) => update("quoteReference", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="issueDate">{spanish ? "Fecha del contrato" : "Contract date"}</Label>
            <Input id="issueDate" type="date" value={data.issueDate} onChange={(e) => update("issueDate", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="clientName">{spanish ? "Nombre del cliente" : "Client name"}</Label>
            <Input id="clientName" value={data.clientName} onChange={(e) => update("clientName", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="clientId">{spanish ? "Identificación / licencia" : "ID / license number"}</Label>
            <Input id="clientId" value={data.clientId} onChange={(e) => update("clientId", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="clientPhone">{spanish ? "Teléfono" : "Phone"}</Label>
            <Input id="clientPhone" type="tel" value={data.phone} onChange={(e) => update("phone", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="clientEmail">{spanish ? "Correo electrónico" : "Email"}</Label>
            <Input id="clientEmail" type="email" value={data.email} onChange={(e) => update("email", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="propertyAddress">{spanish ? "Dirección de la propiedad" : "Property address"}</Label>
            <Input id="propertyAddress" value={data.propertyAddress} onChange={(e) => update("propertyAddress", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="startDate">{spanish ? "Fecha estimada de inicio" : "Estimated start date"}</Label>
            <Input id="startDate" type="date" value={data.startDate} onChange={(e) => update("startDate", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="endDate">{spanish ? "Fecha estimada de culminación" : "Estimated completion date"}</Label>
            <Input id="endDate" type="date" value={data.endDate} onChange={(e) => update("endDate", e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="projectDescription">{spanish ? "Alcance del trabajo" : "Work description"}</Label>
            <Textarea
              id="projectDescription"
              rows={4}
              value={data.projectDescription}
              onChange={(e) => update("projectDescription", e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-lg border bg-muted/30 p-4 text-sm">
          <p className="font-semibold">{spanish ? "Resumen de pago" : "Payment summary"}</p>
          <div className="mt-2 grid grid-cols-2 gap-y-1">
            <span>{spanish ? "Precio acordado" : "Agreed price"}</span><span className="text-right font-medium">{currency(data.total)}</span>
            <span>{spanish ? "Depósito al firmar" : "Deposit at signing"}</span><span className="text-right">{currency(data.deposit)}</span>
            <span>{spanish ? "Pago adicional para completar 70% antes de comenzar" : "Additional amount to reach 70% before work"}</span><span className="text-right">{currency(data.commencementPayment)}</span>
            <span>{spanish ? "Balance final" : "Final balance"}</span><span className="text-right">{currency(data.finalBalance)}</span>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isGenerating}>
            {spanish ? "Cancelar" : "Cancel"}
          </Button>
          <Button type="button" onClick={downloadContract} disabled={isGenerating}>
            {isGenerating
              ? (spanish ? "Generando..." : "Generating...")
              : (spanish ? "Descargar contrato PDF" : "Download contract PDF")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ContractReviewDialog;
