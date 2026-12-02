import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { API, authHeader } from "../../utils/api";
import { getThumb, getImages } from "../../utils/imageUtils";
import ProductForm from "./ProductForm";
import ConfirmModal from "./ConfirmModal";
import "./ProductList.css";

const PAGE_SIZE = 10;
const LOW_STOCK = 5;

const fmt = (n) => Number(n || 0).toLocaleString("en-IN");
const cap = (s) => String(s || "").replace(/^./, (c) => c.toUpperCase());

const pageList = (current, total) => {
  const set = new Set([1, total, current - 1, current, current + 1]);
  const nums = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
};

const stockInfo = (stock) => {
  const s = Number(stock);
  if (s <= 0) return { cls: "out", text: "Out of stock" };
  if (s <= LOW_STOCK) return { cls: "low", text: `Only ${s} left` };
  return { cls: "ok", text: `${fmt(s)} in stock` };
};


const availableOf = (item) =>
  Math.max(0, Number(item.stock || 0) - Number(item.reservedStock || 0));

const ProductList = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const load = () =>
    fetch(`${API}/products`)
      .then((r) => r.json())
      .then((d) => d.success && setProducts(d.products))
      .catch(() => toast.error("Could not load products"))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
    window.addEventListener("admin:refresh", load);
    return () => window.removeEventListener("admin:refresh", load);
  }, []);

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`${API}/products/${id}`, {
        method: "DELETE",
        headers: authHeader(),
      });
      const data = await res.json();
      if (!data.success) return toast.error(data.message || "Delete failed");
      toast.success("Product deleted");
      load();
    } catch {
      toast.error("Server error");
    } finally {
      setDeleteId(null);
    }
  };

  const handleSaved = () => {
    setShowForm(false);
    load();
  };

  const categories = useMemo(
    () => ["All", ...new Set(products.map((p) => p.category))],
    [products]
  );

  const countOf = (cat) =>
    cat === "All" ? products.length : products.filter((p) => p.category === cat).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        (category === "All" || p.category === category) &&
        (!q || p.name.toLowerCase().includes(q))
    );
  }, [products, search, category]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages); 
  const start = (current - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);

  const goTo = (n) => setPage(Math.min(Math.max(1, n), pages));

  return (
    <>
      {/* toolbar */}
      <div className="pl-toolbar">
        <div className="pl-search">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path
              d="M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16zM21 21l-4.3-4.3"
              fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
            />
          </svg>
          <input
            placeholder="Search products"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        <select
          className="pl-select"
          value={category}
          onChange={(e) => { setCategory(e.target.value); setPage(1); }}
          aria-label="Filter by category"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {cap(c)} ({countOf(c)})
            </option>
          ))}
        </select>

        <button
          type="button"
          className="admin-btn admin-btn-edit pl-add"
          onClick={() => setShowForm(true)}
        >
          + Add product
        </button>
      </div>

      {/* table */}
      <div className="pl-card">
        <div className="admin-table-wrap pl-wrap">
          <table className="admin-table pl-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th className="pl-th-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => {
                const thumb = getThumb(p);
                const extra = getImages(p).length - 1;
                const hasSizes = p.sizes?.length > 0;
                const st = stockInfo(availableOf(p));
                return (
                  <tr key={p._id}>
                    <td>
                      <div className="pl-product">
                        <div className="pl-thumb">
                          {thumb ? <img src={thumb} alt={p.name} /> : <span>📦</span>}
                          {extra > 0 && <em>+{extra}</em>}
                        </div>
                        <strong>{p.name}</strong>
                      </div>
                    </td>
                    <td>
                      <span className="pl-tag">{cap(p.category)}</span>
                    </td>
                    <td className="pl-price">
                      {hasSizes ? (
                        <>
                          <div>From ₹{fmt(p.price)}</div>
                          <div className="pl-sizes">
                            {p.sizes.map((s) => (
                              <span key={s.size} className="pl-size-chip">
                                {s.size} ₹{fmt(s.price)}
                              </span>
                            ))}
                          </div>
                        </>
                      ) : (
                        <>₹{fmt(p.price)}</>
                      )}
                    </td>
                    <td>
                      <span className={`pl-stock pl-stock-${st.cls}`}>{st.text}</span>
                      {hasSizes && (
                        <div className="pl-sizes">
                          {p.sizes.map((s) => {
                            const a = availableOf(s);
                            const cls = a <= 0 ? "out" : a <= LOW_STOCK ? "low" : "ok";
                            return (
                              <span key={s.size} className={`pl-size-chip pl-chip-${cls}`}>
                                {s.size}: {a}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="pl-actions">
                        <Link
                          to={`/admin/edit/${p._id}`}
                          className="pl-icon-btn"
                          title="Edit"
                          aria-label={`Edit ${p.name}`}
                        >
                          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                            <path
                              d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"
                              fill="none" stroke="currentColor" strokeWidth="1.8"
                              strokeLinecap="round" strokeLinejoin="round"
                            />
                          </svg>
                        </Link>
                        <button
                          type="button"
                          className="pl-icon-btn pl-icon-del"
                          title="Delete"
                          aria-label={`Delete ${p.name}`}
                          onClick={() => setDeleteId(p._id)}
                        >
                          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                            <path
                              d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3"
                              fill="none" stroke="currentColor" strokeWidth="1.8"
                              strokeLinecap="round" strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {loading && <p className="admin-empty">Loading products...</p>}
          {!loading && filtered.length === 0 && (
            <p className="admin-empty">No products found.</p>
          )}
        </div>

        {/* footer */}
        {filtered.length > 0 && (
          <div className="pl-foot">
            <span>
              Showing {start + 1}-{Math.min(start + PAGE_SIZE, filtered.length)} of{" "}
              {filtered.length} products
            </span>

            {pages > 1 && (
              <nav className="pl-pages" aria-label="Pagination">
                <button type="button" disabled={current <= 1} onClick={() => goTo(current - 1)}>
                  ←
                </button>
                {pageList(current, pages).map((n, i) =>
                  n === "…" ? (
                    <span key={`gap${i}`}>…</span>
                  ) : (
                    <button
                      key={n}
                      type="button"
                      className={n === current ? "active" : ""}
                      onClick={() => goTo(n)}
                    >
                      {n}
                    </button>
                  )
                )}
                <button type="button" disabled={current >= pages} onClick={() => goTo(current + 1)}>
                  →
                </button>
              </nav>
            )}
          </div>
        )}
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal-close"
              aria-label="Close"
              onClick={() => setShowForm(false)}
            >
              ×
            </button>
            <ProductForm onSaved={handleSaved} onCancel={() => setShowForm(false)} />
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteId}
        title="Delete product?"
        message="This product will be removed from your store."
        onConfirm={() => handleDelete(deleteId)}
        onCancel={() => setDeleteId(null)}
      />
    </>
  );
};

export default ProductList;