import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const STORE = {
  name: "Shopify",
  addressLines: ["123 Market Road", "Ahmedabad, Gujarat 380001", "India"],
  email: "support@yourstore.com",
  phone: "+91 98765 43210",
  gstin: "", 
};

const BLUE = [37, 99, 235];
const DARK = [15, 23, 42];
const GRAY = [100, 116, 139];
const GREEN = [22, 163, 74];
const AMBER = [217, 119, 6];

const PAYMENT_LABEL = {
  COD: "Cash on Delivery",
  BANK_TRANSFER: "Bank Transfer",
  ONLINE: "Online (Razorpay)",
};

const money = (n) =>
  `Rs. ${Number(n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (value) =>
  new Date(value || Date.now()).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

export const generateInvoice = (order = {}) => {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 40;

  const idText = String(order._id || Date.now());
  const invoiceNo = `INV-${idText.slice(-8).toUpperCase()}`;
  const orderNo = `#${idText.slice(-6).toUpperCase()}`;

  const items = (order.items || []).map((item) => ({
    name: item.name || "Item",
    size: item.size || "-",
    qty: Number(item.quantity || 1),
    price: Number(item.price || 0),
  }));

  const address = order.address || {};
  const customerName = address.fullName || "Customer";
  const addressLines = [
    address.line1,
    address.line2,
    [address.city, address.state].filter(Boolean).join(", "),
    address.pincode ? `PIN: ${address.pincode}` : "",
    address.phone ? `Phone: ${address.phone}` : "",
  ].filter(Boolean);

  const subtotal =
    order.itemsTotal ?? items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const shipping = Number(order.shippingFee || 0);
  const discount = Number(order.discount || 0);
  const total = Number(order.totalAmount ?? subtotal + shipping - discount);

  const isPaid = order.paymentStatus === "paid";
  const paymentMethod =
    PAYMENT_LABEL[order.paymentMethod] || order.paymentMethod || "-";
  const paymentRef = order.razorpayPaymentId || order.paymentReference || "";

  doc.setFillColor(...BLUE);
  doc.rect(0, 0, pageW, 90, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(26);
  doc.text(STORE.name, margin, 55);

  doc.setFontSize(22);
  doc.text("INVOICE", pageW - margin, 55, { align: "right" });

  const top = 125;
  doc.setTextColor(...DARK);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("From", margin, top);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(...GRAY);
  const storeLines = [
    ...STORE.addressLines,
    STORE.email,
    STORE.phone,
    STORE.gstin ? `GSTIN: ${STORE.gstin}` : "",
  ].filter(Boolean);
  storeLines.forEach((line, i) => doc.text(line, margin, top + 16 + i * 14));

  const metaX = pageW - margin - 210;
  const meta = [
    ["Invoice No:", invoiceNo],
    ["Date:", formatDate(order.createdAt)],
    ["Order ID:", orderNo],
    ["Payment:", paymentMethod],
    ["Payment Status:", isPaid ? "Paid" : "Pending"],
    ...(paymentRef ? [["Txn Ref:", paymentRef]] : []),
  ];
  doc.setFontSize(10);
  meta.forEach(([label, value], i) => {
    const rowY = top + i * 16;
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...DARK);
    doc.text(label, metaX, rowY);

    doc.setFont("helvetica", "normal");
    if (label === "Payment Status:") {
      doc.setTextColor(...(isPaid ? GREEN : AMBER));
      doc.setFont("helvetica", "bold");
    } else {
      doc.setTextColor(...GRAY);
    }
    doc.text(String(value), pageW - margin, rowY, { align: "right" });
  });

  const blockHeight = Math.max(storeLines.length * 14 + 40, meta.length * 16 + 30);
  const billY = top + blockHeight;

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...DARK);
  doc.text("Bill To / Ship To", margin, billY);

  doc.text(customerName, margin, billY + 16);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...GRAY);
  addressLines.forEach((line, i) => doc.text(line, margin, billY + 32 + i * 14));

  autoTable(doc, {
    startY: billY + 32 + addressLines.length * 14 + 20,
    margin: { left: margin, right: margin },
    head: [["#", "Item", "Size", "Qty", "Price", "Amount"]],
    body: items.map((item, i) => [
      i + 1,
      item.name,
      item.size,
      item.qty,
      money(item.price),
      money(item.price * item.qty),
    ]),
    theme: "striped",
    headStyles: { fillColor: BLUE, textColor: 255, fontStyle: "bold" },
    styles: { fontSize: 10, cellPadding: 8, textColor: DARK },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 30 },
      2: { cellWidth: 50 },
      3: { halign: "center", cellWidth: 40 },
      4: { halign: "right" },
      5: { halign: "right" },
    },
    didParseCell: (data) => {
      if (data.section === "head" && [4, 5].includes(data.column.index)) {
        data.cell.styles.halign = "right";
      }
    },
  });

  let ty = doc.lastAutoTable.finalY + 28;
  if (ty > pageH - 190) {
    doc.addPage();
    ty = 60;
  }

  const labelX = pageW - margin - 210;
  const rows = [
    ["Subtotal", money(subtotal)],
    ["Shipping", shipping > 0 ? money(shipping) : "Free"],
    ...(discount > 0
      ? [
          [
            order.couponCode ? `Discount (${order.couponCode})` : "Discount",
            `- ${money(discount)}`,
          ],
        ]
      : []),
  ];

  doc.setFontSize(10);
  rows.forEach(([label, value]) => {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...GRAY);
    doc.text(label, labelX, ty);
    doc.setTextColor(...DARK);
    doc.text(value, pageW - margin, ty, { align: "right" });
    ty += 18;
  });

  doc.setDrawColor(...BLUE);
  doc.setLineWidth(1);
  doc.line(labelX, ty - 6, pageW - margin, ty - 6);

  ty += 10;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...DARK);
  doc.text("Total", labelX, ty);
  doc.setTextColor(...BLUE);
  doc.text(money(total), pageW - margin, ty, { align: "right" });

  ty += 22;
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  if (isPaid) {
    doc.setTextColor(...GREEN);
    doc.text("PAID IN FULL", pageW - margin, ty, { align: "right" });
  } else if (order.paymentMethod === "COD") {
    doc.setTextColor(...AMBER);
    doc.text(`Amount payable on delivery: ${money(total)}`, pageW - margin, ty, {
      align: "right",
    });
  } else {
    doc.setTextColor(...AMBER);
    doc.text("Payment pending", pageW - margin, ty, { align: "right" });
  }

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(margin, pageH - 70, pageW - margin, pageH - 70);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...DARK);
  doc.text("Thank you for shopping with us!", pageW / 2, pageH - 48, {
    align: "center",
  });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...GRAY);
  doc.text(
    "This is a computer-generated invoice and does not require a signature.",
    pageW / 2,
    pageH - 32,
    { align: "center" }
  );

  doc.save(`${invoiceNo}.pdf`);
};