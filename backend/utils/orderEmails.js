import User from "../models/User.js";
import { sendEmail } from "./sendEmail.js";

const cfg = () => ({
  store: process.env.STORE_NAME || "Shopify",
  site: process.env.FRONTEND_URL || "http://localhost:5173",
  support: process.env.SUPPORT_EMAIL || process.env.EMAIL_USER || "",
});

const BRAND = "#2563eb";
const DARK = "#0f172a";

const esc = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const money = (n) =>
  "₹" +
  Number(n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const shortId = (order) => String(order._id).slice(-6).toUpperCase();

// what each email says
const content = (order, type) => {
    const bank = order.paymentMethod === "BANK_TRANSFER";
  const prepaid = bank || order.paymentMethod === "ONLINE";
  const paidPrepaid = prepaid && order.paymentStatus === "paid";
  switch (type) {
    case "placed":
      return {
        subject: `Order #${shortId(order)} placed`,
        heading: "Thank you for your order!",
        message: bank
          ? "We have received your order and your transaction reference. We will confirm your payment soon, and we ship your order after that."
          : `We have received your order. Please keep ${money(order.totalAmount)} ready, you pay in cash when it arrives.`,
      };
    case "paid":
      return {
        subject: `Payment confirmed for order #${shortId(order)}`,
        heading: "Payment confirmed",
        message: "Your bank transfer has been accepted. We are now getting your order ready.",
      };
    case "failed":
      return {
        subject: `Payment problem with order #${shortId(order)}`,
        heading: "We could not verify your payment",
        message: `${
          order.paymentNote ? "Reason: " + order.paymentNote + ". " : ""
        }Please check the transaction reference and contact us, or place the order again.`,
      };
    case "shipped":
      return {
        subject: `Order #${shortId(order)} has been shipped`,
        heading: "Your order is on the way",
        message: "Good news, your order has been shipped and will reach you soon.",
      };
    case "delivered":
      return {
        subject: `Order #${shortId(order)} delivered`,
        heading: "Your order was delivered",
        message: "We hope you love it. You can now rate and review the products from your orders page.",
      };
    case "cancelled":
      return {
        subject: `Order #${shortId(order)} cancelled`,
        heading: "Your order was cancelled",
        message: paidPrepaid
          ? "Your order has been cancelled. Since your payment was confirmed, you can request a refund from My Orders."
          : "Your order has been cancelled. If you did not ask for this, please contact us.",
      };
    case "refunded":
      return {
        subject: `Refund completed for order #${shortId(order)}`,
        heading: "Your refund is done",
        message: `We refunded ${money(order.totalAmount)} to your account.${
          order.refundReference ? " Refund reference: " + order.refundReference + "." : ""
        }${order.refundNote ? " Note: " + order.refundNote : ""}`,
      };
    default:
      return null;
  }
};

const buildHtml = (order, user, c) => {
  const { store, site, support } = cfg();
  const a = order.address || {};

  const rows = order.items
    .map(
      (it) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #eef0f4">
          <strong>${esc(it.name)}</strong><br>
          <span style="color:#6b7280;font-size:13px">Size ${esc(it.size)} · Qty ${it.quantity} × ${money(it.price)}</span>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #eef0f4;text-align:right;white-space:nowrap">
          ${money(it.price * it.quantity)}
        </td>
      </tr>`
    )
    .join("");

  const line = (label, value, extra = "") =>
    `<tr><td style="padding:3px 0;color:#4b5563;${extra}">${label}</td><td style="padding:3px 0;text-align:right;${extra}">${value}</td></tr>`;

  return `
  <div style="background:#f4f6fb;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:${DARK}">
    <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden">
      <div style="background:${DARK};color:#fff;padding:18px 24px;font-size:20px;font-weight:700">${esc(store)}</div>

      <div style="padding:26px 24px">
        <h2 style="margin:0 0 8px;font-size:22px">${esc(c.heading)}</h2>
        <p style="margin:0 0 4px;color:#4b5563">Hi ${esc(user.name || "there")},</p>
        <p style="margin:0 0 18px;color:#4b5563;line-height:1.55">${esc(c.message)}</p>

        <p style="margin:0 0 6px;font-size:13px;color:#6b7280">
          Order <strong style="color:${DARK}">#${shortId(order)}</strong> ·
          ${new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} ·
          ${order.paymentMethod === "COD" ? "Cash on Delivery" : order.paymentMethod === "ONLINE" ? "Paid online" : "Bank transfer"}
        </p>

        <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-top:6px">
          ${rows}
        </table>

        <table width="100%" cellspacing="0" cellpadding="0" style="margin-top:12px">
          ${line("Subtotal", money(order.itemsTotal))}
          ${order.discount > 0 ? line(`Discount (${esc(order.couponCode)})`, "− " + money(order.discount), "color:#16a34a;") : ""}
          ${line("Shipping", order.shippingFee > 0 ? money(order.shippingFee) : "Free")}
          ${line("Total", money(order.totalAmount), "font-size:17px;font-weight:700;color:" + DARK + ";padding-top:10px;")}
        </table>

        <div style="margin-top:20px;padding:14px 16px;background:#f6f7fa;border-radius:12px;font-size:14px;line-height:1.6">
          <strong>Delivering to</strong><br>
          ${esc(a.fullName)}<br>
          ${esc(a.line1)}${a.line2 ? ", " + esc(a.line2) : ""}<br>
          ${esc(a.city)}, ${esc(a.state)} - ${esc(a.pincode)}<br>
          Phone: ${esc(a.phone)}
        </div>

        <p style="text-align:center;margin:26px 0 6px">
          <a href="${site}/my-orders" style="background:${BRAND};color:#fff;padding:13px 26px;border-radius:999px;text-decoration:none;font-weight:700;display:inline-block">View my orders</a>
        </p>
      </div>

      <div style="padding:16px 24px;background:#f6f7fa;color:#6b7280;font-size:12px;text-align:center">
        ${support ? `Questions? Write to <a href="mailto:${esc(support)}" style="color:${BRAND}">${esc(support)}</a><br>` : ""}
        © ${new Date().getFullYear()} ${esc(store)}
      </div>
    </div>
  </div>`;
};

const buildText = (order, user, c) =>
  [
    `Hi ${user.name || "there"},`,
    "",
    c.heading,
    c.message,
    "",
    `Order #${shortId(order)}`,
    ...order.items.map((i) => `- ${i.name} (Size ${i.size}) x${i.quantity}: ${money(i.price * i.quantity)}`),
    `Total: ${money(order.totalAmount)}`,
  ].join("\n");

// Fire and forget: never throws, never blocks the order.
export const sendOrderEmail = (order, type) => {
  (async () => {
    try {
      const c = content(order, type);
      if (!c) return;

      // order.user can be an id or an already populated user
      const user = order.user?.email
        ? order.user
        : await User.findById(order.user).select("name email");
      if (!user?.email) return;

      await sendEmail({
        to: user.email,
        subject: `${c.subject} · ${cfg().store}`,
        text: buildText(order, user, c),
        html: buildHtml(order, user, c),
      });
    } catch (err) {
      console.error(`order email (${type}) failed:`, err.message);
    }
  })();
};