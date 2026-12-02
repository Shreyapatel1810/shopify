import { useEffect, useState } from "react";
import "./SizeGuide.css";

// apne kapdon ke hisaab se numbers badlo (inches)
const ADULT = {
  title: "Size guide",
  cols: ["Size", "Chest", "Waist", "Length"],
  rows: [
    { size: "S",   v: ["36 - 38", "30 - 32", "28"] },
    { size: "M",   v: ["38 - 40", "32 - 34", "29"] },
    { size: "L",   v: ["40 - 42", "34 - 36", "30"] },
    { size: "XL",  v: ["42 - 44", "36 - 38", "31"] },
    { size: "XXL", v: ["44 - 46", "38 - 40", "32"] },
  ],
  tips: [
    "Chest: underarms ke neeche, chest ke sabse chaude hisse par.",
    "Waist: naturally sabse patle hisse par.",
    "Do sizes ke beech mein ho to bada size chuno.",
  ],
};

const KID = {
  title: "Kids size guide",
  cols: ["Size", "Age", "Chest", "Height"],
  rows: [
    { size: "2-3Y",   v: ["2 - 3 yrs",   "20 - 21", "34 - 38"] },
    { size: "4-5Y",   v: ["4 - 5 yrs",   "22 - 23", "40 - 44"] },
    { size: "6-7Y",   v: ["6 - 7 yrs",   "24 - 25", "46 - 50"] },
    { size: "8-9Y",   v: ["8 - 9 yrs",   "26 - 27", "52 - 55"] },
    { size: "10-11Y", v: ["10 - 11 yrs", "28 - 29", "56 - 59"] },
    { size: "12-13Y", v: ["12 - 13 yrs", "30 - 31", "60 - 63"] },
  ],
  tips: [
    "Age sirf andaza hai, bachon ki height alag hoti hai. Height se size chuno.",
    "Height: bachche ko seedha khada karke sir se pair tak naapo (inches).",
    "Bachche tezi se bade hote hain, to ek size bada lena theek rehta hai.",
  ],
};

export default function SizeGuide({ highlight, category }) {
  const [open, setOpen] = useState(false);

  const isKid = /kid|child|boy|girl/i.test(String(category || ""));
  const chart = isKid ? KID : ADULT;

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button type="button" className="sg-link" onClick={() => setOpen(true)}>
        📏 Size guide
      </button>

      {open && (
        <div className="sg-overlay" onClick={() => setOpen(false)}>
          <div className="sg-box" role="dialog" aria-label={chart.title} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="sg-close" aria-label="Close" onClick={() => setOpen(false)}>×</button>

            <h3>{chart.title}</h3>
            <p className="sg-sub">Body measurements in inches.</p>

            <div className="sg-table-wrap">
              <table className="sg-table">
                <thead>
                  <tr>{chart.cols.map((c) => <th key={c}>{c}</th>)}</tr>
                </thead>
                <tbody>
                  {chart.rows.map((r) => (
                    <tr key={r.size} className={r.size === highlight ? "on" : ""}>
                      <td><b>{r.size}</b></td>
                      {r.v.map((x, i) => <td key={i}>{x}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="sg-tips">
              <strong>How to measure</strong>
              <ul>
                {chart.tips.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}
    </>
  );
}