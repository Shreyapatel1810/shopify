import { Navigate } from "react-router-dom";

const AdminRoute = ({ children }) => {
  if (!localStorage.getItem("adminToken")) {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
};

export default AdminRoute;