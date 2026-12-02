import React from 'react'
import './Hero.css'
import { Link } from 'react-router-dom'
import arrawIcon from '../../assets/arrow_icon.png'
import men from '../../assets/men.webp'

const perks = [
  { icon: "🚚", title: "Free shipping", text: "On every order" },
  { icon: "↩", title: "Easy returns", text: "Hassle-free refunds" },
  { icon: "💵", title: "Cash on delivery", text: "Pay when it arrives" },
];

export default function Hero() {
  return (
    <section className="hero">
      <div className="hero-inner container">
        <div className="hero-left">
          <span className="hero-eyebrow hero-anim" style={{ "--d": 0 }}>
            New season · Best prices
          </span>

          <h1 className="hero-title hero-anim" style={{ "--d": 1 }}>
            <Link to="/shop?collection=new&sort=newest">
              New collection
              <br />
              for <em>everyone</em>
            </Link>
          </h1>

          <p className="hero-sub hero-anim" style={{ "--d": 2 }}>
            Simple, well-made essentials for men, women and kids.
          </p>

          <div className="hero-cta hero-anim" style={{ "--d": 3 }}>
            <a href="#new-collection" className="hero-latest-btn">
              Shop the collection
              <img src={arrawIcon} alt="" />
            </a>
            <Link to="/shop" className="hero-ghost-btn">Browse all</Link>
          </div>

          <ul className="hero-perks">
            {perks.map((p, i) => (
              <li key={p.title} className="hero-anim" style={{ "--d": 4 + i * 0.6 }}>
                <span className="hero-perk-icon" aria-hidden="true">{p.icon}</span>
                <div>
                  <strong>{p.title}</strong>
                  <small>{p.text}</small>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="hero-right">
          <div className="hero-blob" aria-hidden="true" />
          <img className="hero-photo" src={men} alt="Model wearing the latest collection" />
          <div className="hero-badge hero-badge-top">
            <strong>New</strong>
            <span>Latest arrivals</span>
          </div>
        </div>
      </div>
    </section>
  )
}