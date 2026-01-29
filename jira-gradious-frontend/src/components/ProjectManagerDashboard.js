import React, { useEffect, useState } from "react";
import axios from "axios";

export default function PMDashboard() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [teamMembers, setTeamMembers] = useState([]);
  const [selectedMember, setSelectedMember] = useState("");

  const [backlog, setBacklog] = useState({ title: "", description: "" });
  const [sprint, setSprint] = useState({ sprint_name: "", start_date: "", end_date: "" });

  const token = localStorage.getItem("token");
  const baseURL = "http://localhost:5000/api";

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const res = await axios.get(`${baseURL}/pm/projects`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setProjects(res.data);
      } catch (err) {
        console.error("Error fetching projects:", err);
      }
    };
    fetchProjects();
  }, [token]);

  useEffect(() => {
    const fetchTeamMembers = async () => {
      try {
        const res = await axios.get(`${baseURL}/users`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const teams = res.data.filter((u) => u.role === "team");
        setTeamMembers(teams);
      } catch (err) {
        console.error("Error fetching team members:", err);
      }
      
    };
    fetchTeamMembers();
  }, [token]);

  const assignMember = async () => {
    if (!selectedProject || !selectedMember) return alert("Select a project and a team member");

    try {
      await axios.post(
        `${baseURL}/projects/${selectedProject.id}/members`,
        { user_id: selectedMember },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const assignedMember = teamMembers.find((m) => m.id === Number(selectedMember));
      setProjects(prev => prev.map(p => p.id === selectedProject.id 
        ? { ...p, members: [ ...(p.members || []), assignedMember]} : p
      ));
      setSelectedMember(""); 
    } catch (err) {
      console.error("Error assigning member:", err);
    }
  };

  const handleBacklogSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProject) return alert("Select a project first!");
    try {
      await axios.post(`${baseURL}/projects/${selectedProject.id}/backlog`, backlog, {
        headers: { Authorization: `Bearer ${token}` },
      });
      alert("Backlog created!");
      setBacklog({ title: "", description: "" });
    } catch (err) {
      console.error(err);
    }
  };

  const handleSprintSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProject) return alert("Select a project first!");
    try {
      await axios.post(`${baseURL}/projects/${selectedProject.id}/sprint`, sprint, {
        headers: { Authorization: `Bearer ${token}` },
      });
      alert("Sprint created!");
      setSprint({ sprint_name: "", start_date: "", end_date: "" });
    } catch (err) {
      console.error(err);
    }
  };

  
  return (
    <div className="pm-dashboard">
      <h2>Project Manager Dashboard</h2>

     
      <div className="project-list">
        <h3>Your Projects</h3>
       
        {projects.length === 0 ? (
          <p>No projects assigned yet.</p>
        ) : (
          <ul>
            {projects.map((proj) => (
              <li
                key={proj.id}
                onClick={() => setSelectedProject(proj)}
                className={selectedProject?.id === proj.id ? "selected" : ""}
              >
                {proj.project_name}
                <div>
                  Team: {" "}
                  {proj.members && proj.members.length > 0 ? proj.members.map((m) => m.name).join(", ") : "No members assigned"}
                </div>
              {proj.backlogs && proj.backlogs.length > 0 && (
      <div>
        <h5>Backlogs:</h5>
        <ul>
          {proj.backlogs.map((b) => (
            <li key={b.id}>
              <strong>{b.title}</strong>: {b.description}
            </li>
          ))}
        </ul>
      </div>
    )}



              </li>
            ))}
          </ul>
        )}
      </div>

     
      {selectedProject && (
        <div className="forms-container">
          <h3>Manage Project: {selectedProject.project_name}</h3>

          
          <div className="form-section">
            <h4>Assign Team Member</h4>
            <select
              value={selectedMember}
              onChange={(e) => setSelectedMember(e.target.value)}
            >
              <option value="">-- Select Team Member --</option>
              {teamMembers.map((tm) => (
              
                <option key={tm.id} value={tm.id}>
                  {tm.name}

                </option>
              ))}
            </select>
            <button onClick={assignMember}>Assign</button>
          </div>
              
          <div className="form-section">
            <h4>Create Backlog</h4>
            <form onSubmit={handleBacklogSubmit}>
              <input
                type="text"
                placeholder="Title"
                value={backlog.title}
                onChange={(e) => setBacklog({ ...backlog, title: e.target.value })}
              />
              <textarea
                placeholder="Description"
                value={backlog.description}
                onChange={(e) => setBacklog({ ...backlog, description: e.target.value })}
              />
              <button type="submit">Add Backlog</button>
            </form>
          </div>

          <div className="form-section">
            <h4>Create Sprint</h4>
            <form onSubmit={handleSprintSubmit}>
              <input
                type="text"
                placeholder="Sprint Name"
                value={sprint.sprint_name}
                onChange={(e) => setSprint({ ...sprint, sprint_name: e.target.value })}
              />
              <input
                type="date"
                value={sprint.start_date}
                onChange={(e) => setSprint({ ...sprint, start_date: e.target.value })}
              />
              <input
                type="date"
                value={sprint.end_date}
                onChange={(e) => setSprint({ ...sprint, end_date: e.target.value })}
              />
              <button type="submit">Add Sprint</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
