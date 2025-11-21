import React, { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import client from "../../utils/httpClient";
import { UserContext } from "../../context/UserContext.jsx";
import Notification from "../../components/notification";
import footerwave from "../../assets/images/footer-wave.png";
import { Visibility, VisibilityOff } from "@mui/icons-material";
import Loading from "../../components/loading";

const Login = () => {
  let navigate = useNavigate();

  const { setUser } = useContext(UserContext);
  const [activeTab, setActiveTab] = useState("admin"); // admin, guard, resident
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleTogglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsLoading(true);
    try {
      const response = await client.post("/auth/login", { username, password });
      const json = response.data;

      if (response && response.status === 200 && json.token) {
        // Verify user role matches selected tab
        const expectedRole = activeTab === "admin" ? "Admin" : activeTab === "guard" ? "Guard" : "Resident";
        if (json.user_type !== expectedRole) {
          Notification.showErrorMessage("Login Failed", `Please use the ${json.user_type} login box`);
          setIsLoading(false);
          return;
        }

        Notification.showSuccessMessage("Welcome", "Logged in Successfully");

        localStorage.setItem("user_id", json.id);
        localStorage.setItem("user_name", json.username);
        localStorage.setItem("user_type", json.user_type);
        localStorage.setItem("image", json.image || "");
        localStorage.setItem("token", json.token?.access || json.token);
        localStorage.setItem("refresh_token", json.token?.refresh || json.token);
        localStorage.setItem("userInfo", JSON.stringify(json));
        // Store flatNo and mobile for residents
        if (json.flatNo) localStorage.setItem("flatNo", json.flatNo);
        if (json.mobile) localStorage.setItem("mobile", json.mobile);

        setUser(json);
        setUsername("");
        setPassword("");
        navigate("/");
      } else {
        const message = json?.error || "Invalid credentials";
        Notification.showErrorMessage("Login Failed", message);
      }
    } catch (err) {
      const message = err?.response?.data?.error || err?.message || "Unable to reach server";
      Notification.showErrorMessage("Error", message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Don't auto-redirect if already logged in - allow switching accounts
  }, []);

  if (isLoading) {
    return <div className="flex justify-center items-center h-screen"><Loading/></div>;
  }

  const tabs = [
    { id: "admin", label: "Society Secretary", icon: "👤" },
    { id: "guard", label: "Guard", icon: "🛡️" },
    { id: "resident", label: "Resident", icon: "🏠" }
  ];

  const currentUser = localStorage.getItem("user_type");
  const currentUsername = localStorage.getItem("user_name");

  const handleSwitchAccount = () => {
    localStorage.clear();
    setUsername("");
    setPassword("");
    setActiveTab("admin");
    Notification.showSuccessMessage("Logged Out", "You can now login with a different account");
  };

  return (
    <div className="flex items-center justify-center h-screen bg-customGreen w-full">
      <div className="p-8 min-w-[440px] rounded-lg" style={{ 'border': "1px solid #567763", "boxShadow": "rgba(0, 0, 0, 0.24) 0px 3px 8px" }}>
        {currentUser && (
          <div className="mb-4 p-3 bg-yellow-100 border border-yellow-400 rounded-lg">
            <p className="text-sm text-yellow-800 mb-2">
              Currently logged in as: <strong>{currentUser}</strong> ({currentUsername})
            </p>
            <button
              onClick={handleSwitchAccount}
              className="w-full bg-yellow-600 hover:bg-yellow-700 text-white py-2 px-4 rounded text-sm"
            >
              Switch Account / Logout
            </button>
          </div>
        )}
        <div className="flex justify-center mb-4 text-white text-lg md:text-xl text-center">
          Suraksha – Smart Society Security Management System
        </div>

        {/* Tab Selection */}
        <div className="flex mb-4 bg-white/10 rounded-lg p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setUsername("");
                setPassword("");
              }}
              className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? "bg-white text-customGreen"
                  : "text-white hover:bg-white/20"
              }`}
            >
              <span className="mr-1">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="username" className="sr-only">Username</label>
            <input
              type="text"
              id="username"
              className="w-full p-2 rounded-lg bg-customFieldGreen text-white placeholder-white/70"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="mb-6 relative">
            <label htmlFor="password" className="sr-only">Password</label>
            <input
              type={showPassword ? "text" : "password"}
              id="password"
              className="w-full p-2 rounded-lg bg-customFieldGreen text-white placeholder-white/70 pr-10"
              value={password}
              placeholder="Password"
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={handleTogglePasswordVisibility}
              className="absolute inset-y-0 right-0 pr-3 flex text-white items-center text-sm leading-5"
            >
              {showPassword ? <VisibilityOff /> : <Visibility />}
            </button>
          </div>

          <button type="submit" className="w-full text-white p-2 rounded-lg" style={{ backgroundColor: "#E6D3B3" }}>
            Login
          </button>
        </form>
      </div>
      <div className="absolute bottom-0 left-0 right-0">
        <img src={footerwave} alt="Wave" className="w-full" />
      </div>
    </div>
  );
};

export default Login;


