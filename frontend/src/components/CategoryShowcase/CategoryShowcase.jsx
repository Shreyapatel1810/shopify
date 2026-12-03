import { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./CategoryShowcase.css";
import { ShopContext } from "../../context/ShopContext";
import useCategories from "../../utils/useCategories";
import { getThumb, toSrc } from "../../utils/imageUtils";

export default function CategoryShowcase() {
    const { categories } = useCategories();
    const { all_product } = useContext(ShopContext);

    const sectionRef = useRef(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const el = sectionRef.current;
        if (!el) return;
        const io = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setVisible(true);
                    io.disconnect();
                }
            },
            { threshold: 0.15 }
        );
        io.observe(el);
        return () => io.disconnect();
    }, [categories.length]);

    if (!categories.length) return null;

    const imageFor = (c) => {
        const raw = Array.isArray(c.image) ? c.image[0] : c.image;

        // seeded defaults like "default-men.jpg" are not real files, so skip them
        if (raw && (raw.startsWith("/uploads/") || raw.startsWith("http"))) return toSrc(raw);
        const p = all_product.find((x) => x.category === c.slug);
        return p ? getThumb(p) : "";
    };

    return (
        <section
            ref={sectionRef}
            className={`catshow container ${visible ? "show" : ""}`}
        >
            <div className="catshow-head">
                <h2>Shop by category</h2>
                <span className="catshow-line" aria-hidden="true" />
                <p>Find what you are looking for</p>
            </div>

            <div className="catshow-row">
                {categories.map((c, i) => {
                    const img = imageFor(c);
                    return (
                        <Link
                            key={c._id || c.slug}
                            to={`/category/${c.slug}`}
                            className="catshow-item"
                            style={{ "--i": i }}
                        >
                            <span className="catshow-circle">
                                {img ? (
                                    <img src={img} alt={c.name} loading="lazy" />
                                ) : (
                                    <b>{c.name.charAt(0)}</b>
                                )}
                            </span>
                            <strong>{c.name}</strong>
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}