import React, { useEffect, useState, useMemo, useCallback } from "react";
import axios from "axios";
import '../styles/SprintBoard.css';

export default function SprintPage() {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user")) || {};

  const authAxios = useMemo(
    () =>
      axios.create({
        baseURL: "http://localhost:5000/api",
        headers: { Authorization: `Bearer ${token}` },
      }),
    [token]
  );

  const [projects, setProjects] = useState([]);
  const [sprints, setSprints] = useState([]);
  const [form, setForm] = useState({
    project_id: "",
    name: "",
    start_date: new Date().toISOString().split("T")[0],
    end_date: "" ,
    duration: "1 week",
    comments: "",
  });

  const fetchSprints = useCallback(async () => {
    try {
      const resS = await authAxios.get("/sprints");
      const projectSprints = resS.data.filter((s) => !s.task_id);

      setSprints(
        projectSprints.map((s) => ({
          ...s,
          isEditing: false,
          comments: s.comments || "",
        }))
      );
    } catch (err) {
      console.error("Error fetching sprints:", err);
    }
  }, [authAxios]);

  
  useEffect(() => {
    const fetchAll = async () => {
      try {
        const resP = await authAxios.get("/my-projects");
        setProjects(resP.data);
        await fetchSprints();
      } catch (err) {
        console.error("Error fetching data:", err);
      }
    };
    fetchAll();
  }, [authAxios, fetchSprints]);

 
  useEffect(() => {
    if (!form.start_date || form.duration === "Custom") return;

    const weeks = parseInt(form.duration);
    if (isNaN(weeks)) return;

    const start = new Date(form.start_date);
    const end = new Date(start);
    end.setDate(start.getDate() + weeks * 7 - 1);

    setForm((prev) => ({
      ...prev,
      end_date: end.toISOString().split("T")[0],
    }));
  }, [form.start_date, form.duration]);

 
  const addSprint = async () => {
    if (!form.project_id || !form.name)
      return alert("Project and name required");
    if (!form.start_date || !form.end_date)
      return alert("Start and End date required");

    try {
      await authAxios.post("/sprints", {
        ...form,
        task_id: null, 
      });
      await fetchSprints(); 

      setForm({
        project_id: "",
        name: "",
        start_date: new Date().toISOString().split("T")[0],
        end_date: "",
        duration: "1 week",
        comments: "",
      });
    } catch (err) {
      console.error("Error adding sprint:", err);
    }
  };

  const deleteSprint = async (id) => {
    if (!window.confirm("Delete sprint?")) return;
    try {
      await authAxios.delete(`/sprints/${id}`);
      setSprints((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      console.error("Error deleting sprint:", err);
    }
  };

  const toggleEdit = (id) => {
    setSprints((prev) =>
      prev.map((s) => (s.id === id ? { ...s, isEditing: !s.isEditing } : s))
    );
  };

  const saveEdit = async (id) => {
    const sprint = sprints.find((s) => s.id === id);
    try {
      await authAxios.put(`/sprints/${id}`, { comments: sprint.comments });
      toggleEdit(id);
    } catch (err) {
      console.error("Error updating sprint:", err);
    }
  };

  const updateComment = (id, value) => {
    setSprints((prev) =>
      prev.map((s) => (s.id === id ? { ...s, comments: value } : s))
    );
  };

  const formatDate = (iso) =>
    iso ? new Date(iso).toISOString().split("T")[0] : "";

  return (
  
    <div className="sprint-container">
  {user.role === "admin" && (
    <div className="sprint-form">
      <select
        value={form.project_id}
        onChange={(e) => setForm({ ...form, project_id: e.target.value })}
      >
        <option value="">Select project</option>
        {projects.map((p) => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>

      <input
        placeholder="Sprint name"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
      />

      <select
        value={form.duration}
        onChange={(e) => setForm({ ...form, duration: e.target.value })}
      >
        <option>1 week</option>
        <option>2 weeks</option>
        <option>3 weeks</option>
        <option>4 weeks</option>
        <option>Custom</option>
      </select>

      <input
        type="date"
        value={form.start_date}
        onChange={(e) => setForm({ ...form, start_date: e.target.value })}
      />

      <input
        type="date"
        value={form.end_date}
        readOnly={form.duration !== "Custom"}
        min={form.start_date}
        onChange={(e) =>
          form.duration === "Custom" &&
          setForm({ ...form, end_date: e.target.value })
        }
      />

      <input
        placeholder="Comments / Progress"
        value={form.comments}
        style={{ width: "390px" }}
        onChange={(e) => setForm({ ...form, comments: e.target.value })}
      />

      <button className="add-btn" onClick={addSprint}>
        Add Sprint
      </button>
    </div>
  )}

  <h3>All Sprints</h3>
  <table className="sprint-table">
    <thead>
      <tr>
        <th>Project</th>
        <th>Sprint Name</th>
        <th>Start Date</th>
        <th>End Date</th>
        <th>Comments</th>
       <th>{user.role === 'admin' ? 'Actions' : '\u00A0'} </th>
      </tr>
    </thead>
    <tbody>
      {sprints.map((s) => (
        <tr key={s.id}>
          <td>{s.project_name}</td>
          <td>{s.name}</td>
          <td>{formatDate(s.start_date)}</td>
          <td>{formatDate(s.end_date)}</td>
          <td>
            {s.isEditing ? (
              <input
                type="text"
                value={s.comments}
                onChange={(e) => updateComment(s.id, e.target.value)}
              />
            ) : (
              s.comments
            )}
          </td>
          <td className="btns">
            
            {user.role === "admin" ? (
              s.isEditing ? (
                <>
                  <button className="save-btn" onClick={() => saveEdit(s.id)}>
                    Save
                  </button>
                  <button className="cancel-btn" onClick={() => toggleEdit(s.id)}>
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button className="edit-btn" onClick={() => toggleEdit(s.id)}>
                    Edit
                  </button>
                  <button className="delete-btn" onClick={() => deleteSprint(s.id)}>
                    Delete
                  </button>
                </>
              )
            ) : (
              '\u00A0'
            )}
          </td>
        </tr>
      ))}
    </tbody>
  </table>
</div>

  );
}
