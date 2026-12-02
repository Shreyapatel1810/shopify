import { useEffect, useState } from "react";
import API_URL from "./api";

export default function useCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const reload = () =>
    fetch(`${API_URL}/categories`)
      .then((r) => r.json())
      .then((d) => d.success && setCategories(d.categories))
      .catch(() => {})
      .finally(() => setLoading(false));

  useEffect(() => {
    reload();
  }, []);

  return { categories, loading, reload };
}