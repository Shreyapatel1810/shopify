
import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import API_URL, { authHeader } from "../../utils/api";
import useCategories from "../../utils/useCategories";
import ConfirmModal from "./ConfirmModal";
import "./ProductList.css";
import "./CategoryManager.css";

const slugify = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

const CategoryManager = () => {
  const { categories, reload } = useCategories();

  const [products, setProducts] = useState([]);

  const [name, setName] = useState("");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");

  const [show, setShow] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editImage, setEditImage] = useState(null);
  const [editPreview, setEditPreview] = useState("");

  const [deleteId, setDeleteId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Load products
  const loadProducts = useCallback(() => {
    fetch(`${API_URL}/products`)
      .then((r) => r.json())
      .then((d) => d.success && setProducts(d.products))
      .catch(() => { });
  }, []);

  useEffect(() => {
    loadProducts();

    window.addEventListener("admin:refresh", loadProducts);

    return () =>
      window.removeEventListener("admin:refresh", loadProducts);
  }, [loadProducts]);

  // Product counts
  const counts = useMemo(
    () =>
      products.reduce((acc, p) => {
        const key = String(p.category || "").toLowerCase();
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {}),
    [products]
  );

  // Close add modal
  const closeModal = () => {
    setShow(false);
    setName("");
    setImage(null);
    setPreview("");
  };

  // Add image preview
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be less than 2MB");
      return;
    }

    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  // Edit image preview
  const handleEditImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be less than 2MB");
      return;
    }

    setEditImage(file);
    setEditPreview(URL.createObjectURL(file));
  };

  // API request for JSON operations
  const request = async (url, method) => {
    try {
      const res = await fetch(`${API_URL}${url}`, {
        method,
        headers: { ...authHeader() },
      });

      const data = await res.json();

      if (!data.success) {
        toast.error(data.message || "Something went wrong");
        return false;
      }

      return true;
    } catch {
      toast.error("Server connection failed");
      return false;
    }
  };

  // ADD CATEGORY
  const handleAdd = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      return toast.error("Please enter a category name");
    }

    if (!image) {
      return toast.error("Please select a category image");
    }

    const formData = new FormData();

    formData.append("name", name);
    formData.append("image", image);

    setSaving(true);

    try {
      const res = await fetch(`${API_URL}/categories`, {
        method: "POST",
        headers: { ...authHeader() },
        body: formData,
      });

      const data = await res.json();

      if (!data.success) {
        toast.error(data.message || "Failed to add category");
        return;
      }

      toast.success("Category added successfully");

      closeModal();
      reload();
    } catch {
      toast.error("Server connection failed");
    } finally {
      setSaving(false);
    }
  };

  // EDIT CATEGORY
  const handleSave = async (id) => {
    if (!editName.trim()) {
      return toast.error("Please enter a category name");
    }

    const formData = new FormData();

    formData.append("name", editName);

    if (editImage) {
      formData.append("image", editImage);
    }

    setSaving(true);

    try {
      const res = await fetch(`${API_URL}/categories/${id}`, {
        method: "PUT",
        headers: { ...authHeader() },
        body: formData,
      });

      const data = await res.json();

      if (!data.success) {
        toast.error(data.message || "Failed to update category");
        return;
      }

      toast.success("Category updated successfully");

      setEditId(null);
      setEditName("");
      setEditImage(null);
      setEditPreview("");

      reload();
      loadProducts();
    } catch {
      toast.error("Server connection failed");
    } finally {
      setSaving(false);
    }
  };

  // DELETE CATEGORY
  const handleDelete = async (id) => {
    if (!id) return;

    try {
      if (await request(`/categories/${id}`, "DELETE")) {
        toast.success("Category deleted");
        reload();
      }
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <>
      <div className="pl-toolbar">
        <p className="cm-summary">
          {categories.length}{" "}
          {categories.length === 1 ? "category" : "categories"} ·{" "}
          {products.length} products
        </p>

        <button
          type="button"
          className="admin-btn admin-btn-edit pl-add"
          onClick={() => setShow(true)}
        >
          + Add category
        </button>
      </div>

      {/* CATEGORY TABLE */}
      <div className="pl-card">
        <div className="admin-table-wrap pl-wrap">
          <table className="admin-table pl-table">
            <thead>
              <tr>
                <th>Image</th>
                <th>Category</th>
                <th>Slug</th>
                <th>Products</th>
                <th className="pl-th-end">Actions</th>
              </tr>
            </thead>

            <tbody>
              {categories.map((c) => {
                const editing = editId === c._id;

                const used =
                  counts[String(c.slug || "").toLowerCase()] || 0;

                return (
                  <tr key={c._id}>
                    <td>
                      {editing ? (
                        <div className="cm-image-edit">
                          <img
                            src={editPreview || `${API_URL.replace("/api", "")}${c.image}`}
                            alt={c.name}
                          />

                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleEditImageChange}
                          />
                        </div>
                      ) : (
                        <img
                          className="cm-category-image"
                          src={`${API_URL.replace("/api", "")}${c.image}`}
                          alt={c.name}
                        />
                      )}
                    </td>

                    <td>
                      {editing ? (
                        <input
                          className="cm-edit-input"
                          autoFocus
                          value={editName}
                          onChange={(e) =>
                            setEditName(e.target.value)
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSave(c._id);
                            if (e.key === "Escape") setEditId(null);
                          }}
                        />
                      ) : (
                        <strong>{c.name}</strong>
                      )}
                    </td>

                    <td>
                      <code className="cm-slug">
                        {editing ? slugify(editName) || "-" : c.slug}
                      </code>
                    </td>

                    <td>
                      <span className="pl-tag">
                        {used} {used === 1 ? "product" : "products"}
                      </span>
                    </td>

                    <td>
                      <div className="pl-actions">
                        {editing ? (
                          <>
                            <button
                              type="button"
                              className="admin-btn admin-btn-edit cm-small"
                              disabled={saving}
                              onClick={() => handleSave(c._id)}
                            >
                              Save
                            </button>

                            <button
                              type="button"
                              className="admin-btn admin-btn-ghost cm-small"
                              onClick={() => {
                                setEditId(null);
                                setEditImage(null);
                                setEditPreview("");
                              }}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>

                            <button
                              type="button"
                              className="pl-icon-btn"
                              title="Edit"
                              aria-label={`Edit ${c.name}`}
                              onClick={() => {
                                setEditId(c._id);
                                setEditName(c.name);
                                setEditImage(null);
                                setEditPreview("");
                              }}
                            >
                              <svg
                                viewBox="0 0 24 24"
                                width="18"
                                height="18"
                                aria-hidden="true"
                              >
                                <path
                                  d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </button>

                            <button
                              type="button"
                              className="pl-icon-btn pl-icon-del"
                              title="Delete"
                              aria-label={`Delete ${c.name}`}
                              onClick={() => setDeleteId(c._id)}
                            >
                              <svg
                                viewBox="0 0 24 24"
                                width="18"
                                height="18"
                                aria-hidden="true"
                              >
                                <path
                                  d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </button>

                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {categories.length === 0 && (
            <p className="admin-empty">No categories yet.</p>
          )}
        </div>
      </div>

      {/* ADD CATEGORY MODAL */}
      {show && (
        <div className="modal-overlay" onClick={closeModal}>
          <div
            className="modal-box cm-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              onClick={closeModal}
            >
              ×
            </button>

            <h2>Add category</h2>

            <form
              className="admin-form"
              onSubmit={handleAdd}
              noValidate
            >
              <label>Category name*</label>

              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Accessories"
              />

              <small>
                Slug: <code className="cm-slug">{slugify(name) || "-"}</code>
              </small>

              <label>Category image*</label>

              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
              />

              {preview && (
                <div className="cm-preview">
                  <img src={preview} alt="Category preview" />
                </div>
              )}

              <div className="admin-actions" style={{ marginTop: 12 }}>
                <button type="submit" disabled={saving}>
                  {saving ? "Adding..." : "Add category"}
                </button>

                <button
                  type="button"
                  className="admin-form-cancel"
                  onClick={closeModal}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteId}
        title="Delete category?"
        message="This category will be removed. Products using it must be moved first."
        onConfirm={() => handleDelete(deleteId)}
        onCancel={() => setDeleteId(null)}
      />
    </>
  );
};

export default CategoryManager;
