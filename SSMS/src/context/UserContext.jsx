import React, { createContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Notification from "../components/notification";
import client from "../utils/httpClient";

export const UserContext = createContext();

export function UserContextProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState();
  const [username, setUsername] = useState("");
  const [islogin, setIslogin] = useState(false);
  const [loggedUser, setLoggedUser] = useState();
  const navigate = useNavigate();

  useEffect(() => {
    const verifyToken = async () => {
      try {
        const response = await client.post("/auth/validate", { token: localStorage.getItem("token") });
        
        if (!response || response.status !== 200) {
          Notification.showErrorMessage("Sorry", "Session has Expired!");
          localStorage.clear();
          setUser(null);
          navigate("/login");
        }
      } catch (err) {
        Notification.showErrorMessage("Error", "Server error!");
        localStorage.clear();
        setUser(null);
        navigate("/login");
      }
    };
    
    const token = localStorage.getItem("token");
    if (token) {
      verifyToken();
    }
  }, [navigate]);

  return (
    <UserContext.Provider value={{
      isAuthenticated,
      user,
      setUser,
      username,
      setUsername,
      islogin,
      setIslogin,
      loggedUser,
      setLoggedUser
    }}>
      {children}
    </UserContext.Provider>
  );
}

