
import { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./CategoryShowcase.css";
import { ShopContext } from "../../context/ShopContext";
import useCategories from "../../utils/useCategories";
import { getThumb, toSrc } from "../../utils/imageUtils";

export default function CategoryShowcase() {
  const { categories = [] } = useCategories();
  const { all_product = [] } = useContext(ShopContext);

  const sectionRef = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const imageFor = (category) => {
    const raw = Array.isArray(category.image)
      ? category.image[0]
      : category.image;

    if (raw && (/^(https?:)?\/\//.test(raw) || raw.startsWith("/uploads/"))) {
      return toSrc(raw);
    }

    const product = all_product.find(
      (p) => p.category === category.slug
    );

    return product ? getThumb(product) : "";
  };

  if (!categories.length) return null;

  return (
    <section
      ref={sectionRef}
      className={`catshow container ${visible ? "show" : ""}`}
    >
      <div className="catshow-head">
        <span className="catshow-eyebrow">EXPLORE OUR COLLECTIONS</span>
        <h2>Find Your Style</h2>
        <p>Discover fashion made for every moment.</p>
      </div>

      <div className="catshow-row">
        {categories.map((category, index) => {
          const image = imageFor(category);

          return (
            <Link
              key={category._id || category.slug}
              to={`/category/${category.slug}`}
              className="catshow-card"
              style={{ "--i": index }}
            >
              {image ? (
                <img
                  src={image}
                  alt={category.name}
                  loading="lazy"
                />
              ) : (
                <div className="catshow-placeholder">
                  {category.name}
                </div>
              )}

              <div className="catshow-overlay">
                <span>EXPLORE</span>
                <h3>{category.name}</h3>
                <span className="catshow-arrow">↗</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
