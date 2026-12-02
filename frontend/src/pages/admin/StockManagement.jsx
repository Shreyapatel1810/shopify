import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import API_URL from "../../utils/api";
import { toSrc } from "../../utils/imageUtils";
import "./StockManagement.css";

const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
});

const LOW = 5;
const keyOf = (id, size) => (size ? `${id}|${size}` : id);
const statusOf = (available) =>
  available === 0 ? "Out of Stock" : available <= LOW ? "Low Stock" : "In Stock";
const statusClass = (status) =>
  status === "In Stock"
    ? "stock-status-good"
    : status === "Low Stock"
    ? "stock-status-low"
    : "stock-status-out";

export default function StockManagement() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [stockValues, setStockValues] = useState({});
  const [savingKey, setSavingKey] = useState(null);
  const [open, setOpen] = useState({}); 

  const isOpen = (id) => open[id] == false;
  const toggle = (id) => setOpen((prev) => ({ ...prev, [id]: isOpen(id) }));

  const loadProducts = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/stock/admin/all`, { headers: authHeaders() });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Could not load stock");

      setProducts(data.products);

      const values = {};
      data.products.forEach((p) => {
        if (p.sizes?.length) {
          p.sizes.forEach((s) => (values[keyOf(p._id, s.size)] = String(s.stock)));
        } else {
          values[keyOf(p._id)] = String(p.stock);
        }
      });
      setStockValues(values);
    } catch (error) {
      toast.error(error.message || "Server connection failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const summary = useMemo(
    () =>
      products.reduce(
        (r, p) => {
          r.stock += p.stock;
          r.reserved += p.reservedStock;
          r.available += p.availableStock;
          if (p.sizes?.length) {
            p.sizes.forEach((s) => {
              if (s.availableStock <= LOW) r.lowStock += 1;
            });
          } else if (p.availableStock <= LOW) {
            r.lowStock += 1;
          }
          return r;
        },
        { stock: 0, reserved: 0, available: 0, lowStock: 0 }
      ),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    );
  }, [products, search]);


  const saveStock = async (product, size) => {
    const key = keyOf(product._id, size);
    const target = size ? product.sizes.find((s) => s.size === size) : product;
    const stock = Number(stockValues[key]);

    if (!Number.isSafeInteger(stock) || stock < 0) {
      return toast.error("Enter a valid stock quantity");
    }
    if (stock < target.reservedStock) {
      return toast.error(`Stock cannot be below reserved quantity ${target.reservedStock}`);
    }

    setSavingKey(key);
    try {
      const res = await fetch(`${API_URL}/stock/admin/${product._id}`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify(size ? { stock, size } : { stock }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Stock update failed");

      toast.success(data.message);
      await loadProducts();
    } catch (error) {
      toast.error(error.message || "Server connection failed");
    } finally {
      setSavingKey(null);
    }
  };

  const renderUpdate = (product) => {
    const key = keyOf(product._id);
    return (
      <div className="stock-update">
        <input
          type="number"
          min={product.reservedStock}
          step="1"
          value={stockValues[key] ?? ""}
          onChange={(e) => setStockValues((prev) => ({ ...prev, [key]: e.target.value }))}
        />
        <button type="button" disabled={savingKey === key} onClick={() => saveStock(product, null)}>
          {savingKey === key ? "Saving..." : "Save"}
        </button>
      </div>
    );
  };

  if (loading) return <p className="stock-loading">Loading inventory...</p>;

  return (
    <div className="stock-page">
      <div className="stock-heading">
        <div>
          <h1>Stock Management</h1>
          <p>Manage inventory and reserved stock</p>
        </div>
        <button type="button" className="stock-refresh" onClick={loadProducts}>
          Refresh
        </button>
      </div>

      <div className="stock-summary">
        <div className="stock-summary-card">
          <span>Total Stock</span>
          <strong>{summary.stock}</strong>
          <small>Physical units</small>
        </div>
        <div className="stock-summary-card">
          <span>Reserved Stock</span>
          <strong>{summary.reserved}</strong>
          <small>Allocated to orders</small>
        </div>
        <div className="stock-summary-card">
          <span>Available Stock</span>
          <strong>{summary.available}</strong>
          <small>Available to sell</small>
        </div>
        <div className="stock-summary-card stock-warning">
          <span>Low Stock</span>
          <strong>{summary.lowStock}</strong>
          <small>Items (or sizes) with 5 or fewer available</small>
        </div>
      </div>

      <div className="stock-table-card">
        <div className="stock-toolbar">
          <h2>Inventory ({products.length})</h2>
          <input
            type="search"
            placeholder="Search product or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="stock-table-wrap">
          <table className="stock-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Total Stock</th>
                <th>Reserved</th>
                <th>Available</th>
                <th>Update Stock</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredProducts.map((product) => {
                const sized = product.sizes?.length > 0;
                const status = statusOf(product.availableStock);

                return (
                  <Fragment key={product._id}>
                    <tr>
                      <td>
                        <div className="stock-product">
                          <img
                            src={toSrc(product.image?.[0] || product.image)}
                            alt={product.name}
                          />
                          <strong>{product.name}</strong>
                        </div>
                      </td>
                      <td>{product.category}</td>
                      <td>{product.stock}</td>
                      <td>
                        <span className="stock-reserved">{product.reservedStock}</span>
                      </td>
                      <td>
                        <strong>{product.availableStock}</strong>
                      </td>
                      <td>
                        {sized ? (
                          <button
                            type="button"
                            className="size-toggle"
                            onClick={() => toggle(product._id)}
                          >
                            {product.sizes.length} sizes {isOpen(product._id) ? "▴" : "▾"}
                          </button>
                        ) : (
                          renderUpdate(product)
                        )}
                      </td>
                      <td>
                        <span className={`stock-status ${statusClass(status)}`}>{status}</span>
                      </td>
                    </tr>

                    {sized && isOpen(product._id) && (
                      <tr className="stock-sizes-tr">
                        <td colSpan={7}>
                          <div className="stock-sizes">
                            {product.sizes.map((s) => {
                              const key = keyOf(product._id, s.size);
                              const sStatus = statusOf(s.availableStock);
                              const changed = String(s.stock) !== String(stockValues[key] ?? "");

                              return (
                                <div key={s.size} className={`size-card ${statusClass(sStatus)}`}>
                                  <div className="size-card-top">
                                    <span className="size-badge">{s.size}</span>
                                    <span className={`stock-status ${statusClass(sStatus)}`}>
                                      {sStatus}
                                    </span>
                                  </div>

                                  <div className="size-card-meta">
                                    <span>
                                      Reserved <b>{s.reservedStock}</b>
                                    </span>
                                    <span>
                                      Available <b>{s.availableStock}</b>
                                    </span>
                                  </div>

                                  <div className="size-card-edit">
                                    <input
                                      type="number"
                                      min={s.reservedStock}
                                      step="1"
                                      value={stockValues[key] ?? ""}
                                      onChange={(e) =>
                                        setStockValues((prev) => ({
                                          ...prev,
                                          [key]: e.target.value,
                                        }))
                                      }
                                    />
                                    <button
                                      type="button"
                                      disabled={!changed || savingKey === key}
                                      onClick={() => saveStock(product, s.size)}
                                    >
                                      {savingKey === key ? "..." : "Save"}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>

          {filteredProducts.length === 0 && <p className="stock-empty">No products found.</p>}
        </div>
      </div>
    </div>
  );
}