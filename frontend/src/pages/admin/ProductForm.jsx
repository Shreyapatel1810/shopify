import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { API, authHeader } from "../../utils/api";
import { getImages, toSrc } from "../../utils/imageUtils";
import useCategories from "../../utils/useCategories";
import { sizesFor, isKidSlug } from "../../utils/sizes";
import "./ProductForm.css";

const MAX_IMAGES = 5;
const empty = { name: "", category: "", price: "", stock: "", description: "" };

const fileKey = (f) => `${f.name}-${f.size}-${f.lastModified}`;

const ProductForm = ({ onSaved, onCancel }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(empty);
  const [sizes, setSizes] = useState([]);
  const [loading, setLoading] = useState(false);
  const { categories } = useCategories();

  const [existing, setExisting] = useState([]);
  const [removed, setRemoved] = useState([]);
  const [newItems, setNewItems] = useState([]);
  const inputRef = useRef(null);

  const totalImages = existing.length + newItems.length;
  const hasSizes = sizes.length > 0;

  // sizes depend on the selected category (men/women: S-XXL, kid: age sizes)
  const SIZE_OPTIONS = sizesFor(form.category);

  const newItemsRef = useRef(newItems);
  useEffect(() => {
    newItemsRef.current = newItems;
  }, [newItems]);
  useEffect(() => {
    return () => newItemsRef.current.forEach((i) => URL.revokeObjectURL(i.url));
  }, []);

  useEffect(() => {
    if (!id) return;
    fetch(`${API}/products/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          const p = d.product;
          setForm({
            name: p.name ?? "",
            category: p.category ?? "",
            price: p.price ?? "",
            stock: p.stock ?? "",
            description: p.description ?? "",
          });
          setSizes(
            (p.sizes || []).map((s) => ({
              size: s.size,
              price: s.price ?? "",
              stock: s.stock ?? "",
            }))
          );
          setNewItems([]);
          setRemoved([]);
          setExisting(getImages(p));
        } else {
          toast.error(d.message || "Product not found");
        }
      })
      .catch(() => toast.error("Server connection failed"));
  }, [id]);

  useEffect(() => {
    if (!id && categories.length && !form.category) {
      setForm((f) => ({ ...f, category: categories[0].slug }));
    }
  }, [categories, id, form.category]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    // adult <-> kid use different sizes, so clear the old size rows
    if (name === "category" && sizes.length && isKidSlug(value) !== isKidSlug(form.category)) {
      setSizes([]);
      toast("Sizes cleared: this category uses different sizes");
    }
    setForm({ ...form, [name]: value });
  };

  // ---------- sizes ----------
  const addSizeRow = () => {
    const used = sizes.map((s) => s.size);
    const next = SIZE_OPTIONS.find((s) => !used.includes(s));
    if (next) setSizes((prev) => [...prev, { size: next, price: "", stock: "" }]);
  };

  const removeSizeRow = (i) =>
    setSizes((prev) => prev.filter((_, idx) => idx !== i));

  const updateSizeRow = (i, field, value) =>
    setSizes((prev) =>
      prev.map((row, idx) => (idx === i ? { ...row, [field]: value } : row))
    );

  // ---------- images ----------
  const handleImages = (e) => {
    const picked = Array.from(e.target.files);
    e.target.value = "";
    if (picked.length === 0) return;

    const seen = new Set(newItems.map((i) => fileKey(i.file)));
    const fresh = picked.filter((f) => !seen.has(fileKey(f)));

    const slots = MAX_IMAGES - totalImages;
    if (slots <= 0) {
      return toast.error(`You can add up to ${MAX_IMAGES} images only`);
    }

    const allowed = fresh.slice(0, slots);
    if (fresh.length > slots) {
      toast.error(`Only ${MAX_IMAGES} images allowed. Extra images were skipped`);
    }

    setNewItems((prev) => [
      ...prev,
      ...allowed.map((file) => ({ file, url: URL.createObjectURL(file) })),
    ]);
  };

  const removeExisting = (url) => {
    setExisting((prev) => prev.filter((u) => u !== url));
    setRemoved((prev) => [...prev, url]);
  };

  const removeNew = (url) => {
    URL.revokeObjectURL(url);
    setNewItems((prev) => prev.filter((i) => i.url !== url));
  };

  const clearNew = () => {
    newItemsRef.current.forEach((i) => URL.revokeObjectURL(i.url));
    setNewItems([]);
  };

  // ---------- submit ----------
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) return toast.error("Please enter the product name");
    if (!form.category) return toast.error("Please select a category");

    if (hasSizes) {
      for (const s of sizes) {
        if (s.price === "" || Number(s.price) <= 0) {
          return toast.error(`Enter a valid price for size ${s.size}`);
        }
        if (s.stock === "" || Number(s.stock) < 0) {
          return toast.error(`Enter stock for size ${s.size}`);
        }
      }
    } else {
      if (!form.price || Number(form.price) <= 0) return toast.error("Please enter a valid price");
      if (form.stock === "" || Number(form.stock) < 0) return toast.error("Please enter stock");
    }

    if (totalImages === 0) return toast.error("Please select at least one image");
    if (totalImages > MAX_IMAGES) return toast.error(`Maximum ${MAX_IMAGES} images allowed`);

    setLoading(true);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));

    // Sizes are always sent (even empty) so removing all sizes works on edit.
    const cleanSizes = sizes.map((s) => ({
      size: s.size,
      price: Number(s.price),
      stock: Number(s.stock),
    }));
    fd.append("sizes", JSON.stringify(cleanSizes));

    if (hasSizes) {
      // Server recalculates these too; sent so required fields are never empty.
      fd.set("price", Math.min(...cleanSizes.map((s) => s.price)));
      fd.set("stock", cleanSizes.reduce((sum, s) => sum + s.stock, 0));
    }

    newItems.forEach((i) => fd.append("images", i.file));
    if (id) fd.append("removedImages", JSON.stringify(removed));

    try {
      const res = await fetch(`${API}/products${id ? `/${id}` : ""}`, {
        method: id ? "PUT" : "POST",
        headers: authHeader(),
        body: fd,
      });
      const data = await res.json();

      if (data.success) {
        if (id) {
          toast.success("Product updated");
          navigate("/admin/products");
        } else {
          toast.success("Product added successfully");
          if (onSaved) {
            onSaved();
          } else {
            setForm({ ...empty, category: categories[0]?.slug || "" });
            setSizes([]);
            clearNew();
            setExisting([]);
            setRemoved([]);
          }
        }
      } else {
        toast.error(data.message || "Something went wrong");
      }
    } catch {
      toast.error("Server error");
    } finally {
      setLoading(false);
    }
  };

  const removeBtnStyle = {
    position: "absolute",
    top: 2,
    right: 2,
    cursor: "pointer",
    lineHeight: 1,
  };

  return (
    <>
      <h1>{id ? "Edit Product" : "Add Product"}</h1>

      <form className="admin-form" onSubmit={handleSubmit} noValidate>
        <label>Product name*</label>
        <input name="name" value={form.name} onChange={handleChange} />

        <label>Category*</label>
        <select name="category" value={form.category} onChange={handleChange}>
          {categories.length === 0 && <option value="">Loading...</option>}
          {categories.map((c) => (
            <option key={c._id} value={c.slug}>{c.name}</option>
          ))}
        </select>

        {/* Size-wise price & stock */}
        <label>Size-wise price & stock (optional)</label>
        <div className="size-section">
          {sizes.map((row, i) => (
            <div key={row.size} className="size-row">
              <select
                value={row.size}
                onChange={(e) => updateSizeRow(i, "size", e.target.value)}
              >
                {/* keep the row's current size in the list so old products still edit fine */}
                {[...new Set([...SIZE_OPTIONS, row.size])].map((s) => (
                  <option
                    key={s}
                    value={s}
                    disabled={sizes.some((r, idx) => idx !== i && r.size === s)}
                  >
                    {s}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="0"
                placeholder="Price"
                value={row.price}
                onChange={(e) => updateSizeRow(i, "price", e.target.value)}
              />
              <input
                type="number"
                min="0"
                placeholder="Stock"
                value={row.stock}
                onChange={(e) => updateSizeRow(i, "stock", e.target.value)}
              />
              <button type="button" className="size-remove" onClick={() => removeSizeRow(i)}>
                ✕
              </button>
            </div>
          ))}
          {sizes.length < SIZE_OPTIONS.length && (
            <button type="button" className="size-add" onClick={addSizeRow}>
              + Add size
            </button>
          )}
        </div>

        {/* Main price/stock only when no sizes are used */}
        {!hasSizes && (
          <div className="row">
            <div>
              <label>Price*</label>
              <input name="price" type="number" min="0" value={form.price} onChange={handleChange} />
            </div>
            <div>
              <label>Stock*</label>
              <input
                type="number"
                min="0"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
              />
            </div>
          </div>
        )}
        {hasSizes && (
          <small>
            Price shown as "From ₹{Math.min(...sizes.map((s) => Number(s.price) || Infinity)) || "-"}",
            total stock = {sizes.reduce((sum, s) => sum + (Number(s.stock) || 0), 0)}
          </small>
        )}

        <label>Description</label>
        <textarea
          name="description"
          rows={4}
          value={form.description}
          onChange={handleChange}
        />

        <label>
          Images* ({totalImages}/{MAX_IMAGES})
        </label>
        <div className="preview-row">
          {existing.map((src) => (
            <div key={src} style={{ position: "relative", display: "inline-block" }}>
              <img src={toSrc(src)} alt="saved" className="preview" />
              <button
                type="button"
                className="img-remove"
                aria-label="Remove image"
                onClick={() => removeExisting(src)}
                style={removeBtnStyle}
              >
                ✕
              </button>
            </div>
          ))}

          {newItems.map((item, i) => (
            <div key={item.url} style={{ position: "relative", display: "inline-block" }}>
              <img src={item.url} alt={`new ${i + 1}`} className="preview" />
              <button
                type="button"
                aria-label="Remove image"
                onClick={() => removeNew(item.url)}
                style={removeBtnStyle}
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleImages}
          disabled={totalImages >= MAX_IMAGES}
        />
        {totalImages >= MAX_IMAGES && (
          <small>Maximum {MAX_IMAGES} images reached. Remove one to add another.</small>
        )}

        <div className="form-actions">
          <button type="submit" disabled={loading}>
            {loading ? "Saving..." : id ? "Update Product" : "Add Product"}
          </button>
          {onCancel && (
            <button type="button" className="admin-form-cancel" onClick={onCancel}>Cancel</button>
          )}
        </div>
      </form>
    </>
  );
};

export default ProductForm;