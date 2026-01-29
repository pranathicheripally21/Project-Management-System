import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import LoginPage from "./pages/LoginPage";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminDashboard from "./components/AdminDashboard";
import PMDashboard from "./components/ProjectManagerDashboard";
import TeamDashboard from "./components/TeamDashboard";
import BacklogPage from "./pages/BacklogPage";
import SprintPage from "./pages/SprintPage";
import ProjectsPage from "./components/ProjectsPage";

function AppRoutes() {
  const { user, loadingAuth } = useAuth();
  if(loadingAuth) {
    return <div>Loading...</div>
  }
  return (
    <>
      {user && <Navbar />}
      <Routes>
        <Route path="/" element={user ? <Navigate to={`/${user.role === "admin" ? "admin" : user.role === "pm" ? "pm" : "team"}`} /> : <Navigate to="/login" />} />
        <Route path="/login" element={<LoginPage />} />

        <Route path="/admin" element={<ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/pm" element={<ProtectedRoute allowedRoles={["pm"]}><PMDashboard /></ProtectedRoute>} />
        <Route path="/team" element={<ProtectedRoute allowedRoles={["team"]}><TeamDashboard /></ProtectedRoute>} />

        <Route path="/projects" element={<ProtectedRoute allowedRoles={["admin","pm","team"]}><ProjectsPage /></ProtectedRoute>} />
        <Route path="/sprints" element={<ProtectedRoute allowedRoles={["admin","pm","team"]}><SprintPage /></ProtectedRoute>} />
        <Route path="/backlog" element={<BacklogPage />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}
