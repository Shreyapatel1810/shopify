import React, { createContext, useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import API_URL from '../utils/api';
import useStoreSocket from '../hooks/useStoreSocket';
import useLiveStock from '../hooks/useLiveStock';
import { cartKey, parseCartKey } from '../utils/cartKey';
import { getPrice } from '../utils/pricing';

export const ShopContext = createContext(null);

const getCurrentUser = () =>
  JSON.parse(localStorage.getItem("currentUser") || "null");

const convertCartData = (items = []) => {
  const cart = {};
  items.forEach((item) => {
    cart[cartKey(item.productId, item.size || "M")] = item.quantity;
  });
  return cart;
};

const ShopContextProvider = (props) => {
  const [currentUser, setCurrentUser] = useState(getCurrentUser);
  const [cartItem, setCartItem] = useState({});
  const [all_product, setAllProduct] = useState([]);
  const [loading, setLoading] = useState(true);
  const [wishlistIds, setWishlistIds] = useState([]);

  const [coupon, setCoupon] = useState(() => {
    const code = localStorage.getItem("couponCode");
    return code ? { code, discount: 0 } : null;
  });
  const [couponLoading, setCouponLoading] = useState(false);

  
  const removeCoupon = () => {
    setCoupon(null);
    localStorage.removeItem("couponCode");
  };

  useStoreSocket(currentUser);

 useLiveStock((payload) => {
  const { productId, stock, reservedStock, sizes } = payload;
  setAllProduct((prev) =>
    prev.map((p) =>
      String(p._id) === String(productId)
        ? {
            ...p,
            stock,
            ...(reservedStock !== undefined && { reservedStock }),
            ...(Array.isArray(sizes) && { sizes }),
          }
        : p
    )
  );
});

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(`${API_URL}/products`);
        const data = await response.json();
        if (data.success) setAllProduct(data.products);
      } catch (error) {
        console.error("Fetch products error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  useEffect(() => {
    const fetchCart = async () => {
      const token = localStorage.getItem("token");

      if (!currentUser || !token) {
        setCartItem({});
        return;
      }

      try {
        const response = await fetch(`${API_URL}/cart`, {
          method: "GET",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (response.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("currentUser");
          localStorage.removeItem("isLoggedIn");
          setCurrentUser(null);
          setCartItem({});
          return;
        }
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch cart");
        }
        setCartItem(convertCartData(data.cart?.items || []));
      } catch (error) {
        console.error("Fetch cart error:", error);
      }
    };
    fetchCart();
  }, [currentUser]);

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!currentUser || !token) {
      setWishlistIds([]);
      return;
    }

    fetch(`${API_URL}/wishlist`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.success) setWishlistIds(d.ids || []);
      })
      .catch((error) => console.error("Fetch wishlist error:", error));
  }, [currentUser]);

  const loginUser = (user) => {
    const userData = {
      id: user.id || user._id,
      name: user.name,
      email: user.email,
    };
    localStorage.setItem("currentUser", JSON.stringify(userData));
    localStorage.setItem("isLoggedIn", "true");
    setCurrentUser(userData);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("currentUser");
    localStorage.removeItem("isLoggedIn");
    setCurrentUser(null);
    setCartItem({});
    setWishlistIds([]);
    removeCoupon();                                      
  };

  const updateProfile = async (name) => {
    if (!currentUser) return false;
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/users/profile`, {
        method: "PUT",
        headers: {  
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.message || "Could not update profile");
        return false;
      }

      const userData = { ...currentUser, name: data.user?.name || name };
      localStorage.setItem("currentUser", JSON.stringify(userData));
      setCurrentUser(userData);
      return true;
    } catch (error) {
      console.error("Update profile error:", error);
      toast.error("Server connection failed");
      return false;
    }
  };

  const changePassword = async (currentPassword, newPassword) => {
    if (!currentUser) return false;
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/users/change-password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.message || "Could not change password");
        return false;
      }
      return true;
    } catch (error) {
      console.error("Change password error:", error);
      toast.error("Server connection failed");
      return false;
    }
  };

  const addTocart = async (itemId, size) => {
    if (!currentUser) {
      toast.error("Please login first");
      return false;
    }
    if (!size) {
      toast.error("Please select a size");
      return false;
    }
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/cart/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ productId: itemId, size }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.message || "Unable to add product");
        return false;
      }
      setCartItem(convertCartData(data.cart.items));
      return true;
    } catch (error) {
      console.error("Add to cart error:", error);
      toast.error("Server connection failed");
      return false;
    }
  };

  const clearCart = async () => {
    const token = localStorage.getItem("token");
    const keys = Object.keys(cartItem).filter((k) => cartItem[k] > 0);

    setCartItem({});
    removeCoupon();                                     

    if (!token || keys.length === 0) return;

    try {
      await Promise.all(
        keys.map((k) => {
          const { productId, size } = parseCartKey(k);
          return fetch(`${API_URL}/cart/update/${productId}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ size, quantity: 0 }),
          });
        })
      );
    } catch (error) {
      console.error("Clear cart error:", error);
    }
  };

  const removeFromcart = async (itemId, size) => {
    if (!currentUser) {
      toast.error("Please login first");
      return;
    }
    const currentQuantity = cartItem[cartKey(itemId, size)] || 0;
    if (currentQuantity === 0) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/cart/update/${itemId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ size, quantity: currentQuantity - 1 }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.message || "Unable to update cart");
        return;
      }
      setCartItem(convertCartData(data.cart.items));
      toast.success("Product removed");
    } catch (error) {
      console.error("Remove cart error:", error);
      toast.error("Server connection failed");
    }
  };

  const isWishlisted = (productId) => wishlistIds.includes(String(productId));

  const toggleWishlist = async (productId) => {
    if (!currentUser) {
      toast.error("Please login first");
      return;
    }

    const id = String(productId);
    const was = wishlistIds.includes(id);

    setWishlistIds((prev) =>
      was ? prev.filter((x) => x !== id) : [...prev, id]
    );

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/wishlist/toggle/${id}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.message || "Could not update wishlist");

      setWishlistIds(data.ids || []);
      toast.success(data.message);
    } catch (error) {
      setWishlistIds((prev) =>
        was
          ? [...prev.filter((x) => x !== id), id]
          : prev.filter((x) => x !== id)
      );
      toast.error(error.message || "Server connection failed");
    }
  };

 const getTotalCartAmount = () => {
  let totalAmount = 0;
  for (const key in cartItem) {
    if (cartItem[key] > 0) {
      const { productId, size } = parseCartKey(key);
      const itemInfo = all_product.find((p) => String(p._id) === String(productId));
      if (itemInfo) totalAmount += getPrice(itemInfo, size) * cartItem[key];
    }
  }
  return totalAmount;
};

  const getTotalCartItems = () =>
    Object.values(cartItem).reduce((sum, qty) => sum + qty, 0);


  const subtotal = getTotalCartAmount();
  const discount = coupon ? Math.min(coupon.discount || 0, subtotal) : 0;
  const payableAmount = Math.max(0, subtotal - discount);

  const requestCoupon = async (code, amount) => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_URL}/coupons/validate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ code, subtotal: amount }),
    });
    const data = await response.json();
    return { status: response.status, ok: response.ok, data };
  };

  const applyCoupon = async (code) => {
    if (!currentUser) {
      toast.error("Please login first");
      return false;
    }
    if (subtotal <= 0) {
      toast.error("Your cart is empty");
      return false;
    }

    setCouponLoading(true);
    try {
      const { ok, data } = await requestCoupon(code, subtotal);
      if (!ok) {
        toast.error(data.message || "Invalid promo code");
        return false;
      }
      setCoupon({
        code: data.coupon.code,
        type: data.coupon.type,
        value: data.coupon.value,
        description: data.coupon.description,
        discount: data.discount,
      });
      localStorage.setItem("couponCode", data.coupon.code);
      toast.success(data.message);
      return true;
    } catch (error) {
      console.error("Apply coupon error:", error);
      toast.error("Server connection failed");
      return false;
    } finally {
      setCouponLoading(false);
    }
  };

  useEffect(() => {
    if (!coupon || !currentUser || subtotal <= 0) return;

    let cancelled = false;
    const code = coupon.code;

    requestCoupon(code, subtotal)
      .then(({ status, ok, data }) => {
        if (cancelled || status === 401) return;
        if (ok) {
          setCoupon((prev) =>
            prev && prev.code === data.coupon.code
              ? {
                  code: data.coupon.code,
                  type: data.coupon.type,
                  value: data.coupon.value,
                  description: data.coupon.description,
                  discount: data.discount,
                }
              : prev
          );
        } else {
          removeCoupon();
          toast.error(`${code} was removed: ${data.message}`);
        }
      })
      .catch((error) => console.error("Re-check coupon error:", error));

    return () => {
      cancelled = true;
    };
  }, [subtotal, coupon?.code, currentUser]);

  const contextValue = {
    all_product,
    loading,
    cartItem,
    currentUser,
    loginUser,
    logout,
    updateProfile,
    changePassword,
    addTocart,
    removeFromcart,
    getTotalCartAmount,
    getTotalCartItems,
    clearCart,
    wishlistIds,
    isWishlisted,
    toggleWishlist,
    coupon,            
    couponLoading,     
    applyCoupon,       
    removeCoupon,      
    discount,          
    payableAmount,     
  };

  return (
    <ShopContext.Provider value={contextValue}>
      {props.children}
    </ShopContext.Provider>
  );
};

export default ShopContextProvider;