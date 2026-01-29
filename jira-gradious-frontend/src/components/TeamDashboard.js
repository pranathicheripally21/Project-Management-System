import React, { useState, useEffect } from "react";
import axios from "axios";

export default function TeamDashboard() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const token = localStorage.getItem("token");
  const baseURL = "http://localhost:5000/api";

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const res = await axios.get(`${baseURL}/my-projects`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setProjects(res.data);
      } catch (err) {
        console.error("Error fetching projects:", err);
      }
    };
    if (token) fetchProjects();
  }, [token]);

  useEffect(() => {
    if (!selectedProject) return;

    const fetchTasks = async () => {
      try {
        const res = await axios.get(
          `${baseURL}/backlog/${selectedProject.id}/tasks`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setTasks(res.data);
      } catch (err) {
        console.error("Error fetching tasks:", err);
      }
    };
    fetchTasks();
  }, [selectedProject, token]);

  return (
    <div style={{ display: "flex", padding: "20px" }}>
    
      <div style={{ width: "30%", marginRight: "20px" }}>
        <h2>My Projects</h2>
        <ul>
          {projects.length === 0 ? (
            <p>No projects assigned yet.</p>
          ) : (
            projects.map((proj) => (
              <li
                key={proj.id}
                style={{
                  cursor: "pointer",
                  margin: "10px 0",
                  fontWeight:
                    selectedProject?.id === proj.id ? "bold" : "normal",
                }}
                onClick={() => setSelectedProject(proj)}
              >
                {proj.name}
              </li>
            ))
          )}
        </ul>
      </div>

      <div style={{ width: "70%" }}>
        {selectedProject ? (
          <>
            <h2>Tasks for: {selectedProject.name}</h2>
            {tasks.length === 0 ? (
              <p>No tasks assigned to you yet.</p>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th style={{ border: "1px solid #ccc", padding: "8px" }}>
                      Task Name
                    </th>
                    <th style={{ border: "1px solid #ccc", padding: "8px" }}>
                      Description
                    </th>
                    <th style={{ border: "1px solid #ccc", padding: "8px" }}>
                      Status
                    </th>
                    <th style={{ border: "1px solid #ccc", padding: "8px" }}>
                      Subtasks
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task) => (
                    <tr key={task.id}>
                      <td
                        style={{
                          border: "1px solid #ccc",
                          padding: "8px",
                          verticalAlign: "top",
                        }}
                      >
                        {task.title}
                      </td>
                      <td
                        style={{
                          border: "1px solid #ccc",
                          padding: "8px",
                          verticalAlign: "top",
                        }}
                      >
                        {task.description}
                      </td>
                      <td
                        style={{
                          border: "1px solid #ccc",
                          padding: "8px",
                          verticalAlign: "top",
                        }}
                      >
                        {task.status}
                      </td>
                      <td
                        style={{
                          border: "1px solid #ccc",
                          padding: "8px",
                          verticalAlign: "top",
                        }}
                      >
                        {task.subtasks && task.subtasks.length > 0 ? (
                          <table
                            style={{
                              width: "100%",
                              borderCollapse: "collapse",
                              marginTop: "5px",
                            }}
                          >
                            <thead>
                              <tr>
                                <th
                                  style={{
                                    border: "1px solid #ddd",
                                    padding: "4px",
                                  }}
                                >
                                  Subtask Name
                                </th>
                                <th
                                  style={{
                                    border: "1px solid #ddd",
                                    padding: "4px",
                                  }}
                                >
                                  Status
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {task.subtasks.map((st) => (
                                <tr key={st.id}>
                                  <td
                                    style={{
                                      border: "1px solid #ddd",
                                      padding: "4px",
                                    }}
                                  >
                                    {st.title}
                                  </td>
                                  <td
                                    style={{
                                      border: "1px solid #ddd",
                                      padding: "4px",
                                    }}
                                  >
                                    {st.status}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <span>No subtasks</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        ) : (
          <p>Select a project to see tasks.</p>
        )}
      </div>
    </div>
  );
}
