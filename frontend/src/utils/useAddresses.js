import { useCallback, useEffect, useState } from "react";
import API_URL from "./api";

export default function useAddresses() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return [];
    }

    try {
      const res = await fetch(`${API_URL}/addresses`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setAddresses(data.addresses);
        return data.addresses;
      }
    } catch {
      /* keep the old list */
    } finally {
      setLoading(false);
    }
    return [];
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { addresses, loading, reload };
}