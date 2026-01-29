import React, { useEffect, useState, useCallback, useMemo} from "react";
import axios from "axios";
import '../styles/Admin.css';

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "team" });
  const [errors, setErrors] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [editUser, setEditUser] = useState({ name: "", email: "", role: "team" });
  const [roleFilter, setRoleFilter] = useState("");

  const token = localStorage.getItem("token");
  const authAxios = useMemo(() =>  axios.create({
    baseURL: "http://localhost:5000/api",
    headers: { Authorization: `Bearer ${token}` },
  }), [token]);

  const fetchUsers = useCallback(async (role = "") => {
    try {
      const  params = role ? {role} : {};
      const res = await authAxios.get("/users", {params}); 
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    }
  }, [authAxios]); 

  useEffect(() => {
    fetchUsers(roleFilter);
  }, [fetchUsers, roleFilter]);
  
  const addUser = async () => {
    let errs = {};
    if (!newUser.name.trim()) errs.name = "Name is required";
    if (!newUser.email.trim()) errs.email = "Email is required";
    else{
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(newUser.email)) {
      errs.email = "Invalid email format";
    }
    }
    if (!newUser.password.trim()) errs.password = "Password is required";
    setErrors(errs);

    if (Object.keys(errs).length > 0) {
      setTimeout(() => setErrors({}), 1000);
      return; 
    }

    try {
      const res = await authAxios.post("/users", newUser);
      setUsers([...users, res.data]);
      setNewUser({ name: "", email: "", password: "", role: "team" });
      setErrors({});
    } catch (err) {
      console.error("Error adding user:", err);
    }
  };

  const startEdit = (user) => {
    setEditingId(user.id);
    setEditUser({ name: user.name, email: user.email, role: user.role });
  };

  const saveEdit = async (id) => {
    try {
      await authAxios.put(`/users/${id}`, editUser);
      setUsers(users.map((u) => (u.id === id ? { ...u, ...editUser } : u)));
      setEditingId(null);
    } catch (err) {
      console.error("Error saving user:", err);
    }
  };

  const deleteUser = async (id) => {
    const confirmDelete = window.confirm("Are you you want to delete this user?");
    if(!confirmDelete) return;
    try {
      await authAxios.delete(`/users/${id}`);
      setUsers(users.filter((u) => u.id !== id));
    } catch (err) {
      console.error("Error deleting user:", err);
    }
  };

  return (
    <div className="admin-container">
      <h2>Admin — User Management</h2>
      <div className="filter-section">
  <label>Filter by Role: </label>
  <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
    <option value="">All</option>
    <option value="Admin">Admin</option>
    <option value="PM">PM</option>
    <option value="Team">Team</option>
  </select>
</div>

      <div className="admin-form">
        <div>
          <input
            placeholder="Name"
            value={newUser.name}
            onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
          />
          {errors.name && (
            <div className="error-text">{errors.name}</div>
          )}
        </div>

        <div>
          <input
            placeholder="Email"
            type="email"
            value={newUser.email}
            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
          />
          {errors.email && (
            <div className="error-text">{errors.email}</div>
          )}
        </div>

        <div>
          <input
            placeholder="Password"
            type="password"
            value={newUser.password}
            onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
          />
          {errors.password && (
            <div className="error-text">{errors.password}</div>
          )}
        </div>

        <div>
          <select
            value={newUser.role}
            onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
          >
            <option value="Admin">Admin</option>
            <option value="PM">PM</option>
            <option value="Team">Team</option>
          </select>
        </div>
        <button className="add-btn" onClick={addUser}>Add User</button>
      </div>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Id</th>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u, index) => (
            <tr key={u.id}>

              <td>{index + 1}</td>
              <td>
                {editingId === u.id ? (
                  <input
                    type="text"
                    value={editUser.name}
                    onChange={(e) =>
                      setEditUser({ ...editUser, name: e.target.value })
                    }
                  />
                ) : (
                  u.name
                )}
              </td>



              
              <td>
                {editingId === u.id ? (
                  <input
                    type="email"
                    value={editUser.email}
                    onChange={(e) =>
                      setEditUser({ ...editUser, email: e.target.value })
                    }
                  />
                ) : (
                  u.email
                )}
              </td>

              <td>
                {editingId === u.id ? (
                  <select
                    value={editUser.role}
                    onChange={(e) =>
                      setEditUser({ ...editUser, role: e.target.value })
                    }
                  >
                    <option value="Admin">Admin</option>
                    <option value="PM">PM</option>
                    <option value="Team">Team</option>
                  </select>
                ) : (
                  u.role
                )}
              </td>

              <td>
                {editingId === u.id ? (
                  <>
                    <button className="save-btn" onClick={() => saveEdit(u.id)}>Save</button>
                    <button className="cancel-btn" onClick={() => setEditingId(null)}>Cancel</button>
                  </>
                ) : (
                  <>
                    <button className="edit-btn" onClick={() => startEdit(u)}>Edit</button>
                    <button className="delete-btn" onClick={() => deleteUser(u.id)}>Delete</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}