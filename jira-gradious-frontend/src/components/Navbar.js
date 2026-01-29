import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import '../styles/Navbar.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (!user) return null;

  return (
    <nav className="navbar">
      <div className="navbar-logo">Project Management</div>
      <div className="navbar-links">
        
        {user.role === "admin" && (
          <NavLink to ="/admin" className={({ isActive }) => isActive ? "active-link" : ""}>
            Admin
          </NavLink>
        )}
        <NavLink to="/projects" className={({ isActive }) => isActive ? "active-link" : ""}>
          Projects
        </NavLink>
        <NavLink to="/backlog" className={({ isActive }) => isActive ? "active-link" : ""}>
          Backlog
        </NavLink>
        <NavLink to="/sprints" className={({ isActive }) => isActive ? "active-link" : ""}>
          Sprints
        </NavLink>
        <div className="navbar-user">{user.email} ({user.role})</div>
        <button onClick={handleLogout} className="logout-btn">Logout</button>
      </div>
    </nav>
  );
}
