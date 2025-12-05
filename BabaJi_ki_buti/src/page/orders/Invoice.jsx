// src/utils/invoicePdf.js
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import QRCode from "qrcode";

/** Format INR (2 decimals) */
const inr0 = (n) => `₹ ${Number(n || 0).toFixed(2)}`;

/** Decide IGST vs CGST+SGST */
function gstSplit({ sellerState = "HR", shipState = "MH" }) {
  if (!sellerState || !shipState) return { type: "IGST" }; // fall back IGST
  return sellerState.toUpperCase() === shipState.toUpperCase()
    ? { type: "CGST_SGST" }
    : { type: "IGST" };
}

/**
 * Build a Flipkart-style Tax Invoice PDF and download.
 * @param {Object} ctx
 *  - order: { id, orderNumber, placedAt, invoiceNo?, items[], shipping?, paymentMethod?, trackingId? }
 *  - address: shipping address {name, address/line1, line2, locality, city, state, pincode, phone}
 *  - totals: { listing, special, fees, totalAmount }
 *  - seller: { name, gstin, pan, cin, addressLines[], stateCode, fromAddressLines[] }
 *  - options: { defaultGstPct=18, showSignature=true, policyLines[] }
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
      "Regd. office: ..., Faridnagar, Jhajjar, Haryana - 124103, IN-HR.",
    ],
    fromAddressLines: [
      "Ship-from Address: Rectangle No. 08, ..., District-Jhajjar, Haryana - 124103, IN-HR.",
    ],
  },
  options = {},
}) {
  const defaultGstPct = options.defaultGstPct ?? 18;

  const ship = address || order?.shipping || {};
  const split = gstSplit({ sellerState: seller.stateCode, shipState: ship?.state });

  // --- QR code (safe to fail) ---
  let qrDataUrl = null;
  try {
    const qrPayload = `Invoice:${order?.invoiceNo || order?.orderNumber || order?.id}
Order:${order?.orderNumber || order?.id}
Total:${totals?.totalAmount}`;
    qrDataUrl = await QRCode.toDataURL(qrPayload, { margin: 0, width: 120 });
  } catch {
    // ignore QR errors
  }

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;

  // Helper for safe text
  const safeText = (t, x, y, opts) => {
    const nx = Number.isFinite(x) ? x : margin;
    const ny = Number.isFinite(y) ? y : margin;
    doc.text(String(t ?? ""), nx, ny, opts || {});
  };

  /* =========================
   * 1. TITLE
   * ========================= */
  doc.setFont("helvetica", "bold").setFontSize(14);
  safeText("Tax Invoice", pageWidth / 2, margin + 6, { align: "center" });

  /* =========================
   * 2. SELLER + QR / INVOICE BOX
   * ========================= */
  let curY = margin + 26;

  doc.setFontSize(9).setFont("helvetica", "bold");
  safeText(`Sold By: ${seller.name}`, margin, curY);
  curY += 14;
  doc.setFont("helvetica", "normal");

  const sellerLines = [
    ...(seller.fromAddressLines || []),
    `GSTIN : ${seller.gstin}`,
  ];
  sellerLines.forEach((t) => {
    safeText(t, margin, curY);
    curY += 12;
  });

  // QR + Invoice No box on right
  const qrBoxWidth = 170;
  const qrBoxHeight = 70;
  const qrBoxX = pageWidth - margin - qrBoxWidth;
  const qrBoxY = margin + 14;

  doc.roundedRect(qrBoxX, qrBoxY, qrBoxWidth, qrBoxHeight, 6, 6);

  if (qrDataUrl) {
    doc.addImage(qrDataUrl, "PNG", qrBoxX + 10, qrBoxY + 10, 50, 50);
  }

  doc.setFont("helvetica", "bold");
  safeText("Invoice Number #", qrBoxX + 70, qrBoxY + 26);
  doc.setFont("helvetica", "normal");
  const invoiceNumber =
    order?.invoiceNo ||
    `FAC7X${String(order?.id ?? "")
      .replace(/\D/g, "")
      .slice(-8)
      .padStart(8, "0")}`;
  safeText(invoiceNumber, qrBoxX + 70, qrBoxY + 44);

  // meta table should start below both seller text and QR box
  let metaStartY = Math.max(curY + 10, qrBoxY + qrBoxHeight + 10);

  /* =========================
   * 3. META BOX (Order / Bill To / Ship To)
   * ========================= */
  autoTable(doc, {
    startY: metaStartY,
    margin: { left: margin, right: margin },
    styles: { fontSize: 9, cellPadding: 6, lineWidth: 0.2 },
    headStyles: { fillColor: [245, 245, 245], textColor: 0 },
    theme: "grid",
    body: [
      [
        {
          content:
            `Order ID:\n${order?.orderNumber || order?.id}\n\n` +
            `Order Date:\n${
              order?.placedAt
                ? new Date(order.placedAt).toLocaleDateString()
                : "-"
            }\n\n` +
            `Invoice Date:\n${
              order?.invoiceDate
                ? new Date(order.invoiceDate).toLocaleDateString()
                : new Date().toLocaleDateString()
            }\n\n` +
            `PAN: ${seller.pan}\nCIN: ${seller.cin}`,
        },
        {
          content:
            `Bill To\n` +
            `${ship?.name || "-"}\n` +
            `${ship?.address || ship?.line1 || ""} ${ship?.line2 || ""}\n` +
            `${[
              ship?.locality,
              ship?.city,
              ship?.state,
              ship?.pincode || ship?.pinCode,
            ]
              .filter(Boolean)
              .join(", ")}\n` +
            `Phone: ${ship?.phone || ship?.mobile || "-"}`,
        },
        {
          content:
            `Ship To\n` +
            `${ship?.name || "-"}\n` +
            `${ship?.address || ship?.line1 || ""} ${ship?.line2 || ""}\n` +
            `${[
              ship?.locality,
              ship?.city,
              ship?.state,
              ship?.pincode || ship?.pinCode,
            ]
              .filter(Boolean)
              .join(", ")}\n` +
            `Phone: ${ship?.phone || ship?.mobile || "-"}` +
            `\n\n*Keep this invoice and manufacturer box for warranty purposes.`,
        },
      ],
    ],
    columnStyles: {
      0: { cellWidth: contentWidth * 0.3 },
      1: { cellWidth: contentWidth * 0.35 },
      2: { cellWidth: contentWidth * 0.35 },
    },
  });

  let afterMetaY = doc.lastAutoTable.finalY + 14;

  /* =========================
   * 4. ITEMS TABLE
   * ========================= */
  const rows = [];
  const gstPct = (it) => Number(it.gstRate ?? defaultGstPct) / 100;

  (order?.items || []).forEach((it) => {
    const qty = Number(it.qty ?? it.quantity ?? 1);
    const price = Number(it.sellingPrice ?? it.price ?? 0);
    const mrp = Number(it.originalPrice ?? it.mrp ?? it.mrpPrice ?? price);
    const gross = price * qty; // price is tax-inclusive
    const discount = Math.max(0, (mrp - price) * qty);
    const taxable = +(gross / (1 + gstPct(it))).toFixed(2);
    const tax = +(gross - taxable).toFixed(2);

    const titleLines = [
      it.name || "Item",
      it.fsn ? `FSN: ${it.fsn}` : "",
      it.hsn ? `HSN/SAC: ${it.hsn}` : it.hsnCode ? `HSN/SAC: ${it.hsnCode}` : "",
      it.warranty ? `Warranty: ${it.warranty}` : "",
      split.type === "IGST"
        ? `IGST: ${(gstPct(it) * 100).toFixed(0)} %`
        : `GST: ${(gstPct(it) * 100).toFixed(0)} %`,
    ]
      .filter(Boolean)
      .join("\n");

    rows.push([
      { content: titleLines },
      { content: String(qty), styles: { halign: "right" } },
      { content: inr0(gross), styles: { halign: "right" } },
      { content: inr0(discount), styles: { halign: "right" } },
      { content: inr0(taxable), styles: { halign: "right" } },
      split.type === "IGST"
        ? { content: inr0(tax), styles: { halign: "right" } }
        : {
            content: `${inr0(tax / 2)} + ${inr0(tax / 2)}`,
            styles: { halign: "right" },
          },
      { content: inr0(gross), styles: { halign: "right" } },
    ]);
  });

  // optional shipping row (if you actually charge shipping)
  const shippingCharge =
    Number(totals?.fees || 0) > 0 ? Number(totals.fees) : 0;
  if (shippingCharge !== 0) {
    rows.push([
      { content: "Shipping And Handling Charges" },
      { content: "1", styles: { halign: "right" } },
      { content: inr0(Math.abs(shippingCharge)), styles: { halign: "right" } },
      { content: inr0(0), styles: { halign: "right" } },
      { content: inr0(0), styles: { halign: "right" } },
      split.type === "IGST"
        ? { content: inr0(0), styles: { halign: "right" } }
        : { content: `${inr0(0)} + ${inr0(0)}`, styles: { halign: "right" } },
      { content: inr0(Math.abs(shippingCharge)), styles: { halign: "right" } },
    ]);
  }

  // "Total items" label just above items table
  doc.setFontSize(9).setFont("helvetica", "bold");
  safeText(
    `Total items: ${order?.items?.length || 0}`,
    margin,
    afterMetaY
  );

  const itemsStartY = afterMetaY + 6;

  autoTable(doc, {
    startY: itemsStartY,
    margin: { left: margin, right: margin },
    theme: "grid",
    styles: { fontSize: 9, cellPadding: 6, lineWidth: 0.2 },
    headStyles: { fillColor: [245, 245, 245], textColor: 0 },
    head: [
      [
        "Title",
        "Qty",
        "Gross\nAmount ₹",
        "Discounts\n/Coupons ₹",
        "Taxable\nValue ₹",
        split.type === "IGST" ? "IGST ₹" : "CGST + SGST ₹",
        "Total ₹",
      ],
    ],
    body: rows,
    columnStyles: {
      0: { cellWidth: contentWidth * 0.35 },
      1: { halign: "right", cellWidth: 40 },
      2: { halign: "right", cellWidth: 80 },
      3: { halign: "right", cellWidth: 90 },
      4: { halign: "right", cellWidth: 80 },
      5: { halign: "right", cellWidth: 90 },
      6: { halign: "right", cellWidth: 80 },
    },
  });

  let afterItemsY = doc.lastAutoTable.finalY + 12;

  /* =========================
   * 5. TOTALS ROW (below items)
   * ========================= */
  const totalQty =
    order?.items?.reduce(
      (a, i) => a + Number(i.qty ?? i.quantity ?? 1),
      0
    ) || 0;

  const grossPlusShipping =
    (order?.items || []).reduce((s, i) => {
      const q = Number(i.qty ?? i.quantity ?? 1);
      const rate = Number(i.sellingPrice ?? i.price ?? 0);
      return s + rate * q;
    }, 0) + Math.max(0, shippingCharge);

  const discountTotal = (order?.items || []).reduce((s, i) => {
    const qty = Number(i.qty ?? i.quantity ?? 1);
    const mrp = Number(
      i.originalPrice ?? i.mrp ?? i.mrpPrice ?? Number(i.sellingPrice ?? i.price ?? 0)
    );
    const rate = Number(i.sellingPrice ?? i.price ?? 0);
    return s + Math.max(0, (mrp - rate) * qty);
  }, 0);

  autoTable(doc, {
    startY: afterItemsY,
    margin: { left: margin, right: margin },
    theme: "plain",
    styles: { fontSize: 10, cellPadding: 6 },
    body: [
      [
        { content: "Total", styles: { fontStyle: "bold" } },
        {
          content: String(totalQty),
          styles: { halign: "right", fontStyle: "bold" },
        },
        {
          content: inr0(grossPlusShipping),
          styles: { halign: "right", fontStyle: "bold" },
        },
        {
          content: inr0(discountTotal),
          styles: { halign: "right", fontStyle: "bold" },
        },
        { content: "", styles: { halign: "right" } },
        { content: "", styles: { halign: "right" } },
        {
          content: inr0(totals?.totalAmount ?? 0),
          styles: { halign: "right", fontStyle: "bold" },
        },
      ],
    ],
    columnStyles: {
      0: { cellWidth: contentWidth * 0.35 },
      1: { cellWidth: 40 },
      2: { cellWidth: 80 },
      3: { cellWidth: 90 },
      4: { cellWidth: 80 },
      5: { cellWidth: 90 },
      6: { cellWidth: 80 },
    },
  });

  let afterTotalsY = doc.lastAutoTable.finalY + 16;

  /* =========================
   * 6. GRAND TOTAL BOX (right side)
   *    -> if not enough space, push to new page
   * ========================= */
  const neededForGrand = 90; // some padding + text
  let grandY = afterTotalsY;

  if (grandY + neededForGrand > pageHeight - 80) {
    doc.addPage();
    grandY = margin + 20;
  }

  const rightX = pageWidth - margin - 220;

  doc.setFont("helvetica", "bold").setFontSize(12);
  safeText("Grand Total", rightX, grandY);
  doc.setFont("helvetica", "bold").setFontSize(14);
  safeText(
    inr0(totals?.totalAmount || 0),
    rightX + 160,
    grandY,
    { align: "right" }
  );

  const signY = grandY + 26;
  doc.setFontSize(10).setFont("helvetica", "normal");
  safeText(seller.name, rightX, signY);
  if (options.showSignature !== false) {
    // You can add a base64 signature image here if you have one:
    // doc.addImage(options.signatureBase64, "PNG", rightX, signY + 4, 120, 40);
  }
  safeText("Authorized Signatory", rightX, signY + 52);

  /* =========================
   * 7. FOOTER POLICY (bottom of last page)
   * ========================= */
  const finalPageHeight = doc.internal.pageSize.getHeight();
  const footerY = finalPageHeight - 70;

  doc.setDrawColor(210);
  doc.line(margin, footerY - 10, pageWidth - margin, footerY - 10);

  const policy = options.policyLines || [
    "Returns Policy: In case you need to return, please do so with the original Brand box/price tag, original packing and invoice.",
    "The goods sold are intended for end user consumption and not for re-sale.",
    "Contact Support: support@babajikibuti.com · https://www.babajikibuti.com/help",
  ];
  doc.setFontSize(9).setFont("helvetica", "normal");
  policy.forEach((t, i) => safeText(t, margin, footerY + i * 12));

  /* =========================
   * 8. SAVE
   * ========================= */
  const filename = `Invoice_${
    order?.invoiceNo || order?.orderNumber || order?.id
  }.pdf`;
  doc.save(filename);
}
