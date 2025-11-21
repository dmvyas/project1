import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { UserContextProvider } from "./context/UserContext";
import { useNavigate } from "react-router-dom";
import Topbar from "./components/topbar";
import Sidebar from "./components/sidebar";
import Footer from "./components/footer";
import 'react-toastify/dist/ReactToastify.css';
import Visitor from "./views/visitor";
import Report from "./views/report";
import ResidentDashboard from "./views/resident/ResidentDashboard";
import GuardDashboard from "./views/guard/GuardDashboard";
import AdminDashboard from "./views/admin/AdminDashboard";
import ResidentsList from "./views/admin/ResidentsList";
import GuardsList from "./views/admin/GuardsList";
import Login from "./views/auth/Login";

function App() {
  return (
    <BrowserRouter>
      <UserContextProvider>
        <Content />
      </UserContextProvider>
    </BrowserRouter>
  );
}

function Content() {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [userType, setUserType] = useState('');

  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem("token");
      const type = localStorage.getItem("user_type");
      setIsAuthenticated(!!token);
      setUserType(type);

      if (!token) {
        navigate("/login");
      } else if (type === "Guard") {
        navigate("/");
      }
    };

    checkAuth();
    window.addEventListener("storage", checkAuth);
    return () => window.removeEventListener("storage", checkAuth);
  }, [navigate]);

  const renderRoutes = () => {
    switch (userType) {
      case 'Guard':
        return (
          <>
            <Route path="/" element={<GuardDashboard />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        );
      case 'Resident':
        return (
          <>
            <Route path="/" element={<ResidentDashboard />} />
            <Route path="/visitor" element={<Visitor />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        );
      default:
        return (
          <>
            <Route path="/" element={<AdminDashboard />} />
            <Route path="/visitor" element={<Visitor />} />
            <Route path="/report" element={<Report />} />
            <Route path="/resident" element={<ResidentsList />} />
            <Route path="/guard-dashboard" element={<GuardsList />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        );
    }
  };

  return isAuthenticated ? (
    <div style={{ backgroundColor: "#f4f4f4" }}>
      <div className="flex h-screen">
        {userType !== 'Guard' && <Sidebar />}
        <div className="flex-1 flex flex-col overflow-hidden">
          <Topbar />
          <div className="flex-1 overflow-auto pb-20">
            <Routes>
              {renderRoutes()}
            </Routes>
          </div>
          <Footer/>
        </div>
      </div>
    </div>
  ) : (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;


