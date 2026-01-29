import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import "../styles/Backlog.css";
import { FaTrash, FaChevronRight, FaChevronDown } from "react-icons/fa";

export default function BacklogPage() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [expandedTasks, setExpandedTasks] = useState([]);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showSubtaskModal, setShowSubtaskModal] = useState(false);
  const [currentTaskForSubtask, setCurrentTaskForSubtask] = useState(null);
  const [taskForm, setTaskForm] = useState({ title: "", description: "", status: "todo", assignee_id: "" });
  const [subtaskForm, setSubtaskForm] = useState({ title: "" });
  const [projectTMs, setProjectTMs] = useState([]);
  const [selectedTasks, setSelectedTasks] = useState([]);
  const { id: userId, role } = JSON.parse(localStorage.getItem("user")) || {};


  const token = localStorage.getItem("token");
  const base = "http://localhost:5000";

  const fetchTasks = useCallback((projectId) => {
  if (!projectId) return setTasks([]);
  axios
    .get(`${base}/api/backlog/${projectId}/tasks`, { headers: { Authorization: `Bearer ${token}` } })
    .then((res) => {
      let taskList = res.data || [];
      if (role === "team") {
        taskList = taskList.filter(t => t.assignee_id === userId); 
      }
      setTasks(taskList);
    })
    .catch((err) => console.error("fetch tasks:", err));
}, [token, role, userId]);


  useEffect(() => {
    axios
      .get(`${base}/api/my-projects`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        setProjects(res.data || []);
        if (res.data?.length > 0) setSelectedProject(res.data[0].id);
      })
      .catch((err) => console.error("fetch projects:", err));
  }, [token]);

  useEffect(() => {
    if (!selectedProject) return;
    fetchTasks(selectedProject);
    axios
      .get(`${base}/api/team-members`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setProjectTMs(res.data || []))
      .catch((err) => console.error("fetch project TMs:", err));
  }, [selectedProject, token, fetchTasks]);

  const openTaskModal = () => setShowTaskModal(true);
  const closeTaskModal = () => {
    setShowTaskModal(false);
    setTaskForm({ title: "", description: "", status: "todo", assignee_id: "" });
  };

  const openSubtaskModal = (task) => {
    setCurrentTaskForSubtask(task);
    setSubtaskForm({ title: "" });
    setShowSubtaskModal(true);
  };
  const closeSubtaskModal = () => {
    setShowSubtaskModal(false);
    setCurrentTaskForSubtask(null);
    setSubtaskForm({ title: "" });
  };

  const handleStatusChange = (taskId, newStatus) => {
    if (!selectedProject) return;
    axios
      .put(`${base}/api/backlog/${selectedProject}/tasks/${taskId}`, { status: newStatus }, { headers: { Authorization: `Bearer ${token}` } })
      .then(() => fetchTasks(selectedProject))
      .catch((err) => console.error("update status:", err));
  };

  const createTask = () => {
    if (!taskForm.title) return alert("Task title required");
    axios
      .post(`${base}/api/backlog/${selectedProject}/tasks`, taskForm, { headers: { Authorization: `Bearer ${token}` } })
      .then(() => { closeTaskModal(); fetchTasks(selectedProject); })
      .catch((err) => console.error("create task:", err));
  };

  const createSubtask = () => {
    if (!subtaskForm.title) return alert("Subtask title required");
    axios
      .post(`${base}/api/backlog/tasks/${currentTaskForSubtask.id}/subtasks`, subtaskForm, { headers: { Authorization: `Bearer ${token}` } })
      .then(() => { closeSubtaskModal(); fetchTasks(selectedProject); })
      .catch((err) => console.error("create subtask:", err));
  };

  const toggleTaskSelect = (taskId) => {
    setSelectedTasks(prev => prev.includes(taskId) ? prev.filter(id => id !== taskId) : [...prev, taskId]);
  };

  const deleteTasks = () => {
    if (selectedTasks.length === 0) return alert("Select task(s) to delete");
    if (!window.confirm("Delete selected task(s)?")) return;

    if (selectedTasks.length === 1) {
      const taskId = selectedTasks[0];
      axios.delete(`${base}/api/backlog/${selectedProject}/tasks/${taskId}`, { headers: { Authorization: `Bearer ${token}` } })
        .then(() => { setSelectedTasks([]); fetchTasks(selectedProject); })
        .catch((err) => console.error("delete task:", err));
    } else {
      axios.post(`${base}/api/backlog/${selectedProject}/tasks/delete-multiple`, { task_ids: selectedTasks.map(id => Number(id)) }, { headers: { Authorization: `Bearer ${token}` } })
        .then(() => { setSelectedTasks([]); fetchTasks(selectedProject); })
        .catch((err) => console.error("delete tasks:", err));
    }
  };
 


  const toggleExpand = (taskId) => {
    setExpandedTasks(prev => prev.includes(taskId) ? prev.filter(id => id !== taskId) : [...prev, taskId]);
  };

  return (
    <div className="backlog-container">
      <h2>Backlog</h2>

      <div className="backlog-form">
        <label>Select Project:</label>
        <select value={selectedProject || ""} onChange={(e) => { const projectId = parseInt(e.target.value); setSelectedProject(projectId); fetchTasks(projectId); }}>
          <option value="">-- Select --</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {selectedProject && role !== "team" && (<button className="add-btn" onClick={openTaskModal}>+ Create Task</button> )}
      </div>

      <table className="tasks-table">
        <thead>
          <tr>
            <th></th>
            <th></th>
            <th>Task Name</th>
            <th>Description</th>
            <th>Status</th>
            <th>
              Assignee
              <FaTrash className="delete-icon" onClick={deleteTasks} title="Delete selected task(s)" />
            </th>
          </tr>
        </thead>
        <tbody>
          {tasks.map(task => (
            <React.Fragment key={task.id}>
              <tr>
                <td><input type="checkbox" checked={selectedTasks.includes(task.id)} onChange={() => toggleTaskSelect(task.id)} /></td>
                <td onClick={() => toggleExpand(task.id)} style={{ cursor: "pointer" }}>
                  {expandedTasks.includes(task.id) ? <FaChevronDown /> : <FaChevronRight />}
                </td>
                <td>{task.title}</td>
                <td>{task.description}</td>
                <td>
                  <select value={task.status} onChange={(e) => handleStatusChange(task.id, e.target.value)}>
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </td>
                <td>
                  {task.assignee_name || "-"} 
                  <button className="subtask-btn" onClick={() => openSubtaskModal(task)}>+ Subtask</button>
                </td>
              </tr>

              {expandedTasks.includes(task.id) && task.subtasks?.map(sub => (
                <tr key={sub.id} className="subtask-row">
                  <td></td>
                  <td></td>
                  <td>- {sub.title}</td>
                  <td></td>
                  <td>-</td>
                  <td>{sub.assignee_name || "-"}</td>
                </tr>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>

      {showTaskModal && (
        <div className="modal-overlay" onClick={closeTaskModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h4>Create Task</h4>
            <label>Task Name</label>
            <input value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
            <label>Description</label>
            <textarea value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
            <label>Status</label>
            <select value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })}>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Done</option>
            </select>
            <label>Assign To</label>
            <select value={taskForm.assignee_id} onChange={(e) => setTaskForm({ ...taskForm, assignee_id: e.target.value })}>
              <option value="">-- Select TM --</option>
              {projectTMs.map(tm => <option key={tm.id} value={tm.id}>{tm.name}</option>)}
            </select>
            <div className="modal-buttons">
              <button className="create-btn" onClick={createTask}>Create</button>
              <button className="cancel-btn" onClick={closeTaskModal}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {showSubtaskModal && (
        <div className="modal-overlay" onClick={closeSubtaskModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h4>Create Subtask for "{currentTaskForSubtask?.title}"</h4>
            <label>Subtask Name</label>
            <input value={subtaskForm.title} onChange={(e) => setSubtaskForm({ ...subtaskForm, title: e.target.value })} />
            <div className="modal-buttons">
              <button className="create-btn" onClick={createSubtask}>Create</button>
              <button className="cancel-btn" onClick={closeSubtaskModal}>Cancel</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
