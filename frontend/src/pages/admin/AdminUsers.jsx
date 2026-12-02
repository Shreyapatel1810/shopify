import { useEffect, useMemo, useState } from "react";
import API_URL from "../../utils/api";
import { pageList } from "../../utils/pageList";
import "./ProductList.css";
import "./AdminTables.css";

const PAGE_SIZE = 10;

const fmt = (n) =>
  Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetch(`${API_URL}/auth/users`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
      },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setUsers(d.users);
        else setError(d.message || "Could not load users");
      })
      .catch(() => setError("Server connection failed"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q)
    );
  }, [users, search]);

  const verified = users.filter((u) => u.isVerified).length;

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);
  const goTo = (n) => setPage(Math.min(Math.max(1, n), pages));

  return (
    <>
      <div className="pl-toolbar">
        <div className="pl-search">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path
              d="M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16zM21 21l-4.3-4.3"
              fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
            />
          </svg>
          <input
            type="search"
            placeholder="Search name or email"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <p className="tb-summary">
          {users.length} {users.length === 1 ? "user" : "users"} · {verified} verified
        </p>
      </div>

      <div className="pl-card">
        <div className="admin-table-wrap pl-wrap">
          <table className="admin-table pl-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Status</th>
                <th>Orders</th>
                <th>Total spent</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((u) => (
                <tr key={u._id}>
                  <td>
                    <div className="od-customer">
                      <span className="av">{u.name?.trim().charAt(0).toUpperCase()}</span>
                      <strong>{u.name}</strong>
                    </div>
                  </td>
                  <td className="od-muted">{u.email}</td>
                  <td>
                    <span className={`badge ${u.isVerified ? "badge-ok" : "badge-warn"}`}>
                      {u.isVerified ? "Verified" : "Unverified"}
                    </span>
                  </td>
                  <td>{u.orders}</td>
                  <td className="pl-price">₹{fmt(u.spent)}</td>
                  <td className="od-muted">
                    {u.createdAt
                      ? new Date(u.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric", month: "short", year: "numeric",
                        })
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {loading && <p className="admin-empty">Loading users...</p>}
          {!loading && error && <p className="admin-empty">{error}</p>}
          {!loading && !error && filtered.length === 0 && (
            <p className="admin-empty">No users found.</p>
          )}
        </div>

        {filtered.length > 0 && (
          <div className="pl-foot">
            <span>
              Showing {start + 1}-{Math.min(start + PAGE_SIZE, filtered.length)} of{" "}
              {filtered.length} users
            </span>

            {pages > 1 && (
              <nav className="pl-pages" aria-label="Pagination">
                <button type="button" disabled={current <= 1} onClick={() => goTo(current - 1)}>←</button>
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
                <button type="button" disabled={current >= pages} onClick={() => goTo(current + 1)}>→</button>
              </nav>
            )}
          </div>
        )}
      </div>
    </>
  );
}