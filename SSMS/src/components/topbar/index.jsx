import React, { useState, useContext, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { UserContext } from "../../context/UserContext.jsx";
import Notification from "../../components/notification";
import client from "../../utils/httpClient";
import essilogo from "../../assets/images/essi-logo.png";
import Profile from "../../views/auth/Profile.jsx";
import { url } from "../../utils/Constants";

const Topbar = () => {
  let history = useNavigate();
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const { setIslogin, setUser, user, setDatas } = useContext(UserContext);

  const handleLogout = () => {
    // Clear all local storage
    localStorage.clear();
    // Clear user context
    if (setUser) setUser(null);
    if (setIslogin) setIslogin(false);
    // Force navigation to login page
    history("/login");
    // Show success message after a brief delay
    setTimeout(() => {
      Notification.showSuccessMessage(
        "Logout Successfully!",
        "You have been logged out successfully."
      );
    }, 300);
  };

  const [username, setUsername] = useState(localStorage.getItem("user_name") || "");
  const [userimage, setUserimage] = useState(localStorage.getItem("image") || "");
  const [userType, setUserType] = useState(localStorage.getItem("user_type") || "");

  useEffect(() => {
    const updateUserInfo = () => {
      setUsername(localStorage.getItem("user_name") || "");
      setUserimage(localStorage.getItem("image") || "");
      setUserType(localStorage.getItem("user_type") || "");
    };
    
    updateUserInfo();
    // Listen for storage changes (logout from other tabs)
    window.addEventListener("storage", updateUserInfo);
    
    return () => {
      window.removeEventListener("storage", updateUserInfo);
    };
  }, []);

  const getPageTitle = () => {
    switch (userType) {
      case "Guard":
        return "Guard Page";
      case "Resident":
        return "Resident Page";
      case "Admin":
        return "Secretary Page";
      default:
        return "SURAKSHA – Smart Society Security Management System";
    }
  };

  return (
    <>
      <div className="flex justify-between items-center bg-gray-100 p-4 shadow-md">
        {/* <img src={essilogo} alt="MOD Logo" className="h-12" /> */}
        <div className="h-full flex items-center font-bold text-xl">
          {getPageTitle()}
        </div>

        {localStorage.getItem("token") && (
          <div className="flex items-center space-x-2">
            <div
              className="flex items-center space-x-2 bg-customGreen rounded-full p-1 transform scale-90 shadow-md min-w-[130px]"
              onClick={() => setProfileModalOpen(true)}
            >
              <div className="w-8 h-8 border-2 border-gray-300 rounded-full overflow-hidden bg-customGreen flex justify-center items-center">
                {userimage && userimage !== "null" && userimage !== "" ? (
                  <img
                    src={`data:image/jpeg;base64,${userimage}`}
                    alt="User"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-white">
                    {username ? username.charAt(0).toUpperCase() : "N"}
                  </span>
                )}
              </div>
              <span className="text-white p-1">{username}</span>
            </div>

            <button
              className="bg-customGreen hover:bg-cream-700 text-white py-2 px-4 rounded-3xl shadow-md flex items-center text-sm"
              onClick={() => handleLogout()}
            >
              Logout
            </button>
          </div>
        )}
      </div>

      <Profile
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />
    </>
  );
};
export default Topbar;


