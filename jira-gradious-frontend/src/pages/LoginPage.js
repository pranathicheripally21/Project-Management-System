import React, { useState } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import '../styles/LoginPage.css';

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);

    try {
      
      const res = await axios.post("http://localhost:5000/api/login", { email, password });

      const { token, user } = res.data;
      if (!token || !user) {
        throw new Error("Invalid server response");
      }
      localStorage.setItem("token", token);
      login(user, token);


if (user.role === "admin") {
  navigate("/admin");
} else if (user.role === "pm") {
  navigate("/projects");
} else {
  navigate("/projects");
}

    } catch (error) {
      
      const msg = error.response?.data?.message || error.message || "Login failed";
      setErr(msg);
      console.error("Login error:", error);
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="login-container">
      <div className="login-card">
        <h2>Project Management Login</h2>
        {err && <p className="error-msg">{err}</p>}
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value.trim())}
            required
            disabled={loading}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={loading}
          />
          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}
