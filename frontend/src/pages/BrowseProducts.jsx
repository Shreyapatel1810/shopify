import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import "./BrowseProducts.css";
import API_URL from "../utils/api";
import useCategories from "../utils/useCategories";
import Item from "../components/Item/Item";
import { ADULT_SIZES, KID_SIZES, isKidSlug } from "../utils/sizes";


const LIMIT = 12;
const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
];

const listOf = (v) => (v ? v.split(",").filter(Boolean) : []);

export default function BrowseProducts() {
  const [params, setParams] = useSearchParams();
  const { categories } = useCategories();

  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false); // mobile filter drawer

  const search = params.get("search") || "";
  const cats = listOf(params.get("category"));
  const sizes = listOf(params.get("size"));
  const minRating = params.get("minRating") || "";
  const inStock = params.get("inStock") === "true";
  const sort = params.get("sort") || "newest";
  const page = Math.max(1, parseInt(params.get("page")) || 1);

  const showAdult = !cats.length || cats.some((c) => !isKidSlug(c));
const showKid = !cats.length || cats.some((c) => isKidSlug(c));
const SIZES = [...(showAdult ? ADULT_SIZES : []), ...(showKid ? KID_SIZES : [])];

  // price boxes apply on button / Enter, not on every key
  const [minP, setMinP] = useState(params.get("minPrice") || "");
  const [maxP, setMaxP] = useState(params.get("maxPrice") || "");
  useEffect(() => {
    setMinP(params.get("minPrice") || "");
    setMaxP(params.get("maxPrice") || "");
  }, [params]);

  // change one or more params; going to page 1 unless page itself changes
  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => {
      if (v === "" || v === null || v === false || (Array.isArray(v) && !v.length)) next.delete(k);
      else next.set(k, Array.isArray(v) ? v.join(",") : String(v));
    });
    if (!("page" in changes)) next.delete("page");
    setParams(next);
  };

  const toggleIn = (list, value) =>
    list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

  const applyPrice = (e) => {
    e?.preventDefault();
    update({ minPrice: minP, maxPrice: maxP });
  };

  const clearAll = () => setParams(new URLSearchParams());

  // fetch
  useEffect(() => {
    const ctrl = new AbortController();
    const q = new URLSearchParams(params);
    q.delete("collection");
    q.set("page", page);
    q.set("limit", LIMIT);
    if (!q.get("sort")) q.set("sort", "newest");

    setLoading(true);
    fetch(`${API_URL}/products?${q.toString()}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setProducts(d.products);
          setTotal(d.total);
          setPages(d.pages || 1);
        }
      })
      .catch(() => {})
      .finally(() => !ctrl.signal.aborted && setLoading(false));

    return () => ctrl.abort();
  }, [params, page]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [page]);

  // active filter chips
  const chips = [
    ...(search ? [{ label: `"${search}"`, clear: () => update({ search: "" }) }] : []),
    ...cats.map((c) => ({ label: c, clear: () => update({ category: cats.filter((x) => x !== c) }) })),
    ...sizes.map((s) => ({ label: `Size ${s}`, clear: () => update({ size: sizes.filter((x) => x !== s) }) })),
    ...(params.get("minPrice") || params.get("maxPrice")
      ? [{
          label: `₹${params.get("minPrice") || 0} - ${params.get("maxPrice") ? "₹" + params.get("maxPrice") : "any"}`,
          clear: () => update({ minPrice: "", maxPrice: "" }),
        }]
      : []),
    ...(minRating ? [{ label: `${minRating}★ & up`, clear: () => update({ minRating: "" }) }] : []),
    ...(inStock ? [{ label: "In stock", clear: () => update({ inStock: "" }) }] : []),
  ];

  const filters = (
    <>
      <div className="bp-group">
        <h4>Category</h4>
        {categories.map((c) => (
          <label key={c.slug} className="bp-check">
            <input
              type="checkbox"
              checked={cats.includes(c.slug)}
              onChange={() => update({ category: toggleIn(cats, c.slug) })}
            />
            <span>{c.name}</span>
          </label>
        ))}
      </div>

      <div className="bp-group">
        <h4>Price</h4>
        <form className="bp-price" onSubmit={applyPrice}>
          <input type="number" min="0" placeholder="Min" value={minP} onChange={(e) => setMinP(e.target.value)} />
          <span>to</span>
          <input type="number" min="0" placeholder="Max" value={maxP} onChange={(e) => setMaxP(e.target.value)} />
          <button type="submit">Go</button>
        </form>
      </div>

      <div className="bp-group">
        <h4>Size</h4>
        <div className="bp-sizes">
          {SIZES.map((s) => (
            <button
              key={s}
              type="button"
              className={sizes.includes(s) ? "on" : ""}
              onClick={() => update({ size: toggleIn(sizes, s) })}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="bp-group">
        <h4>Rating</h4>
        {[4, 3, 2].map((r) => (
          <label key={r} className="bp-check">
            <input
              type="radio"
              name="rating"
              checked={minRating === String(r)}
              onChange={() => update({ minRating: r })}
            />
            <span>{r}★ & up</span>
          </label>
        ))}
      </div>

      <label className="bp-check bp-stock">
        <input type="checkbox" checked={inStock} onChange={(e) => update({ inStock: e.target.checked })} />
        <span>In stock only</span>
      </label>
    </>
  );

  return (
    <div className="bp container">
      <div className="bp-top">
        <div>
          <h1>{search ? `Results for "${search}"` : "All products"}</h1>
          <p>{loading ? "Loading..." : `${total} product${total === 1 ? "" : "s"}`}</p>
        </div>

        <div className="bp-tools">
          <button type="button" className="bp-filter-btn" onClick={() => setOpen(true)}>
            Filters{chips.length ? ` (${chips.length})` : ""}
          </button>
          <select value={sort} onChange={(e) => update({ sort: e.target.value })} aria-label="Sort">
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="bp-chips">
          {chips.map((c, i) => (
            <button key={i} type="button" onClick={c.clear}>
              {c.label} <span aria-hidden="true">×</span>
            </button>
          ))}
          <button type="button" className="bp-clear" onClick={clearAll}>Clear all</button>
        </div>
      )}

      <div className="bp-layout">
        <aside className="bp-side">{filters}</aside>

        <section>
          {!loading && products.length === 0 ? (
            <div className="bp-empty">
              <h3>No products found</h3>
              <p>Try removing some filters or searching something else.</p>
              <button type="button" className="btn btn-primary" onClick={clearAll}>Clear filters</button>
            </div>
          ) : (
            <div className={`product-grid ${loading ? "bp-loading" : ""}`}>
              {products.map((p, i) => (
                <Item key={p._id} {...p} style={{ "--i": i % 8 }} />
              ))}
            </div>
          )}

          {pages > 1 && (
            <nav className="bp-pages" aria-label="Pagination">
              <button type="button" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>←</button>
              {Array.from({ length: pages }, (_, i) => i + 1)
                .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
                .map((n, idx, arr) => (
                  <span key={n}>
                    {idx > 0 && n - arr[idx - 1] > 1 && <em>…</em>}
                    <button
                      type="button"
                      className={n === page ? "on" : ""}
                      onClick={() => update({ page: n })}
                    >
                      {n}
                    </button>
                  </span>
                ))}
              <button type="button" disabled={page >= pages} onClick={() => update({ page: page + 1 })}>→</button>
            </nav>
          )}
        </section>
      </div>

      {/* mobile drawer */}
      <div className={`bp-overlay ${open ? "open" : ""}`} onClick={() => setOpen(false)} />
      <div className={`bp-drawer ${open ? "open" : ""}`}>
        <div className="bp-drawer-head">
          <strong>Filters</strong>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close">×</button>
        </div>
        <div className="bp-drawer-body">{filters}</div>
        <button type="button" className="btn btn-primary bp-drawer-done" onClick={() => setOpen(false)}>
          Show {total} products
        </button>
      </div>
    </div>
  );
}