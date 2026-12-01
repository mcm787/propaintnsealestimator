import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export type ContractLanguage = "english" | "spanish";
export type ContractService = "painting" | "roof";

export interface ContractMaterialLine {
  name: string;
  quantity: string;
  specification: string;
}

export interface ContractDocumentData {
  language: ContractLanguage;
  service: ContractService;
  contractNumber: string;
  quoteReference: string;
  issueDate: string;
  clientName: string;
  clientId: string;
  phone: string;
  email: string;
  propertyAddress: string;
  projectDescription: string;
  startDate: string;
  endDate: string;
  roofSquareFeet: number;
  materialLines: ContractMaterialLine[];
  paintMaterials: number;
  pails: number;
  additionalProducts: number;
  tax: number;
  labor: number;
  total: number;
  deposit: number;
  commencementPayment: number;
  finalBalance: number;
  quoteCredit: number;
}

const pageColor = rgb(0.08, 0.08, 0.08);

const normalizeText = (value: string) =>
  value
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/\s+/g, " ")
    .trim();

const money = (value: number) =>
  `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

function drawFittedText(
  page: ReturnType<PDFDocument["getPages"]>[number],
  font: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  value: string,
  box: { x: number; y: number; width: number; size?: number; right?: boolean },
) {
  const text = normalizeText(value);
  if (!text) return;

  let size = box.size ?? 8.5;
  while (size > 5.5 && font.widthOfTextAtSize(text, size) > box.width) {
    size -= 0.25;
  }
  if (font.widthOfTextAtSize(text, size) > box.width) {
    throw new Error(`The value "${text}" is too long to fit in the contract.`);
  }

  const width = font.widthOfTextAtSize(text, size);
  page.drawText(text, {
    x: box.right ? box.x + box.width - width : box.x,
    y: box.y,
    size,
    font,
    color: pageColor,
  });
}

function wrapText(
  value: string,
  font: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  size: number,
  maxWidth: number,
) {
  const words = normalizeText(value).split(" ").filter(Boolean);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawWrappedText(
  page: ReturnType<PDFDocument["getPages"]>[number],
  font: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  value: string,
  options: { x: number; y: number; width: number; size: number; lineHeight: number; maxLines: number },
) {
  const lines = wrapText(value, font, options.size, options.width);
  if (lines.length > options.maxLines) {
    throw new Error(
      "The project description is too long for the contract. Shorten it before generating the PDF.",
    );
  }
  lines.forEach((line, index) => {
    page.drawText(line, {
      x: options.x,
      y: options.y - index * options.lineHeight,
      size: options.size,
      font,
      color: pageColor,
    });
  });
}

function drawMaterialRows(
  page: ReturnType<PDFDocument["getPages"]>[number],
  font: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  rows: ContractMaterialLine[],
  options: { startY: number; maxRows: number; rowHeight: number },
) {
  if (rows.length > options.maxRows) {
    throw new Error(
      `The contract template supports up to ${options.maxRows} material lines. Combine similar products before generating it.`,
    );
  }

  rows.forEach((row, index) => {
    const y = options.startY - index * options.rowHeight;
    drawFittedText(page, font, row.name, { x: 61, y, width: 228, size: 7.5 });
    drawFittedText(page, font, row.quantity, { x: 296, y, width: 72, size: 7.5 });
    drawFittedText(page, font, row.specification, { x: 379, y, width: 160, size: 7.5 });
  });
}

const formatDate = (value: string, language: ContractLanguage) => {
  if (!value) return "";
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat(language === "spanish" ? "es-PR" : "en-US", {
    dateStyle: "medium",
  }).format(date);
};

const getDateParts = (value: string, language: ContractLanguage) => {
  const date = new Date(`${value}T12:00:00`);
  return {
    day: String(date.getDate()),
    month: new Intl.DateTimeFormat(language === "spanish" ? "es-PR" : "en-US", {
      month: "long",
    }).format(date),
    year: String(date.getFullYear()),
  };
};

const templatePath = (data: ContractDocumentData) =>
  `/contracts/${data.service === "roof" ? "roof-sealing" : "painting"}-${data.language === "spanish" ? "es" : "en"}.pdf`;

export async function generateContractPdf(data: ContractDocumentData): Promise<Uint8Array> {
  const response = await fetch(templatePath(data));
  if (!response.ok) {
    throw new Error(`Unable to load the contract template (${response.status}).`);
  }

  const pdf = await PDFDocument.load(await response.arrayBuffer());
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const [page1, page2, page3, page4] = pdf.getPages();
  const spanish = data.language === "spanish";
  const roof = data.service === "roof";
  const issueDate = formatDate(data.issueDate, data.language);
  const executionDate = getDateParts(data.issueDate, data.language);
  const startDate = formatDate(data.startDate, data.language);
  const endDate = formatDate(data.endDate, data.language);

  drawFittedText(page1, font, data.contractNumber, { x: spanish ? 124 : 115, y: 686.5, width: 62, size: 8 });
  drawFittedText(page1, font, issueDate, { x: spanish ? 223 : 208, y: 686.5, width: 105, size: 8 });
  drawFittedText(page1, font, data.quoteReference, {
    x: spanish ? 438 : 394,
    y: 686.5,
    width: spanish ? 106 : 150,
    size: 8,
  });
  drawFittedText(page1, font, executionDate.day, {
    x: spanish ? 406 : 444,
    y: 616,
    width: spanish ? 54 : 62,
    size: 8.5,
  });
  drawFittedText(page1, font, executionDate.month, {
    x: 51,
    y: 598.75,
    width: 94,
    size: 8.5,
  });
  drawFittedText(page1, font, executionDate.year, {
    x: spanish ? 190 : 160,
    y: 598.75,
    width: 42,
    size: 8.5,
  });

  if (spanish) {
    drawFittedText(page1, font, data.clientName, { x: 51, y: 452.5, width: 190, size: 8.5 });
    drawFittedText(page1, font, data.clientId, { x: 51, y: 435, width: 94, size: 8.5 });
    drawFittedText(page1, font, data.phone, { x: 237, y: 435, width: 172, size: 8.5 });
    drawFittedText(page1, font, data.email, { x: 51, y: 417.5, width: 190, size: 8.5 });
    drawFittedText(page1, font, data.propertyAddress, { x: 51, y: 400.5, width: 190, size: 8.5 });
  } else {
    drawFittedText(page1, font, data.clientName, { x: 346, y: 469, width: 193, size: 8.5 });
    drawFittedText(page1, font, data.clientId, { x: 237, y: 451.75, width: 105, size: 8.5 });
    drawFittedText(page1, font, data.phone, { x: 402, y: 451.75, width: 106, size: 8.5 });
    drawFittedText(page1, font, data.email, { x: 51, y: 434.5, width: 190, size: 8.5 });
    drawFittedText(page1, font, data.propertyAddress, { x: 51, y: 417.25, width: 190, size: 8.5 });
  }

  if (roof && spanish) {
    drawFittedText(page2, font, data.propertyAddress, { x: 51, y: 715.75, width: 198, size: 8.5 });
    drawFittedText(page2, font, data.roofSquareFeet.toLocaleString("en-US"), {
      x: 455,
      y: 715.75,
      width: 65,
      size: 8,
    });
  } else {
    drawFittedText(page2, font, data.propertyAddress, {
      x: roof ? 265 : spanish ? 262 : 220,
      y: 732.25,
      width: roof ? 197 : spanish ? 203 : 210,
      size: 8.5,
    });
    if (roof) {
      drawFittedText(page2, font, data.roofSquareFeet.toLocaleString("en-US"), {
        x: 116,
        y: 715,
        width: 49,
        size: 7,
      });
    }
  }

  const description = data.quoteCredit
    ? `${data.projectDescription} ${spanish ? `Crédito de cotización aplicado: ${money(data.quoteCredit)}.` : `Quote credit applied: ${money(data.quoteCredit)}.`}`
    : data.projectDescription;
  drawWrappedText(page2, font, description, {
    x: 62,
    y: roof ? (spanish ? 602 : 633) : (spanish ? 665 : 650),
    width: 470,
    size: 7.5,
    lineHeight: 12,
    maxLines: roof ? 4 : 5,
  });

  const materialRows = data.materialLines;
  drawMaterialRows(page2, font, materialRows, {
    startY: roof ? (spanish ? 389 : 426) : (spanish ? 465 : 457),
    maxRows: roof ? 10 : 9,
    rowHeight: 16,
  });

  if (roof) {
    drawFittedText(page2, font, money(data.pails), { x: 485, y: spanish ? 145 : 178, width: 54, size: 8.5, right: true });
    drawFittedText(page2, font, money(data.additionalProducts), { x: 485, y: spanish ? 116.5 : 149.5, width: 54, size: 8.5, right: true });
    drawFittedText(page2, font, money(data.tax), { x: 485, y: spanish ? 74 : 107, width: 54, size: 8.5, right: true });

    if (spanish) {
      drawFittedText(page3, font, money(data.labor), { x: 485, y: 743.75, width: 54, size: 8.5, right: true });
      drawFittedText(page3, font, money(data.total), { x: 485, y: 715.5, width: 54, size: 8.5, right: true });
      drawFittedText(page3, font, money(data.deposit), { x: 142, y: 659.5, width: 47, size: 8.5 });
      drawFittedText(page3, font, money(data.commencementPayment), { x: 51, y: 625.75, width: 45, size: 8.5 });
      drawFittedText(page3, font, money(data.finalBalance), { x: 120, y: 608.5, width: 46, size: 8.5 });
      drawFittedText(page3, font, startDate, { x: 430, y: 532, width: 110, size: 8 });
      drawFittedText(page3, font, endDate, { x: 220, y: 514.75, width: 94, size: 8 });
    } else {
      drawFittedText(page3, font, money(data.total), { x: 485, y: 743.75, width: 54, size: 8.5, right: true });
      drawFittedText(page3, font, money(data.deposit), { x: 51, y: 688, width: 52, size: 8.5 });
      drawFittedText(page3, font, money(data.commencementPayment), { x: 363, y: 670.75, width: 46, size: 8.5 });
      drawFittedText(page3, font, money(data.finalBalance), { x: 414, y: 653.5, width: 46, size: 8.5 });
      drawFittedText(page3, font, startDate, { x: 420, y: 577.5, width: 104, size: 8 });
      drawFittedText(page3, font, endDate, { x: 156, y: 560.25, width: 96, size: 8 });
    }
  } else {
    drawFittedText(page2, font, money(data.paintMaterials), { x: 485, y: spanish ? 238 : 237.5, width: 54, size: 8.5, right: true });
    drawFittedText(page2, font, money(data.labor), { x: 485, y: spanish ? 209.5 : 209, width: 54, size: 8.5, right: true });
    drawFittedText(page2, font, money(data.tax), { x: 485, y: spanish ? 181 : 180.5, width: 54, size: 8.5, right: true });
    drawFittedText(page2, font, money(data.total), { x: 485, y: spanish ? 152.5 : 152, width: 54, size: 8.5, right: true });

    if (spanish) {
      drawFittedText(page3, font, money(data.deposit), { x: 194, y: 760, width: 49, size: 8.5 });
      drawFittedText(page3, font, money(data.commencementPayment), { x: 112, y: 726.25, width: 44, size: 8.5 });
      drawFittedText(page3, font, money(data.finalBalance), { x: 427, y: 726.25, width: 52, size: 8.5 });
      drawFittedText(page3, font, startDate, { x: 419, y: 633.25, width: 120, size: 8 });
      drawFittedText(page3, font, endDate, { x: 268, y: 616, width: 108, size: 8 });
    } else {
      drawFittedText(page3, font, money(data.deposit), { x: 186, y: 760, width: 54, size: 8.5 });
      drawFittedText(page3, font, money(data.commencementPayment), { x: 51, y: 726.25, width: 46, size: 8.5 });
      drawFittedText(page3, font, money(data.finalBalance), { x: 340, y: 726.25, width: 49, size: 8.5 });
      drawFittedText(page3, font, startDate, { x: 419, y: 649.75, width: 120, size: 8 });
      drawFittedText(page3, font, endDate, { x: 168, y: 632.5, width: 112, size: 8 });
    }
  }

  const signatureName = spanish ? { x: 340, y: roof ? 218.75 : 311 } : { x: 330, y: roof ? 252.5 : 409.25 };
  const signatureId = spanish ? { x: 387, y: roof ? 188.75 : 281 } : { x: 378, y: roof ? 222.5 : 379.25 };
  drawFittedText(page4, font, data.clientName, { ...signatureName, width: 160, size: 8.5 });
  drawFittedText(page4, font, data.clientId, { ...signatureId, width: 150, size: 8.5 });

  return pdf.save();
}
