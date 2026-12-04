
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import "./SizeGuide.css";

const ADULT = {
  title: "Size Guide",
  cols: ["Size", "Chest", "Waist", "Length"],
  rows: [
    { size: "S", v: ["36 - 38", "30 - 32", "28"] },
    { size: "M", v: ["38 - 40", "32 - 34", "29"] },
    { size: "L", v: ["40 - 42", "34 - 36", "30"] },
    { size: "XL", v: ["42 - 44", "36 - 38", "31"] },
    { size: "XXL", v: ["44 - 46", "38 - 40", "32"] },
  ],
  tips: [
    "Chest: Measure around the fullest part of your chest, just below your arms.",
    "Waist: Measure around the narrowest part of your natural waist.",
    "Between sizes? Choose the larger size for a more comfortable fit.",
  ],
};

const KID = {
  title: "Kids Size Guide",
  cols: ["Size", "Age", "Chest", "Height"],
  rows: [
    { size: "2-3Y", v: ["2 - 3 yrs", "20 - 21", "34 - 38"] },
    { size: "4-5Y", v: ["4 - 5 yrs", "22 - 23", "40 - 44"] },
    { size: "6-7Y", v: ["6 - 7 yrs", "24 - 25", "46 - 50"] },
    { size: "8-9Y", v: ["8 - 9 yrs", "26 - 27", "52 - 55"] },
    { size: "10-11Y", v: ["10 - 11 yrs", "28 - 29", "56 - 59"] },
    { size: "12-13Y", v: ["12 - 13 yrs", "30 - 31", "60 - 63"] },
  ],
  tips: [
    "Age is a guide only. Choose a size based on your child's height and measurements.",
    "Height: Measure from the top of the head to the floor while standing straight.",
    "If your child is between sizes, consider choosing the larger size.",
  ],
};

export default function SizeGuide({ highlight, category }) {
  const [open, setOpen] = useState(false);

  const isKid = /kid|child|boy|girl/i.test(String(category || ""));
  const chart = isKid ? KID : ADULT;

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    const previousOverflow = document.body.style.overflow;

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="sg-link"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className="sg-ruler">↔</span>
        Size Guide
      </button>

      {open &&
        createPortal(
          <div
            className="sg-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setOpen(false);
              }
            }}
          >
            <div
              className="sg-box"
              role="dialog"
              aria-modal="true"
              aria-labelledby="sg-title"
            >
              <button
                type="button"
                className="sg-close"
                aria-label="Close size guide"
                onClick={() => setOpen(false)}
                autoFocus
              >
                ×
              </button>

              <div className="sg-heading">
                <span className="sg-eyebrow">
                  FIND YOUR PERFECT FIT
                </span>
                <h3 id="sg-title">{chart.title}</h3>
                <p className="sg-sub">
                  All measurements are in inches.
                </p>
              </div>

              <div className="sg-table-wrap">
                <table className="sg-table">
                  <thead>
                    <tr>
                      {chart.cols.map((column) => (
                        <th key={column}>{column}</th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {chart.rows.map((row) => (
                      <tr
                        key={row.size}
                        className={
                          String(row.size).toUpperCase() ===
                          String(highlight || "").toUpperCase()
                            ? "on"
                            : ""
                        }
                      >
                        <td>
                          <strong>{row.size}</strong>
                        </td>

                        {row.v.map((value, index) => (
                          <td key={index}>{value}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="sg-tips">
                <div className="sg-tips-title">
                  <span>01</span>
                  <strong>How to measure</strong>
                </div>

                <ul>
                  {chart.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>

              <p className="sg-footer-note">
                NEED HELP FINDING YOUR SIZE? CHOOSE THE LARGER SIZE IF
                YOU ARE BETWEEN TWO SIZES.
              </p>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
