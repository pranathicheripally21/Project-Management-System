import  { useEffect, useState, useCallback , useMemo} from "react";
import axios from "axios";
import '../styles/ProjectPage.css';
import { useAuth } from "../context/AuthContext";


const API = axios.create({
  baseURL: "http://localhost:5000/api",
});

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [newProject, setNewProject] = useState({name:"", description:""});
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [members, setMembers] = useState({}); 
  const [selectedUsers, setSelectedUsers] = useState({});
  const [users, setUsers] = useState([]);
  const { user } = useAuth();
  const token = localStorage.getItem("token");
  const { role } = JSON.parse(localStorage.getItem("user")) || {};

  const [openMembersProjectId, setOpenMembersProjectId] = useState(null);


const assignableUsers = useMemo(() => {
  if (!user) return [];
  if (user.role === "admin") { return users.filter(u => u.role.toLowerCase() === "pm");
  }
  if (user.role === "pm") { return users.filter(u => u.role.toLowerCase() === "team");
}
  return [];
 }, [users, user]);

const removeMember = async (projectId, userId) => {
  try {
    await API.delete(`/projects/${projectId}/members/${userId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setMembers((prev) => ({
      ...prev,
      [projectId]: prev[projectId].filter((m) => m.user_id !== userId),
    }));
  } catch (err) {
    console.error("Failed to remove member", err);
  }

};

 const fetchProjects = useCallback(async () => {
  try {
    let res;
    if (user?.role === "admin") {
      
      res = await API.get("/projects", {
        headers: { Authorization: `Bearer ${token}` },
      });
    } else {
      
      res = await API.get("/my-projects", {
        headers: { Authorization: `Bearer ${token}` },
      });
    }
    setProjects(res.data);
  } catch (err) {
    console.error("Failed to fetch projects", err);
  }
}, [token, user]);



  useEffect(() => {
    fetchProjects();
    if (user?.role === "admin" || user?.role==="pm"){
    fetchUsers();
    }
  }, [fetchProjects, user]);

  
  


  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:5000/api/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(res.data);
    } catch (err) {
      console.error("Failed to fetch users", err);
    }
  };

  
  const fetchMembers = async (projectId) => {
    try {
      const res = await API.get(`/projects/${projectId}/members`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMembers((prev) => ({ ...prev, [projectId]: res.data }));
    } catch (err) {
      console.error("Failed to fetch members", err);
    }
  };

  const assignMember = async (projectId, userId) => {
  if (!userId) return alert("Select a user to assign");
  try {
    const res = await API.post(
      `/projects/${projectId}/members`,
      { user_id: Number(userId) },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log("Assigned:", res.data);
    setSelectedUsers(prev => ({ ...prev, [projectId]: "" })); 
    fetchMembers(projectId); 
  
  } catch (err) {
    console.error("Failed to assign member", err.message);
  }
};

  const addProject = async () => {
    if (!newProject.name.trim()) return alert("Project name required");
    try {
      await API.post(
        "/projects",
        { name: newProject.name, description: newProject.description},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNewProject({name: "", description: ""});
      fetchProjects();
    } catch (err) {
      console.error("Failed to add project", err);
    }
  };

  const deleteProject = async (id) => {
    const confirmDelete = window.confirm("Are you sure you want to delete this project?");
    if(!confirmDelete) return;
    try {
      await API.delete(`/projects/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchProjects();
    } catch (err) {
      console.error("Failed to delete project", err);
    }
  };

  const startEdit = (id, name) => {
    setEditingId(id);
    setEditName(name);
  };

  const saveEdit = async (id) => {
    try {
      await API.put(
        `/projects/${id}`,
        { name: editName },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEditingId(null);
      setEditName("");
      fetchProjects();
    } catch (err) {
      console.error("Failed to update project", err);
    }
  };

  return (
    <div className="project-container">
      <h2>Projects</h2>
    {role === "admin" && (
  <div className="project-form">
    <input
      type="text"
      placeholder="Enter project name"
      value={newProject.name}
      onChange={(e) => setNewProject(prev => ({...prev, name: e.target.value}))}
      style={{ padding: "5px", marginRight: "10px", width: "400px" }}
    />
    <input
    type="text"
    placeholder="Enter project description"
    value={newProject.description}
    onChange={(e) => setNewProject(prev => ({ ...prev, description: e.target.value }))}
    style={{ padding: "5px", marginRight: "10px", width: "400px" }}
  />
    <button className="add-btn" onClick={addProject}>Add Project</button>
  </div>
)}


      {openMembersProjectId && members[openMembersProjectId] && (
  <div className="members-sidebar">
    <div className="sidebar-header">
      <h3>Assigned Members</h3>
      <button onClick={() => setOpenMembersProjectId(null)}>Close</button>
    </div>
    <ul>
      {members[openMembersProjectId].map((m) => (
        <li key={m.user_id}>
          {m.name} ({m.role})
          <button
            onClick={() => removeMember(openMembersProjectId, m.user_id)}
            style={{ marginLeft: "5px" }}
          >
            Remove
          </button>
        </li>
      ))}
    </ul>
  </div>
)}


      <table className="projects-table">
  <thead>
    <tr>
      <th>ID</th>
      <th>Project Name</th>
      <th>Description</th>
      {(role === "admin" || role ==="pm") && <th>Actions</th>}
      {(role === "admin" || role === "pm") && <th>Assign</th>}
    </tr>
  </thead>
  
  <tbody>
  {projects.map((p, index) => (
    <tr key={p.id}>
      <td>{index + 1}</td>
      <td>
        {editingId === p.id ? (
          <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} />
        ) : (
          p.name
        )}
      </td>
      <td>{p.description || "-"}</td>

      {role === "admin" && (
        <td>
          {editingId === p.id ? (
            <>
              <button className="save-btn" onClick={() => saveEdit(p.id)}>Save</button>
              <button className="cancel-btn" onClick={() => setEditingId(null)}>Cancel</button>
            </>
          ) : (
            <>
              <button className="edit-btn" onClick={() => startEdit(p.id, p.name)}>Edit</button>
              <button className="delete-btn" onClick={() => deleteProject(p.id)}>Delete</button>
            </>
          )}
        </td>
      )}

      {(role === "admin" || role === "pm") && (
        <td>
          <button
            className="members-btn"
            onClick={() => {
              if (openMembersProjectId === p.id) {
                setOpenMembersProjectId(null);
              } else {
                fetchMembers(p.id);
                setOpenMembersProjectId(p.id);
              }
            }}
          >
            Members
          </button>
        </td>
      )}      
     
      {(role === "admin" || role === "pm") && (
        <td>
          <select
            value={selectedUsers[p.id] || ""}
            onChange={(e) =>
              setSelectedUsers((prev) => ({ ...prev, [p.id]: e.target.value }))
            }
          >
            <option value="">-- Select {role === "admin" ? "PM" : "Team Member"} --</option>
            {assignableUsers
              .filter((u) => !members[p.id]?.some((m) => m.user_id === u.id))
              .map(u => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
          </select>
          <button onClick={() => assignMember(p.id, selectedUsers[p.id])}>Assign</button>
        </td>
      )}
    </tr>
  ))}
</tbody>

</table>

    </div>
  );
}
