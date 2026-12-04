
import { useParams, Link, Navigate } from "react-router-dom";
import "./InfoPage.css";

const STORE = "Shopify";
const EMAIL = "support@example.com";
const PHONE = "+91 00000 00000";

const PAGES = {
  about: {
    title: "About us",
    eyebrow: "THE STORY BEHIND THE STORE",
    intro: `${STORE} offers simple, well-made essentials for men, women and kids.`,
    sections: [
      { h: "Our story", p: "We started with one idea: good clothes should be easy to find and fair in price. Every product is chosen for quality, fit and comfort." },
      { h: "What we promise", list: ["Honest prices, free shipping on every order", "Cash on delivery and bank transfer", "Easy returns and quick support"] },
    ],
  },
  contact: {
    title: "Contact us",
    eyebrow: "WE'RE HERE TO HELP",
    intro: "Have a question about an order or product? We'd love to hear from you.",
    sections: [
      { h: "Get in touch", list: [`Email: ${EMAIL}`, `Phone: ${PHONE}`, "Hours: Mon to Sat, 10 AM to 6 PM"] },
      { h: "Order help", p: "Keep your order number ready. You can find it in My Orders and in your confirmation email." },
    ],
  },
  returns: {
    title: "Returns & refunds",
    eyebrow: "SHOP WITH CONFIDENCE",
    intro: "Not happy with your order? Here's everything you need to know about returns and refunds.",
    sections: [
      { h: "Return window", p: "You can request a return within 7 days of delivery. The item must be unused, with tags and original packaging." },
      { h: "How to return", list: ["Open My Orders and pick the delivered order", `Or email ${EMAIL} with your order number`, "We confirm and arrange the pickup"] },
      { h: "Refunds", p: "Bank transfer orders are refunded to the same account after we receive the item, usually within 5 to 7 working days. Cash on delivery orders are refunded by bank transfer to the details you share." },
      { h: "Not returnable", p: "Items without tags, used or washed items, and innerwear." },
    ],
  },
  shipping: {
    title: "Shipping policy",
    eyebrow: "DELIVERY INFORMATION",
    intro: "We make getting your favourite styles simple with free shipping on every order.",
    sections: [
      { h: "Delivery time", p: "Orders are packed within 1 to 2 working days. Delivery takes about 3 to 7 working days depending on your pincode." },
      { h: "Tracking", p: "You get an email when your order is shipped and when it is delivered. You can also check the status in My Orders." },
      { h: "Payment options", list: ["Cash on delivery", "Bank transfer / UPI (we ship after we confirm your payment)"] },
    ],
  },
  privacy: {
    title: "Privacy policy",
    eyebrow: "YOUR PRIVACY MATTERS",
    intro: "Your trust matters to us. Here's how we handle your personal information.",
    sections: [
      { h: "What we collect", p: "Your name, email, delivery address, phone number and order history, so we can process and deliver your orders." },
      { h: "How we use it", list: ["To process and deliver orders", "To send order and account emails", "To improve the store"] },
      { h: "Sharing", p: "We do not sell your data. We share your name, address and phone only with the delivery partner, and only to deliver your order." },
      { h: "Your choices", p: `You can ask us to correct or delete your data by writing to ${EMAIL}.` },
    ],
  },
  terms: {
    title: "Terms & conditions",
    eyebrow: "PLEASE READ BEFORE ORDERING",
    intro: "These terms help make shopping with us clear and straightforward.",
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
    <main className="info container">
      <div className="info-heading">
        <span className="info-eyebrow">{page.eyebrow}</span>
        <h1>{page.title}</h1>
        <p className="info-intro">{page.intro}</p>
      </div>

      <nav className="info-tabs" aria-label="Information pages">
        {Object.entries(PAGES).map(([key, p]) => (
          <Link
            key={key}
            to={`/info/${key}`}
            className={key === slug ? "on" : ""}
            aria-current={key === slug ? "page" : undefined}
          >
            {p.title}
          </Link>
        ))}
      </nav>

      <div className="info-layout">
        <article className="info-body">
          {page.sections.map((section, index) => (
            <section className="info-section" key={section.h}>
              <span className="info-section-number">
                {String(index + 1).padStart(2, "0")}
              </span>

              <div className="info-section-content">
                <h2>{section.h}</h2>

                {section.p && <p>{section.p}</p>}

                {section.list && (
                  <ul>
                    {section.list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          ))}
        </article>

        <aside className="info-help">
          <span className="info-help-label">NEED A HAND?</span>
          <h2>We're happy to help.</h2>
          <p>
            Our support team is here for questions about products, orders,
            shipping and returns.
          </p>

          <a className="info-help-link" href={`mailto:${EMAIL}`}>
            Email our team <span>↗</span>
          </a>

          <a className="info-help-phone" href={`tel:${PHONE.replace(/\s/g, "")}`}>
            {PHONE}
          </a>
        </aside>
      </div>
    </main>
  );
}
