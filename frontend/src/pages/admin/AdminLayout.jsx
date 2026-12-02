import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import useAdminSocket from "../../hooks/useAdminSocket";
import "./admin.css";

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const NAV = [
  { to: "/admin", label: "Dashboard", end: true, d: "M4 13h6V4H4v9zM14 20h6V11h-6v9zM14 8h6V4h-6v4zM4 20h6v-4H4v4z" },
  { to: "/admin/products", label: "Products", d: "M6 7h12l1 13H5L6 7zM9 7a3 3 0 0 1 6 0" },
  { to: "/admin/stock", label: "Stock Management", d: "M4 7l8-4 8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10" },
  { to: "/admin/categories", label: "Categories", d: "M4 4h7v7H4V4zM13 4h7v7h-7V4zM4 13h7v7H4v-7zM13 13h7v7h-7v-7z" },
  { to: "/admin/orders", label: "Orders", d: "M5 4h14v16l-3-2-2 2-2-2-2 2-2-2-3 2V4zM9 9h6M9 13h6" },
  { to: "/admin/coupons", label: "Coupons", d: "M4 8a2 2 0 0 0 0 4v4h16v-4a2 2 0 0 1 0-4V4H4v4zM12 4v16" },
  { to: "/admin/payments", label: "Settings", d: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2-1.2L14 3h-4l-.6 2.6a7 7 0 0 0-2 1.2l-2.3-.9-2 3.4 2 1.5a7 7 0 0 0 0 2.4l-2 1.5 2 3.4 2.3-.9a7 7 0 0 0 2 1.2L10 21h4l.6-2.6a7 7 0 0 0 2-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z" },
  { to: "/admin/users", label: "Users", d: "M16 20v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM20 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" },
];

const getTitle = (path) => {
  if (path === "/admin") return "Dashboard";
  if (path.startsWith("/admin/products")) return "Products";
  if (path.startsWith("/admin/categories")) return "Categories";
  if (path.startsWith("/admin/orders")) return "Orders";
  if (path.startsWith("/admin/users")) return "Users";
  if (path.startsWith("/admin/edit")) return "Edit Product";
  if (path.startsWith("/admin/add")) return "Add Product";
  if (path.startsWith("/admin/coupons")) return "Coupons";
  if (path.startsWith("/admin/stock")) return "Stock Management";
  if (path.startsWith("/admin/payments")) return "Settings";
  return "Admin";
};

const today = new Date().toLocaleDateString("en-IN", {
  weekday: "long", day: "numeric", month: "long", year: "numeric",
});

const AdminLayout = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { notifications, clear } = useAdminSocket();

  const [open, setOpen] = useState(false);          // notifications
  const [drawer, setDrawer] = useState(false);      // mobile sidebar
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem("adminCollapsed") === "1"
  );
  const bellRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("adminCollapsed", collapsed ? "1" : "0");
  }, [collapsed]);

  // close the mobile drawer when the page changes
  useEffect(() => setDrawer(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e) => e.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawer]);

  const logout = () => {
    localStorage.removeItem("adminToken");
    navigate("/admin/login");
  };

  return (
    <div className={`admin ${collapsed ? "is-collapsed" : ""}`}>
      <div className={`admin-overlay ${drawer ? "open" : ""}`} onClick={() => setDrawer(false)} />

      <aside className={`admin-sidebar ${drawer ? "open" : ""}`}>
        <div className="admin-brand">
          <span className="admin-brand-mark">
            <Icon d="M6 7h12l1 13H5L6 7zM9 7a3 3 0 0 1 6 0" />
          </span>
          <h2>Admin Panel</h2>
        </div>

        <nav className="admin-nav" aria-label="Admin">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} title={n.label}>
              <Icon d={n.d} />
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-foot">
          <Link to="/" target="_blank" title="View store">
            <Icon d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
            <span>View store</span>
          </Link>
          <button
            type="button"
            className="admin-collapse"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? "Expand menu" : "Collapse menu"}
          >
            <Icon d={collapsed ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"} />
            <span>Collapse</span>
          </button>
        </div>
      </aside>

      <div className="admin-body">
        <header className="admin-header">
          <div className="admin-header-left">
            <button type="button" className="admin-burger" aria-label="Open menu" onClick={() => setDrawer(true)}>
              <Icon d="M4 7h16M4 12h16M4 17h16" />
            </button>
            <div>
              <h3 className="admin-header-title">{getTitle(pathname)}</h3>
              <span className="admin-header-date">{today}</span>
            </div>
          </div>

          <div className="admin-header-right">
            <div className="admin-bell" ref={bellRef}>
              <button
                type="button"
                aria-label={`Notifications, ${notifications.length} new`}
                onClick={() => setOpen((o) => !o)}
              >
                <Icon d="M6 9a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9zM10 19a2 2 0 0 0 4 0" />
                {notifications.length > 0 && (
                  <span className="admin-bell-count">{notifications.length}</span>
                )}
              </button>

              {open && (
                <div className="admin-bell-menu">
                  <div className="admin-bell-head">Notifications</div>
                  {notifications.length === 0 ? (
                    <p className="admin-bell-empty">You're all caught up</p>
                  ) : (
                    <>
                      {notifications.map((n) => (
                        <p key={n.id}>{n.text}</p>
                      ))}
                      <button type="button" onClick={clear}>Clear all</button>
                    </>
                  )}
                </div>
              )}
            </div>

            <span className="admin-header-divider" />

            <div className="admin-header-user">
              <span className="admin-avatar">A</span>
              <span className="admin-user-text">
                <strong>Admin</strong>
                <small>Administrator</small>
              </span>
            </div>

            <button type="button" className="admin-header-logout" onClick={logout}>
              <Icon d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M16 8l4 4-4 4M20 12H9" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;