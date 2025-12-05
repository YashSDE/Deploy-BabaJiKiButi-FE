// src/utils/professionalInvoicePdf.js
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import QRCode from "qrcode";

/** Format INR currency */
const formatINR = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number(amount || 0));
};

/** Convert number to words (Indian numbering system) */
function numberToWordsIndian(num) {
  num = Math.round(Number(num || 0));
  if (num === 0) return "Zero Rupees Only";

  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", 
    "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  const twoDigits = (n) => {
    if (n < 20) return ones[n];
    return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
  };

  const threeDigits = (n) => {
    const h = Math.floor(n / 100);
    const rest = n % 100;
    let str = h ? ones[h] + " Hundred" : "";
    if (rest) str += (str ? " " : "") + twoDigits(rest);
    return str;
  };

  let result = "";
  const crore = Math.floor(num / 10000000);
  num %= 10000000;
  if (crore) result += threeDigits(crore) + " Crore";

  const lakh = Math.floor(num / 100000);
  num %= 100000;
  if (lakh) result += (result ? " " : "") + threeDigits(lakh) + " Lakh";

  const thousand = Math.floor(num / 1000);
  num %= 1000;
  if (thousand) result += (result ? " " : "") + threeDigits(thousand) + " Thousand";

  if (num) result += (result ? " " : "") + threeDigits(num);
  return result + " Rupees Only";
}

/** Determine GST type based on state codes */
function determineGSTType(sellerState, buyerState) {
  if (!sellerState || !buyerState) return "IGST";
  return sellerState.toUpperCase() === buyerState.toUpperCase() ? "CGST_SGST" : "IGST";
}

/**
 * Generate Professional Tax Invoice PDF
 * @param {Object} config - Invoice configuration
 */
export async function buildFlipkartInvoice({
  order,
  address,
  totals,
  seller = {
    name: "Tech-Connect Retail Private Limited",
    gstin: "06AAICA4872D1ZS",
    pan: "AAICA4872D",
    cin: "U52100HR2010PTC068415",
    stateCode: "HR",
    addressLines: [
      "Regd. Office: Rectangle No. 06, Rectangle No. 08 and Rectangle No. 13",
      "Village- Khaliqpur, Tehsil- Bahli, District- Jhajjar",
      "Faridnagar, Jhajjar, Haryana - 124103, IN-HR"
    ],
    fromAddressLines: [
      "Ship-from: Rectangle No. 08, District-Jhajjar",
      "Haryana - 124103, IN-HR"
    ],
    phone: "+91-XXXXXXXXXX",
    email: "support@techconnect.com"
  },
  options = {
    defaultGstRate: 18,
    showSignature: true,
    logoBase64: null,
    brandName: "Tech-Connect"
  }
}) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentWidth = pageWidth - (margin * 2);

  const ship = address || order?.shipping || {};
  const gstType = determineGSTType(seller.stateCode, ship?.state);
  const defaultGstRate = options.defaultGstRate || 18;

  // Generate QR Code
  let qrDataUrl = null;
  try {
    const qrPayload = `Invoice: ${order?.invoiceNo || order?.orderNumber}
Order: ${order?.orderNumber || order?.id}
Amount: ${formatINR(totals?.totalAmount)}
Date: ${order?.invoiceDate || new Date().toLocaleDateString('en-IN')}`;
    qrDataUrl = await QRCode.toDataURL(qrPayload, { margin: 1, width: 150 });
  } catch (error) {
    console.warn("QR generation failed:", error);
  }

  /* ==================== HEADER SECTION ==================== */
  let yPos = margin;

  // Company Logo/Name
  doc.setFillColor(41, 128, 185);
  doc.rect(margin, yPos, contentWidth, 60, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.text(seller.name.toUpperCase(), margin + 15, yPos + 35);
  
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Billing Made Easier", margin + 15, yPos + 50);

  yPos += 75;

  /* ==================== TAX INVOICE TITLE ==================== */
  doc.setFillColor(245, 245, 245);
  doc.rect(margin, yPos, contentWidth, 40, 'F');
  
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("TAX INVOICE", pageWidth / 2, yPos + 25, { align: "center" });
  
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text("Original for Recipient", pageWidth - margin - 5, yPos + 12, { align: "right" });
  
  const invoiceNumber = order?.invoiceNo || `INV-${String(order?.id || '').padStart(8, '0')}`;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(invoiceNumber, pageWidth - margin - 5, yPos + 32, { align: "right" });

  yPos += 55;

  /* ==================== SELLER & INVOICE DETAILS ==================== */
  autoTable(doc, {
    startY: yPos,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { 
      fontSize: 9, 
      cellPadding: 8,
      lineColor: [200, 200, 200],
      lineWidth: 0.5
    },
    headStyles: { 
      fillColor: [52, 73, 94],
      textColor: 255,
      fontStyle: 'bold',
      halign: 'left'
    },
    columnStyles: {
      0: { cellWidth: contentWidth * 0.48 },
      1: { cellWidth: contentWidth * 0.52 }
    },
    body: [
      [
        {
          content: `SOLD BY:\n${seller.name}\n${seller.addressLines.join('\n')}\n\nGSTIN: ${seller.gstin}\nPAN: ${seller.pan}\nCIN: ${seller.cin}`,
          styles: { fontStyle: 'bold', fontSize: 9 }
        },
        {
          content: `INVOICE DETAILS:\n\nInvoice Date: ${order?.invoiceDate ? new Date(order.invoiceDate).toLocaleDateString('en-IN') : new Date().toLocaleDateString('en-IN')}\n\nOrder ID: ${order?.orderNumber || order?.id}\n\nOrder Date: ${order?.placedAt ? new Date(order.placedAt).toLocaleDateString('en-IN') : '-'}\n\nPlace of Supply: ${ship?.state || '-'}`,
          styles: { fontSize: 9 }
        }
      ]
    ]
  });

  yPos = doc.lastAutoTable.finalY + 15;

  /* ==================== BILLING & SHIPPING ADDRESS ==================== */
  autoTable(doc, {
    startY: yPos,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { 
      fontSize: 9, 
      cellPadding: 8,
      lineColor: [200, 200, 200],
      lineWidth: 0.5
    },
    headStyles: { 
      fillColor: [52, 73, 94],
      textColor: 255,
      fontStyle: 'bold'
    },
    head: [['BILL TO', 'SHIP TO']],
    columnStyles: {
      0: { cellWidth: contentWidth * 0.5 },
      1: { cellWidth: contentWidth * 0.5 }
    },
    body: [
      [
        `${ship?.name || '-'}\n${ship?.address || ship?.line1 || ''} ${ship?.line2 || ''}\n${[ship?.locality, ship?.city, ship?.state, ship?.pincode || ship?.pinCode].filter(Boolean).join(', ')}\n\nPhone: ${ship?.phone || ship?.mobile || '-'}`,
        `${ship?.name || '-'}\n${ship?.address || ship?.line1 || ''} ${ship?.line2 || ''}\n${[ship?.locality, ship?.city, ship?.state, ship?.pincode || ship?.pinCode].filter(Boolean).join(', ')}\n\nPhone: ${ship?.phone || ship?.mobile || '-'}\n\n* Keep this invoice and manufacturer box for warranty`
      ]
    ]
  });

  yPos = doc.lastAutoTable.finalY + 20;

  /* ==================== ITEMS TABLE ==================== */
  const itemRows = [];
  let subtotalTaxable = 0;
  let subtotalTax = 0;
  let subtotalAmount = 0;

  (order?.items || []).forEach((item, index) => {
    const qty = Number(item.qty || item.quantity || 1);
    const price = Number(item.sellingPrice || item.price || 0);
    const mrp = Number(item.originalPrice || item.mrp || item.mrpPrice || price);
    const gstRate = Number(item.gstRate || defaultGstRate);
    
    const grossAmount = price * qty;
    const discount = Math.max(0, (mrp - price) * qty);
    const taxableValue = Number((grossAmount / (1 + gstRate / 100)).toFixed(2));
    const taxAmount = Number((grossAmount - taxableValue).toFixed(2));
    
    subtotalTaxable += taxableValue;
    subtotalTax += taxAmount;
    subtotalAmount += grossAmount;

    const itemDescription = [
      item.name || 'Product',
      item.fsn ? `FSN: ${item.fsn}` : '',
      item.hsn || item.hsnCode ? `HSN/SAC: ${item.hsn || item.hsnCode}` : '',
      item.warranty ? `Warranty: ${item.warranty}` : '',
      `${gstType === 'IGST' ? 'IGST' : 'GST'} Rate: ${gstRate}%`
    ].filter(Boolean).join('\n');

    itemRows.push([
      { content: String(index + 1), styles: { halign: 'center' } },
      { content: itemDescription },
      { content: item.hsn || item.hsnCode || '-', styles: { halign: 'center' } },
      { content: String(qty), styles: { halign: 'center' } },
      { content: formatINR(price), styles: { halign: 'right' } },
      { content: formatINR(grossAmount), styles: { halign: 'right' } },
      { content: formatINR(discount), styles: { halign: 'right' } },
      { content: formatINR(taxableValue), styles: { halign: 'right' } },
      gstType === 'IGST'
        ? { content: formatINR(taxAmount), styles: { halign: 'right' } }
        : { content: `${formatINR(taxAmount / 2)}\n${formatINR(taxAmount / 2)}`, styles: { halign: 'right', fontSize: 8 } },
      { content: formatINR(grossAmount), styles: { halign: 'right', fontStyle: 'bold' } }
    ]);
  });

  // Add shipping if applicable
  const shippingCharge = Number(totals?.fees || 0);
  if (shippingCharge > 0) {
    itemRows.push([
      { content: String(itemRows.length + 1), styles: { halign: 'center' } },
      { content: 'Shipping and Handling Charges' },
      { content: '-', styles: { halign: 'center' } },
      { content: '1', styles: { halign: 'center' } },
      { content: formatINR(shippingCharge), styles: { halign: 'right' } },
      { content: formatINR(shippingCharge), styles: { halign: 'right' } },
      { content: formatINR(0), styles: { halign: 'right' } },
      { content: formatINR(shippingCharge), styles: { halign: 'right' } },
      { content: formatINR(0), styles: { halign: 'right' } },
      { content: formatINR(shippingCharge), styles: { halign: 'right', fontStyle: 'bold' } }
    ]);
    subtotalAmount += shippingCharge;
    subtotalTaxable += shippingCharge;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(`Total Items: ${order?.items?.length || 0}`, margin, yPos);
  yPos += 8;

  autoTable(doc, {
    startY: yPos,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { 
      fontSize: 8, 
      cellPadding: 5,
      lineColor: [200, 200, 200],
      lineWidth: 0.5
    },
    headStyles: { 
      fillColor: [52, 73, 94],
      textColor: 255,
      fontStyle: 'bold',
      halign: 'center',
      fontSize: 8
    },
    head: [[
      'S.No',
      'Item Description',
      'HSN/SAC',
      'Qty',
      'Unit Price',
      'Gross Amount',
      'Discount/Coupon',
      'Taxable Value',
      gstType === 'IGST' ? 'IGST' : 'CGST/SGST',
      'Total Amount'
    ]],
    body: itemRows,
    columnStyles: {
      0: { cellWidth: 30 },
      1: { cellWidth: 140 },
      2: { cellWidth: 50 },
      3: { cellWidth: 35 },
      4: { cellWidth: 60 },
      5: { cellWidth: 65 },
      6: { cellWidth: 65 },
      7: { cellWidth: 65 },
      8: { cellWidth: 60 },
      9: { cellWidth: 70 }
    }
  });

  yPos = doc.lastAutoTable.finalY + 10;

  /* ==================== TOTALS ROW ==================== */
  const totalQty = (order?.items || []).reduce((sum, item) => sum + Number(item.qty || item.quantity || 1), 0);
  const totalDiscount = (order?.items || []).reduce((sum, item) => {
    const qty = Number(item.qty || item.quantity || 1);
    const mrp = Number(item.originalPrice || item.mrp || item.mrpPrice || item.price || 0);
    const price = Number(item.sellingPrice || item.price || 0);
    return sum + Math.max(0, (mrp - price) * qty);
  }, 0);

  autoTable(doc, {
    startY: yPos,
    margin: { left: margin, right: margin },
    theme: 'plain',
    styles: { 
      fontSize: 9, 
      cellPadding: 5,
      fontStyle: 'bold'
    },
    body: [[
      { content: 'TOTAL', styles: { halign: 'left' } },
      '',
      '',
      { content: String(totalQty), styles: { halign: 'center' } },
      '',
      { content: formatINR(subtotalAmount + totalDiscount), styles: { halign: 'right' } },
      { content: formatINR(totalDiscount), styles: { halign: 'right' } },
      { content: formatINR(subtotalTaxable), styles: { halign: 'right' } },
      { content: formatINR(subtotalTax), styles: { halign: 'right' } },
      { content: formatINR(totals?.totalAmount || 0), styles: { halign: 'right' } }
    ]],
    columnStyles: {
      0: { cellWidth: 170 },
      1: { cellWidth: 50 },
      2: { cellWidth: 35 },
      3: { cellWidth: 60 },
      4: { cellWidth: 65 },
      5: { cellWidth: 65 },
      6: { cellWidth: 65 },
      7: { cellWidth: 60 },
      8: { cellWidth: 70 }
    }
  });

  yPos = doc.lastAutoTable.finalY + 20;

  /* ==================== GRAND TOTAL & AMOUNT IN WORDS ==================== */
  if (yPos + 120 > pageHeight - 100) {
    doc.addPage();
    yPos = margin + 20;
  }

  // Grand Total Box
  doc.setFillColor(52, 73, 94);
  doc.rect(pageWidth - margin - 220, yPos, 220, 50, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("GRAND TOTAL", pageWidth - margin - 210, yPos + 20);
  doc.setFontSize(16);
  doc.text(formatINR(totals?.totalAmount || 0), pageWidth - margin - 10, yPos + 42, { align: 'right' });

  // Amount in Words
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  yPos += 65;
  doc.text("Amount in Words:", margin, yPos);
  doc.setFont("helvetica", "normal");
  const amountWords = numberToWordsIndian(totals?.totalAmount || 0);
  const wrappedWords = doc.splitTextToSize(amountWords, contentWidth - 100);
  doc.text(wrappedWords, margin, yPos + 15);

  yPos += 40;

  /* ==================== BANK & SIGNATURE SECTION ==================== */
  if (yPos + 100 > pageHeight - 80) {
    doc.addPage();
    yPos = margin + 20;
  }

  autoTable(doc, {
    startY: yPos,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { 
      fontSize: 8, 
      cellPadding: 8,
      lineColor: [200, 200, 200],
      lineWidth: 0.5
    },
    columnStyles: {
      0: { cellWidth: contentWidth * 0.5 },
      1: { cellWidth: contentWidth * 0.5 }
    },
    body: [
      [
        {
          content: `BANK DETAILS:\n\nAccount Holder: ${seller.name}\nBank Name: [Your Bank Name]\nAccount No.: [Account Number]\nIFSC Code: [IFSC Code]\nBranch: [Branch Name]`,
          styles: { fontStyle: 'bold' }
        },
        {
          content: qrDataUrl 
            ? { image: qrDataUrl, width: 80, height: 80 }
            : 'QR Code\nFor Digital Verification',
          styles: { halign: 'center', valign: 'middle' }
        }
      ]
    ]
  });

  yPos = doc.lastAutoTable.finalY + 50;

  // Authorized Signature
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("For " + seller.name, pageWidth - margin - 150, yPos);
  
  if (options.showSignature && options.signatureBase64) {
    doc.addImage(options.signatureBase64, 'PNG', pageWidth - margin - 150, yPos + 5, 120, 40);
    yPos += 55;
  } else {
    yPos += 35;
  }
  
  doc.setFont("helvetica", "bold");
  doc.text("Authorized Signatory", pageWidth - margin - 150, yPos);

  /* ==================== FOOTER ==================== */
  const footerY = pageHeight - 60;
  doc.setDrawColor(200, 200, 200);
  doc.line(margin, footerY - 5, pageWidth - margin, footerY - 5);
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  
  const footerText = [
    "Terms & Conditions:",
    "1. Goods once sold cannot be returned or exchanged.",
    "2. Payment should be made to the mentioned account only.",
    "3. The 30-day return policy is applicable to non-broken products only.",
    "4. Subject to jurisdiction only."
  ];
  
  footerText.forEach((line, i) => {
    doc.text(line, margin, footerY + (i * 10));
  });

  doc.setFont("helvetica", "italic");
  doc.text(`Contact: ${seller.email} | ${seller.phone}`, pageWidth / 2, footerY + 45, { align: 'center' });

  /* ==================== SAVE PDF ==================== */
  const filename = `Invoice_${invoiceNumber}_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(filename);
}