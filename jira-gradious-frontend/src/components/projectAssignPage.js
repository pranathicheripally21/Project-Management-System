
import React, { useState, useEffect } from "react";
import axios from "axios";
import { useParams } from "react-router-dom";

export default function AssignMembers() {
  const { projectId } = useParams();
  const [members, setMembers] = useState([]); 
  const [assigned, setAssigned] = useState([]); 
  const [selectedUser, setSelectedUser] = useState("");
  const token = localStorage.getItem("token");

  useEffect(() => {
    axios.get("http://localhost:5000/api/users/team", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setMembers(res.data))
    .catch(err => console.error(err));
    axios.get(`http://localhost:5000/api/projects/${projectId}/members`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setAssigned(res.data))
    .catch(err => console.error(err));
  }, [projectId, token]);

  const assignMember = () => {
    if(!selectedUser) return;
    axios.post(
      `http://localhost:5000/api/projects/${projectId}/members`,
      { user_id: Number(selectedUser) },
      { headers: { Authorization: `Bearer ${token}` } }
    )
    .then(res => {
      const member = members.find(m => m.id === Number(selectedUser));
      if(member) setAssigned(prev => [...prev, member]);
      setSelectedUser("");
    })
    .catch(err => {
      console.error("Failed to assign member", err);
      alert(err.response?.data?.message || "Error assigning member");
    });
  };

  return (
    <div>
      <h3>Assign Members to Project {projectId}</h3>

      <select value={selectedUser} onChange={e => setSelectedUser(e.target.value)}>
        <option value="">Select member</option>
        {members
          .filter(m => !assigned.some(a => a.id === m.id))
          .map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
      </select>
      <button onClick={assignMember}>Assign</button>

      <h4>Already Assigned Members:</h4>
      <ul>
        {assigned.map(a => <li key={a.id}>{a.name}</li>)}
      </ul>
    </div>
  );
}
