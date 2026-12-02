import React from 'react'
import './BredCrums.css'
import { Link } from 'react-router-dom'

const categoryPath = { men: "/category/men", women: "/category/women", kid: "/category/kid" };

const Chevron = () => (
  <svg className="bredcrums-sep" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
    <path
      d="M9 6l6 6-6 6"
      fill="none" stroke="currentColor" strokeWidth="2.2"
      strokeLinecap="round" strokeLinejoin="round"
    />
  </svg>
);

export default function BredCrums(props) {
  const { product } = props;
  return (
    <nav className='bredcrums container' aria-label="Breadcrumb">
      <Link to="/">Home</Link>
      <Chevron />
      <Link to={categoryPath[product.category] || "/"}>{product.category}</Link>
      <Chevron />
      <span aria-current="page">{product.name}</span>
    </nav>
  )
}