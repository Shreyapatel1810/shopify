
import React from "react";
import "./Hero.css";
import { Link } from "react-router-dom";
import men from "../../assets/men.webp";

const perks = [
  { icon: "01", title: "Free shipping", text: "On every order" },
  { icon: "02", title: "Easy returns", text: "Hassle-free returns" },
  { icon: "03", title: "Cash on delivery", text: "Pay when it arrives" },
];

export default function Hero() {
  return (
    <section className="hero">
      <div className="hero-inner container">

        {/* LEFT CONTENT */}
        <div className="hero-left">

          <div className="hero-eyebrow hero-anim" style={{ "--d": 0 }}>
            <span className="hero-eyebrow-dot" />
            THE NEW SEASON COLLECTION
          </div>

          <h1 className="hero-title hero-anim" style={{ "--d": 1 }}>
            Discover Your
            <br />
            Own <em>Style.</em>
          </h1>

          <p className="hero-sub hero-anim" style={{ "--d": 2 }}>
            Timeless fashion. Effortless confidence.
            Discover thoughtfully selected styles for
            every moment and every generation.
          </p>

          <div className="hero-cta hero-anim" style={{ "--d": 3 }}>
            <Link
              to="/shop?collection=new&sort=newest"
              className="hero-latest-btn"
            >
              Explore Collection
              <span>↗</span>
            </Link>

            <Link to="/shop" className="hero-ghost-btn">
              Discover More
            </Link>
          </div>

          <div className="hero-bottom hero-anim" style={{ "--d": 4 }}>
            <div className="hero-bottom-line" />

            <span>CURATED FOR EVERY YOU</span>
          </div>

        </div>

        {/* RIGHT IMAGE */}
        <div className="hero-right">

          <div className="hero-image-frame">
            <img
              className="hero-photo"
              src={men}
              alt="Discover the latest fashion collection"
              fetchPriority="high"
            />
          </div>

          <div className="hero-image-caption">
            <span>THE EDIT</span>
            <span>NEW COLLECTION / 2026</span>
          </div>

          <div className="hero-badge">
            <span className="hero-badge-small">STYLE</span>
            <strong>Made for</strong>
            <strong><em>Everyone.</em></strong>
            <span className="hero-badge-line" />
          </div>

          <div className="hero-side-text">
            NEW SEASON · NEW STORIES
          </div>

        </div>

      </div>

      {/* SERVICE STRIP */}
      <div className="hero-services container">
        {perks.map((perk, index) => (
          <div className="hero-service" key={perk.title}>
            <span className="hero-service-number">
              {perk.icon}
            </span>

            <div>
              <strong>{perk.title}</strong>
              <small>{perk.text}</small>
            </div>
          </div>
        ))}
      </div>

    </section>
  );
}
