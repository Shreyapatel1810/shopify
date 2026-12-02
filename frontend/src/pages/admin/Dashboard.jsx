import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import API_URL from "../../utils/api";
import { toSrc } from "../../utils/imageUtils";
import "./Dashboard.css";

const LOW = 5;
const STATUS_COLOR = {
  Placed: "#6366f1",
  "In Progress": "#f59e0b",
  Shipped: "#0ea5e9",
  Delivered: "#22c55e",
  Cancelled: "#ef4444",
};
const statusLabel = (s) => (s === "Placed" ? "Confirmed" : s);

const money = (n) =>
  "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });

const dayKey = (d) => new Date(d).toLocaleDateString("en-CA"); // YYYY-MM-DD

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
});

// money that actually came in
const isRevenue = (o) => o.paymentStatus === "paid" && o.refundStatus !== "refunded";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export default function Dashboard() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState(7);

  const load = useCallback(async () => {
    try {
      const [o, p, u] = await Promise.all([
        fetch(`${API_URL}/orders/admin/all`, { headers: authHeaders() }).then((r) => r.json()),
        fetch(`${API_URL}/products`).then((r) => r.json()),
        fetch(`${API_URL}/auth/users`, { headers: authHeaders() }).then((r) => r.json()),
      ]);
      if (o.success) setOrders(o.orders);
      if (p.success) setProducts(p.products);
      if (u.success) setUsers(u.users);
    } catch {
      /* keep what we have */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener("admin:refresh", load);
    return () => window.removeEventListener("admin:refresh", load);
  }, [load]);

  /* ---------- numbers ---------- */
  const stats = useMemo(() => {
    const paid = orders.filter(isRevenue);
    const revenue = paid.reduce((s, o) => s + o.totalAmount, 0);

    const todayKey = dayKey(new Date());
    const today = orders.filter((o) => dayKey(o.createdAt) === todayKey).length;

    const live = orders.filter((o) => o.status !== "Cancelled");
    const avg = live.length ? live.reduce((s, o) => s + o.totalAmount, 0) / live.length : 0;

    // revenue: last 7 days vs the 7 before
    const now = Date.now();
    const DAY = 86400000;
    const inRange = (o, from, to) => {
      const t = new Date(o.createdAt).getTime();
      return t >= now - to * DAY && t < now - from * DAY;
    };
    const cur = paid.filter((o) => inRange(o, 0, 7)).reduce((s, o) => s + o.totalAmount, 0);
    const prev = paid.filter((o) => inRange(o, 7, 14)).reduce((s, o) => s + o.totalAmount, 0);
    const delta = prev > 0 ? Math.round(((cur - prev) / prev) * 100) : cur > 0 ? 100 : 0;

    return {
      revenue,
      delta,
      orders: orders.length,
      today,
      customers: users.length,
      avg,
      toVerify: orders.filter(
        (o) => o.paymentMethod === "BANK_TRANSFER" && o.paymentStatus === "pending" && o.status !== "Cancelled"
      ).length,
      toRefund: orders.filter((o) => o.refundStatus === "pending" && o.paymentStatus === "paid").length,
      fresh: orders.filter((o) => o.status === "Placed").length,
    };
  }, [orders, users]);

  /* ---------- revenue chart ---------- */
  const chart = useMemo(() => {
    const days = [];
    for (let i = range - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push({
        key: dayKey(d),
        label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        value: 0,
        count: 0,
      });
    }
    const byKey = new Map(days.map((d) => [d.key, d]));
    orders.forEach((o) => {
      const d = byKey.get(dayKey(o.createdAt));
      if (!d) return;
      d.count += 1;
      if (isRevenue(o)) d.value += o.totalAmount;
    });
    const max = Math.max(...days.map((d) => d.value), 1);
    const total = days.reduce((s, d) => s + d.value, 0);
    return { days, max, total };
  }, [orders, range]);

  /* ---------- status donut ---------- */
  const donut = useMemo(() => {
    const entries = Object.keys(STATUS_COLOR).map((s) => ({
      status: s,
      count: orders.filter((o) => o.status === s).length,
    }));
    const total = entries.reduce((s, e) => s + e.count, 0);
    let acc = 0;
    const stops = entries
      .filter((e) => e.count > 0)
      .map((e) => {
        const from = (acc / total) * 100;
        acc += e.count;
        return `${STATUS_COLOR[e.status]} ${from}% ${(acc / total) * 100}%`;
      });
    return {
      entries,
      total,
      bg: total ? `conic-gradient(${stops.join(", ")})` : "conic-gradient(#e5e7eb 0 100%)",
    };
  }, [orders]);

  /* ---------- top products ---------- */
  const top = useMemo(() => {
    const map = new Map();
    orders
      .filter((o) => o.status !== "Cancelled")
      .forEach((o) =>
        o.items.forEach((i) => {
          const cur = map.get(i.name) || { name: i.name, image: i.image, qty: 0, revenue: 0 };
          cur.qty += i.quantity;
          cur.revenue += i.price * i.quantity;
          map.set(i.name, cur);
        })
      );
    const list = [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
    return { list, max: Math.max(...list.map((x) => x.qty), 1) };
  }, [orders]);

  /* ---------- low stock ---------- */
  const lowStock = useMemo(() => {
    const avail = (x) => Math.max(0, Number(x.stock || 0) - Number(x.reservedStock || 0));
    const rows = [];
    products.forEach((p) => {
      if (p.sizes?.length) {
        p.sizes.forEach((s) => {
          if (avail(s) <= LOW) rows.push({ id: `${p._id}${s.size}`, name: p.name, size: s.size, left: avail(s), image: p.image });
        });
      } else if (avail(p) <= LOW) {
        rows.push({ id: p._id, name: p.name, size: "", left: avail(p), image: p.image });
      }
    });
    return rows.sort((a, b) => a.left - b.left).slice(0, 6);
  }, [products]);

  const recent = orders.slice(0, 6);
  const attention = stats.toVerify + stats.toRefund + stats.fresh;

  if (loading) return <p className="dbx-loading">Loading dashboard...</p>;

  return (
    <div className="dbx">
      {/* hero */}
      <div className="dbx-hero">
        <div>
          <h1>{greeting()}, Admin 👋</h1>
          <p>
            {stats.today} new {stats.today === 1 ? "order" : "orders"} today ·{" "}
            {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
          </p>
        </div>
        <div className="dbx-hero-actions">
          <Link to="/admin/products" className="dbx-btn">+ Add product</Link>
          <button type="button" className="dbx-btn dbx-btn-ghost" onClick={load}>Refresh</button>
        </div>
      </div>

      {/* attention */}
      {attention > 0 && (
        <div className="dbx-attn">
          <strong>Needs your attention</strong>
          {stats.fresh > 0 && <Link to="/admin/orders">{stats.fresh} new to confirm</Link>}
          {stats.toVerify > 0 && <Link to="/admin/orders">{stats.toVerify} payment to verify</Link>}
          {stats.toRefund > 0 && <Link to="/admin/orders">{stats.toRefund} refund pending</Link>}
        </div>
      )}

      {/* stat cards */}
      <div className="dbx-cards">
        <div className="dbx-card c1">
          <span className="dbx-ic">₹</span>
          <p>Revenue</p>
          <h2>{money(stats.revenue)}</h2>
          <small className={stats.delta >= 0 ? "up" : "down"}>
            {stats.delta >= 0 ? "▲" : "▼"} {Math.abs(stats.delta)}% vs previous 7 days
          </small>
        </div>
        <div className="dbx-card c2">
          <span className="dbx-ic">🛍</span>
          <p>Orders</p>
          <h2>{stats.orders}</h2>
          <small>{stats.today} today</small>
        </div>
        <div className="dbx-card c3">
          <span className="dbx-ic">👥</span>
          <p>Customers</p>
          <h2>{stats.customers}</h2>
          <small>Registered accounts</small>
        </div>
        <div className="dbx-card c4">
          <span className="dbx-ic">📈</span>
          <p>Average order</p>
          <h2>{money(stats.avg)}</h2>
          <small>Per active order</small>
        </div>
      </div>

      {/* charts */}
      <div className="dbx-row">
        <section className="dbx-panel dbx-wide">
          <div className="dbx-panel-head">
            <div>
              <h3>Revenue</h3>
              <small>{money(chart.total)} in the last {range} days</small>
            </div>
            <div className="dbx-toggle">
              {[7, 30].map((r) => (
                <button key={r} type="button" className={range === r ? "on" : ""} onClick={() => setRange(r)}>
                  {r} days
                </button>
              ))}
            </div>
          </div>

          <div className={`dbx-bars ${range === 30 ? "dense" : ""}`}>
            {chart.days.map((d, i) => (
              <div key={d.key} className="dbx-bar" title={`${d.label}: ${money(d.value)} · ${d.count} orders`}>
                <div className="dbx-bar-track">
                  <div
                    className="dbx-bar-fill"
                    style={{ height: `${(d.value / chart.max) * 100}%`, animationDelay: `${i * 25}ms` }}
                  />
                </div>
                {(range === 7 || i % 5 === 0) && <span>{d.label}</span>}
              </div>
            ))}
          </div>
        </section>

        <section className="dbx-panel">
          <div className="dbx-panel-head">
            <h3>Orders by status</h3>
          </div>
          <div className="dbx-donut-wrap">
            <div className="dbx-donut" style={{ background: donut.bg }}>
              <div><strong>{donut.total}</strong><small>orders</small></div>
            </div>
            <ul className="dbx-legend">
              {donut.entries.map((e) => (
                <li key={e.status}>
                  <i style={{ background: STATUS_COLOR[e.status] }} />
                  <span>{statusLabel(e.status)}</span>
                  <b>{e.count}</b>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* lists */}
      <div className="dbx-row">
        <section className="dbx-panel">
          <div className="dbx-panel-head"><h3>Top selling products</h3></div>
          {top.list.length === 0 ? (
            <p className="dbx-empty">No sales yet.</p>
          ) : (
            top.list.map((p, i) => (
              <div key={p.name} className="dbx-top">
                <span className="dbx-rank">{i + 1}</span>
                <img src={toSrc(p.image)} alt="" />
                <div>
                  <strong>{p.name}</strong>
                  <div className="dbx-meter"><i style={{ width: `${(p.qty / top.max) * 100}%` }} /></div>
                </div>
                <div className="dbx-top-num">
                  <b>{p.qty} sold</b>
                  <small>{money(p.revenue)}</small>
                </div>
              </div>
            ))
          )}
        </section>

        <section className="dbx-panel">
          <div className="dbx-panel-head">
            <h3>Low stock</h3>
            <Link to="/admin/stock">Manage</Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="dbx-empty">All good, nothing is running low. ✅</p>
          ) : (
            lowStock.map((r) => (
              <div key={r.id} className="dbx-low">
                <img src={toSrc(Array.isArray(r.image) ? r.image[0] : r.image)} alt="" />
                <div>
                  <strong>{r.name}</strong>
                  {r.size && <small>Size {r.size}</small>}
                </div>
                <span className={r.left === 0 ? "out" : "few"}>
                  {r.left === 0 ? "Out" : `${r.left} left`}
                </span>
              </div>
            ))
          )}
        </section>
      </div>

      {/* recent orders */}
      <section className="dbx-panel">
        <div className="dbx-panel-head">
          <h3>Recent orders</h3>
          <Link to="/admin/orders">View all</Link>
        </div>
        {recent.length === 0 ? (
          <p className="dbx-empty">No orders yet.</p>
        ) : (
          <div className="dbx-table-wrap">
            <table className="dbx-table">
              <thead>
                <tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th></tr>
              </thead>
              <tbody>
                {recent.map((o) => {
                  const name = o.user?.name || o.address?.fullName || "—";
                  return (
                    <tr key={o._id}>
                      <td><b>#{o._id.slice(-6).toUpperCase()}</b></td>
                      <td>
                        <span className="dbx-av">{name.trim().charAt(0).toUpperCase()}</span>
                        {name}
                      </td>
                      <td>
                        {new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </td>
                      <td><b>{money(o.totalAmount)}</b></td>
                      <td>
                        <span
                          className="dbx-pill"
                          style={{ background: `${STATUS_COLOR[o.status]}1f`, color: STATUS_COLOR[o.status] }}
                        >
                          {statusLabel(o.status)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}