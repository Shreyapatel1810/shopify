import React from 'react'
import Hero from '../components/Hero/Hero'
import CategoryShowcase from '../components/CategoryShowcase/CategoryShowcase'
import NewCollection from '../components/NewCollection/NewCollection'
import AllProducts from '../components/AllProduct/Allproduct'

export default function Shop() {
  return (
    <div>
      <Hero />
      <CategoryShowcase />
      <AllProducts />
      <NewCollection />
    </div>
  )
}