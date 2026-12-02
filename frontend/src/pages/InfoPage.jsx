import { useParams, Link, Navigate } from "react-router-dom";
import "./InfoPage.css";

const STORE = "Shopify";
const EMAIL = "support@example.com";   // apna real email
const PHONE = "+91 00000 00000";       // apna real number

const PAGES = {
  about: {
    title: "About us",
    intro: `${STORE} offers simple, well-made essentials for men, women and kids.`,
    sections: [
      { h: "Our story", p: "We started with one idea: good clothes should be easy to find and fair in price. Every product is chosen for quality, fit and comfort." },
      { h: "What we promise", list: ["Honest prices, free shipping on every order", "Cash on delivery and bank transfer", "Easy returns and quick support"] },
    ],
  },
  contact: {
    title: "Contact us",
    intro: "We usually reply within one working day.",
    sections: [
      { h: "Get in touch", list: [`Email: ${EMAIL}`, `Phone: ${PHONE}`, "Hours: Mon to Sat, 10 AM to 6 PM"] },
      { h: "Order help", p: "Keep your order number ready (you can find it in My Orders and in your confirmation email)." },
    ],
  },
  returns: {
    title: "Returns & refunds",
    intro: "Not happy with your order? Here is how returns work.",
    sections: [
      { h: "Return window", p: "You can request a return within 7 days of delivery. The item must be unused, with tags and original packaging." },
      { h: "How to return", list: ["Open My Orders and pick the delivered order", `Or email ${EMAIL} with your order number`, "We confirm and arrange the pickup"] },
      { h: "Refunds", p: "Bank transfer orders are refunded to the same account after we receive the item, usually within 5 to 7 working days. Cash on delivery orders are refunded by bank transfer to the details you share." },
      { h: "Not returnable", p: "Items without tags, used or washed items, and innerwear." },
    ],
  },
  shipping: {
    title: "Shipping policy",
    intro: "Free shipping on every order.",
    sections: [
      { h: "Delivery time", p: "Orders are packed within 1 to 2 working days. Delivery takes about 3 to 7 working days depending on your pincode." },
      { h: "Tracking", p: "You get an email when your order is shipped and when it is delivered. You can also check the status in My Orders." },
      { h: "Payment options", list: ["Cash on delivery", "Bank transfer / UPI (we ship after we confirm your payment)"] },
    ],
  },
  privacy: {
    title: "Privacy policy",
    intro: "How we handle your information.",
    sections: [
      { h: "What we collect", p: "Your name, email, delivery address, phone number and order history, so we can process and deliver your orders." },
      { h: "How we use it", list: ["To process and deliver orders", "To send order and account emails", "To improve the store"] },
      { h: "Sharing", p: "We do not sell your data. We share your name, address and phone only with the delivery partner, and only to deliver your order." },
      { h: "Your choices", p: `You can ask us to correct or delete your data by writing to ${EMAIL}.` },
    ],
  },
  terms: {
    title: "Terms & conditions",
    intro: "Please read these before ordering.",
    sections: [
      { h: "Orders", p: "An order is confirmed after we accept it. We may cancel an order if an item is out of stock or the details look wrong, and we refund any payment made." },
      { h: "Prices", p: "Prices are in Indian rupees and can change without notice. The price you see at checkout is the price you pay." },
      { h: "Accounts", p: "You are responsible for keeping your password safe and for the details you enter." },
      { h: "Changes", p: "We may update these terms from time to time. The latest version is always on this page." },
    ],
  },
};

export default function InfoPage() {
  const { slug } = useParams();
  const page = PAGES[slug];

  if (!page) return <Navigate to="/" replace />;

  return (
    <div className="info container">
      <nav className="info-tabs" aria-label="Info pages">
        {Object.entries(PAGES).map(([key, p]) => (
          <Link key={key} to={`/info/${key}`} className={key === slug ? "on" : ""}>
            {p.title}
          </Link>
        ))}
      </nav>

      <article className="info-body">
        <h1>{page.title}</h1>
        <p className="info-intro">{page.intro}</p>

        {page.sections.map((s) => (
          <section key={s.h}>
            <h2>{s.h}</h2>
            {s.p && <p>{s.p}</p>}
            {s.list && (
              <ul>
                {s.list.map((x) => <li key={x}>{x}</li>)}
              </ul>
            )}
          </section>
        ))}

        <p className="info-note">
          Questions? Write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
        </p>
      </article>
    </div>
  );
}