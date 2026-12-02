import React, { useContext } from 'react'
import { ShopContext } from '../context/ShopContext'
import { Link, useParams } from 'react-router-dom';
import BredCrums from '../components/BredCrums/BredCrums';
import ProductDisplay from '../components/ProductDisplay/ProductDisplay';
import Description from '../components/Description/Description';
import RelatedProducts from '../components/RelatedProducts/RelatedProducts';

export default function Product() {
  const { all_product, loading } = useContext(ShopContext);
  const { productId } = useParams();
  const product = all_product.find((e) => e._id === productId);

  if (loading) {
    return <p className="container" style={{ padding: "100px 0", textAlign: "center" }}>Loading...</p>;
  }

  if (!product) {
    return (
      <div className="container" style={{ padding: "100px 0", textAlign: "center" }}>
        <h1 style={{ marginBottom: 20 }}>Product not found</h1>
        <Link to="/" className="btn btn-primary">Back to shop</Link>
      </div>
    )
  }

  return (
    <div>
      <BredCrums product={product} />
      <ProductDisplay product={product} />
      <Description product={product} />
      <RelatedProducts product={product} />
    </div>
  )
}