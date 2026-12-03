import Footer from "./components/Footer/Footer";
import Navbar from "./components/Navbar/Navbar";
import Cart from "./pages/Cart";
import Login from "./pages/Login";
import Product from "./pages/Product";
import Profile from "./pages/Profile";
import Shop from "./pages/Shop";
import ShopCategory from "./pages/ShopCategory";
import Signup from "./pages/Signup";
import { Routes, Route, useLocation } from "react-router-dom";
import AdminRoute from "./components/adminRoute/AdminRoute";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminLayout from "./pages/admin/AdminLayout";
import Dashboard from "./pages/admin/Dashboard";
import ProductForm from "./pages/admin/ProductForm";
import ProductList from "./pages/admin/ProductList";
import {Toaster} from 'react-hot-toast'
import CategoryManager from "./pages/admin/CategoryManager";
import VerifyCode from "./pages/verifyCode";
import Checkout from "./pages/Checkout";
import MyOrders from "./pages/MyOrders";
import OrderSuccess from "./pages/Ordersuccess";
import MyAddresses from "./pages/MyAddress";
import AddressModal from "./pages/AddressModal";
import AdminOrders from "./pages/admin/AdminOrder";
import AdminUsers from "./pages/admin/AdminUsers";
import BrowseProducts from "./pages/BrowseProducts";
import Wishlist from "./pages/Wishlist";
import CouponManager from "./pages/admin/CouponManager";
import StockManagement from "./pages/admin/StockManagement";
import PaymentSettings from "./pages/admin/PaymentSettings";
import ScrollToTop from "./components/ScrollToTop";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import InfoPage from "./pages/InfoPage";

function App() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith("/admin");

  return (
    <div>
      <ScrollToTop/>
      {!isAdmin && <Navbar />}

      <Routes>
        <Route path="/" element={<Shop />} />
        <Route path="/category/:slug" element={<ShopCategory/>}/>
        <Route path="/product" element={<Product />} />
        <Route path="/product/:productId" element={<Product />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="verify" element ={<VerifyCode/>}/>
        <Route path="/checkout" element={<Checkout/>}/>
        <Route path="/my-orders" element={<MyOrders/>}/>
        <Route path="/order-success/:id" element={<OrderSuccess/>}/>
        <Route path="/address" element={<MyAddresses/>}/>
        <Route path="/addAddress" element={<AddressModal/>}/>
        <Route path="/shop" element={<BrowseProducts/>}/>
        <Route path='/wishlist' element={<Wishlist/>}/>
        <Route path='/forgot-password' element={<ForgotPassword/>}/>
        <Route path='/reset-password/:token' element={<ResetPassword/>}/>
        <Route path="/info/:slug" element={<InfoPage />} />
        {/* admin */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="add" element={<ProductForm />} />
          <Route path="edit/:id" element={<ProductForm />} />
          <Route path="products" element={<ProductList />} />
          <Route path="categories" element={<CategoryManager/>}/>
          <Route path="orders" element={<AdminOrders/>}/>
          <Route path="users" element={<AdminUsers/>}/>
          <Route path="coupons" element={<CouponManager/>}/>
          <Route path="stock" element={<StockManagement/>}/>
          <Route path="payments" element={<PaymentSettings/>}/>
        </Route>
      </Routes>

      {!isAdmin && <Footer />}
      <Toaster position="top-right"/>
    </div>
    
  );
}

export default App;