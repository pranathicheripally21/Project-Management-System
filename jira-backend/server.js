const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const mysql = require("mysql2");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = 5000;
const JWT_SECRET ="my_super_secret_key";
app.use(cors());
app.use(bodyParser.json());
app.use(express.json());

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Pranathi123",
  database: "jira_clone"
});

db.connect(err => {
  if (err) { console.error("MySQL connection error:", err); process.exit(1); }
  console.log("Connected to MySQL database");
});


function generateToken(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: "2h" });
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token" });
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: "Invalid token" });
    req.user = user;
    next();
  });
}

function authorizeRoles(roles = []) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: "No user" });
    if (!roles.includes(req.user.role)) return res.status(403).json({ message: "Forbidden" });
    next();
  };
}

app.post("/api/login", (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: "Email and password required" });

  db.query("SELECT * FROM users WHERE email = ?", [email], (err, results) => {
    if (err) return res.status(500).json({ message: "Server error" });
    if (!results || results.length === 0) return res.status(401).json({ message: "Invalid credentials" });
    const user = results[0];
    const match = bcrypt.compareSync(password, user.password);
    if (!match) return res.status(401).json({ message: "Invalid credentials" });

    const token = generateToken(user);
    res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
  });
});

app.get("/api/users",authenticateToken, (req, res) => {
  const role = req.user.role;
  const filters= req.query.role;
  let sql;
  let params = [];
  if (role === "admin") {
    
    sql = "SELECT id, name, email, role, created_at FROM users";
    if(filters) {
      sql+= " Where LOWER(role) = LOWER(?)";
      params.push(filters);
    }
    sql+= " order by id desc";
  } else if (role === "pm") {
    
    sql = "SELECT id, name, email, role, created_at FROM users WHERE role='team' ORDER BY id DESC";
  } else {
    
    return res.status(403).json({ message: "Forbidden" });
  }

  db.query(sql, params, (err, results) => {
    if (err)
      return res.status(500).json({ message: "Error fetching users" });
    
      res.json(results);
  });
});


app.post("/api/users", authenticateToken, authorizeRoles(["admin"]), (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!email || !password || !role || !name) return res.status(400).json({ message: "name,email,password,role required" });

  const hashed = bcrypt.hashSync(password, 10);
  db.query("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)", [name, email, hashed, role], (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ message: "Email already exists" });
      return res.status(500).json({ message: "Error creating user" });
    }
    console.log("Incoming headers:", req.headers);
console.log("Incoming body:", req.body);
    res.json({ id: result.insertId, name, email, role });
  });
});

app.put("/api/users/:id", authenticateToken, authorizeRoles(["admin"]), (req, res) => {
  const userId = req.params.id;
  const { name, email, role } = req.body;
  if (!name || !email || !role) return res.status(400).json({ message: "name,email,role required" });

  db.query(
    "UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?",
    [name, email, role, userId],
    (err) => {
      if (err) {
        if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ message: "Email already exists" });
        return res.status(500).json({ message: "Error updating user" });
      }
      res.json({ id: userId, name, email, role });
    }
  );
});

app.delete("/api/users/:id", authenticateToken, authorizeRoles(["admin"]), (req, res) => {
  const userId = req.params.id;
  db.query("DELETE FROM users WHERE id = ?", [userId], (err) => {
    if (err) return res.status(500).json({ message: "Error deleting user" });
    res.json({ message: "User deleted successfully", id: userId });
  });
});

app.get("/api/users/team", authenticateToken, authorizeRoles(["admin","pm"]), (req,res) => {
  db.query("SELECT id, name, email, role FROM users WHERE role='team'", (err, results) => {
    if(err) return res.status(500).json({ message: "Error fetching team users" });
    res.json(results);
  });
});


app.get("/api/projects", authenticateToken, (req, res) => {
  const sql = "SELECT p.*, u.email AS owner_email FROM projects p LEFT JOIN users u ON p.created_by = u.id ORDER BY p.id DESC";
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ message: "Error fetching projects" });
    res.json(results);
  });
});

app.post("/api/projects", authenticateToken, (req, res) => {
  if(req.user.role === 'team') return res.status(403).json({ message: "Team cannot create project" });

  const { name, description, start_date, end_date } = req.body || {};
  if (!name) return res.status(400).json({ message: "Project name required" });

  const created_by = req.user.id;
  db.query(
    "INSERT INTO projects (name, description, start_date, end_date, created_by) VALUES (?, ?, ?, ?, ?)",
    [name, description || null, start_date || null, end_date || null, created_by],
    (err, result) => {
      if(err) return res.status(500).json({ message: "Error creating project" });
      res.json({ id: result.insertId, name, description, start_date, end_date, created_by });
    }
  );
});

app.put("/api/projects/:id", authenticateToken, authorizeRoles(["admin","pm"]), (req, res) => {
  const projectId = req.params.id;
  const { name, description, start_date, end_date } = req.body;
  if(!name) return res.status(400).json({ message: "Project name required" });

  db.query(
    "UPDATE projects SET name = ?, description = ?, start_date = ?, end_date = ? WHERE id = ?",
    [name, description || null, start_date || null, end_date || null, projectId],
    (err) => {
      if(err) return res.status(500).json({ message: "Error updating project" });
      res.json({ id: projectId, name, description, start_date, end_date });
    }
  );
});

app.delete("/api/projects/:id", authenticateToken, authorizeRoles(["admin","pm"]), (req, res) => {
  const projectId = req.params.id;
  db.query("DELETE FROM projects WHERE id = ?", [projectId], (err) => {
    if(err) return res.status(500).json({ message: "Error deleting project" });
    res.json({ message: "Project deleted successfully", id: projectId });
  });
});

app.post(
  "/api/projects/:projectId/members",
  authenticateToken,
  authorizeRoles(["admin", "pm"]),
  (req, res) => {
    const { projectId } = req.params;
    const { user_id } = req.body;

    if (!user_id) return res.status(400).json({ message: "User ID is required" });

    db.query("SELECT * FROM users WHERE id = ?", [user_id], (err, results) => {
      if (err) return res.status(500).json({ message: "Database error" });
      if (results.length === 0) return res.status(404).json({ message: "User not found" });

      const userToAssign = results[0];

      if (req.user.role === "pm" && userToAssign.role !== "team") {
        return res.status(403).json({ message: "PM can only assign Team Members" });
      }
      db.query(
        "SELECT * FROM project_members WHERE project_id = ? AND user_id = ?",
        [projectId, user_id],
        (err2, assigned) => {
          if (err2) return res.status(500).json({ message: "Database error" });
          if (assigned.length > 0) return res.status(400).json({ message: "User already assigned" });

          db.query(
            "INSERT INTO project_members (project_id, user_id) VALUES (?, ?)",
            [projectId, user_id],
            (err3) => {
              if (err3) return res.status(500).json({ message: "Failed to assign member" });
              res.json({ message: "Member assigned successfully", user: userToAssign });
            }
          );
        }
      );
    });
  }
);

app.delete("/api/projects/:projectId/members/:userId", authenticateToken, authorizeRoles(["admin","pm"]), (req, res) => {
  const { projectId, userId } = req.params;
 
  db.query("DELETE FROM project_members WHERE project_id=? AND user_id=?", [projectId, userId], (err, result) => {
    if(err) return res.status(500).json({ message: "Error removing member" });
    if (result.affectedRows === 0)
          return res.status(404).json({ message: "Member not found in this project" });
    res.json({ message: "Member removed successfully" });
  });
});


app.get("/api/projects/:projectId/members", authenticateToken, authorizeRoles(['admin', 'pm']), (req, res) => {
  const projectId = req.params.projectId;
  const role = req.query.role;
  let sql = `
    SELECT  u.id AS user_id, u.name, u.email, u.role
    FROM project_members pm
    JOIN users u ON pm.user_id = u.id
    WHERE pm.project_id = ?
  `;
  const params = [projectId];
  if(role) {
    sql+= " AND u.role = ?";
    params.push(role);
  }
  db.query(sql,params, (err, results) => {
    if(err) return res.status(500).json({ message: "Error fetching members" });
    res.json(results);
  });
});

app.get("/api/team-members", authenticateToken, authorizeRoles(["admin", "pm"]), (req, res) => {
  const sql = "SELECT id, name, email, role FROM users WHERE role = 'team'";
  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetching team members:", err);
      return res.status(500).json({ message: "Error fetching team members" });
    }
    res.json(results);
  });
});

app.get("/api/my-projects", authenticateToken, (req, res) => {
  const userId = req.user.id;
  const role = req.user.role;

  if (role === "admin") {
    db.query("SELECT * FROM projects ORDER BY id DESC", (err, results) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(results);
    });
  } else if (role === "pm") {
    const sql = `
      SELECT p.* 
      FROM projects p
      JOIN project_members pm ON p.id = pm.project_id
      WHERE pm.user_id = ?
      ORDER BY p.id DESC
    `;
    db.query(sql, [userId], (err, results) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(results);
    });
  } else if (role === "team") {
    const sql = `
      SELECT p.* 
      FROM projects p
      JOIN project_members pm ON p.id = pm.project_id
      WHERE pm.user_id = ?
      ORDER BY p.id DESC
    `;
    db.query(sql, [userId], (err, results) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(results);
    });
  } else {
    res.status(403).json({ error: "Access denied" });
  }
});

app.post("/api/projects/:id/assign", authenticateToken, (req, res) => {
  const projectId = req.params.id;
  const { userId } = req.body;
  const role = req.user.role;

  if (role === "admin") {
    
    db.query(
      "INSERT INTO project_members (project_id, user_id) VALUES (?, ?)",
      [projectId, userId],
      (err2) => {
        if (err2) return res.status(500).json({ error: "DB error" });
        res.json({ message: "User assigned successfully" });
      }
    );
  } else if (role === "pm") {
    
    db.query(
      "SELECT * FROM project_members WHERE project_id = ? AND user_id = ? AND role = 'pm'",
      [projectId, req.user.id],
      (err, results) => {
        if (err) return res.status(500).json({ error: "DB error" });
        if (results.length === 0)
          return res.status(403).json({ error: "Not authorized" });

        db.query(
          "INSERT INTO project_members (project_id, user_id) VALUES (?, ?)",
          [projectId, userId],
          (err2) => {
            if (err2) return res.status(500).json({ error: "DB error" });
            res.json({ message: "User assigned successfully" });
          }
        );
      }
    );
  } else {
    return res.status(403).json({ error: "Not authorized" });
  }
});

app.get("/my-tasks", authenticateToken, (req, res) => {
  if(req.user.role !== "team") return res.status(403).json({message: "Forbidden"});

  const sql = `
    SELECT t.*, p.name AS project_name 
    FROM tasks t
    JOIN projects p ON t.project_id = p.id
    WHERE t.assignee_id = ?
    ORDER BY t.id DESC
  `;
  db.query(sql, [req.user.id], (err, tasks) => {
    if(err) return res.status(500).json({message: "Error fetching tasks"});

    const taskIds = tasks.map(t => t.id);
    if(taskIds.length === 0) return res.json([]);

    db.query("SELECT * FROM subtasks WHERE task_id IN (?)", [taskIds], (err, subtasks) => {
      if(err) return res.status(500).json({message: "Error fetching subtasks"});

      const tasksWithSubtasks = tasks.map(task => ({
        ...task,
        subtasks: subtasks.filter(st => st.task_id === task.id)
      }));
      res.json(tasksWithSubtasks);
    });
  });
});

app.get("/api/my-tasks/:taskId/comments", authenticateToken, (req,res) => {
  const taskId = req.params.taskId;
  const userId = req.user.id;

  
  db.query("SELECT * FROM tasks WHERE id = ? AND assignee_id = ?", [taskId, userId], (err, tasks)=>{
    if(err || !tasks.length) return res.status(403).json({message: "Not allowed"});
    
    db.query("SELECT c.*, u.name AS author_name FROM comments c JOIN users u ON c.user_id = u.id WHERE c.task_id = ? ORDER BY c.created_at DESC", [taskId], (err, results)=>{
      if(err) return res.status(500).json({message: "Error fetching comments"});
      res.json(results);
    });
  });
});  

app.get("/api/sprints", authenticateToken, (req, res) => {
  const userId = req.user.id;
  const userRole = req.user.role;

  if (userRole === "admin") {
    const sql = `
      SELECT s.*, p.name AS project_name
      FROM sprints s
      LEFT JOIN projects p ON s.project_id = p.id
      ORDER BY s.id DESC
    `;
    db.query(sql, (err, results) => {
      if (err) return res.status(500).json({ message: "Error fetching sprints", error: err });
      res.json(results);
    });
  } else {
    const sql = `
      SELECT s.*, p.name AS project_name
      FROM sprints s
      INNER JOIN project_members pm ON pm.project_id = s.project_id
      LEFT JOIN projects p ON s.project_id = p.id
      WHERE pm.user_id = ?
      ORDER BY s.id DESC
    `;
    db.query(sql, [userId], (err, results) => {
      if (err) return res.status(500).json({ message: "Error fetching sprints", error: err });
      res.json(results);
    });
  }
});

app.post("/api/sprints", authenticateToken, authorizeRoles(["admin","pm"]), (req, res) => {
  const { project_id, task_id,name, start_date, end_date, comments } = req.body || {};
  if(!project_id || !name) return res.status(400).json({ message: "project_id and name required" });

  db.query(
    "INSERT INTO sprints (project_id, task_id, name, start_date, end_date, comments) VALUES (?, ?, ?, ?, ?, ?)",
    [project_id, task_id || null, name, start_date || null, end_date || null, comments || null],
    (err, result) => {
      if(err) return res.status(500).json({ message: "Error creating sprint" });
      res.json({ id: result.insertId, project_id, task_id: task_id || null, name, start_date, end_date, comments });
    }
  );
});

app.put("/api/sprints/:id", authenticateToken, authorizeRoles(["admin","pm"]), (req, res) => {
  const sprintId = req.params.id;
  const { comments } = req.body;
  db.query(
    "UPDATE sprints SET comments = ? WHERE id = ?",
    [comments, sprintId],
    (err) => {
      if(err) return res.status(500).json({ message: "Error updating sprint" });
      res.json({ id: sprintId, comments });
    }
  );
});

app.delete("/api/sprints/:id", authenticateToken, authorizeRoles(["admin","pm"]), (req, res) => {
  const sprintId = req.params.id;
  db.query("DELETE FROM sprints WHERE id = ?", [sprintId], (err) => {
    if(err) return res.status(500).json({ message: "Error deleting sprint" });
    res.json({ message: "Sprint deleted successfully", id: sprintId });
  });
});

app.post("/tasks/:taskId/sprints", (req, res) => {
  const { taskId } = req.params;
  const { sprint_name, sprint_start_date, sprint_end_date, sprint_comments } = req.body;

  db.query(
    "INSERT INTO task_sprints (task_id, sprint_name, sprint_start_date, sprint_end_date, sprint_comments) VALUES (?, ?, ?, ?, ?)",
    [taskId, sprint_name, sprint_start_date, sprint_end_date, sprint_comments],
    (err, result) => {
      if (err) {
        console.error("Error creating task sprint:", err);
        return res.status(500).json({ error: "Failed to create sprint for task" });
      }
      res.json({ message: "Task sprint created successfully", id: result.insertId });
    }
  );
});


app.get("/tasks/:taskId/sprints", (req, res) => {
  const { taskId } = req.params;

  db.query(
    "SELECT * FROM task_sprints WHERE task_id = ?",
    [taskId],
    (err, results) => {
      if (err) {
        console.error("Error fetching task sprints:", err);
        return res.status(500).json({ error: "Failed to fetch task sprints" });
      }
      res.json(results);
    }
  );
});

app.delete("/task-sprints/:id", (req, res) => {
  const { id } = req.params;

  db.query("DELETE FROM task_sprints WHERE id = ?", [id], (err, result) => {
    if (err) {
      console.error("Error deleting task sprint:", err);
      return res.status(500).json({ error: "Failed to delete task sprint" });
    }
    res.json({ message: "Task sprint deleted successfully" });
  });
});



app.get("/api/backlog/:projectId/tasks", authenticateToken, (req, res) => {
  const projectId = req.params.projectId;
  const userId = req.user.id;
  const role = req.user.role;
  const checkMembershipSql = "SELECT * FROM project_members WHERE project_id = ? AND user_id = ?";
  db.query(checkMembershipSql, [projectId, userId], (err, membership) => {
    if (err) {
      console.error("membership check err:", err);
      return res.status(500).json({ message: "Error checking project membership" });
    }

    if (membership.length === 0 && role !== "admin") {
      return res.status(403).json({ message: "You are not assigned to this project" });
    }

    let sql =
      "SELECT t.*, u.name AS assignee_name FROM tasks t LEFT JOIN users u ON t.assignee_id = u.id WHERE t.project_id = ?";
    const params = [projectId];

    if (role === "team") {
      sql += " AND t.assignee_id = ?";
      params.push(userId);
    }

    db.query(sql, params, (err, tasks) => {
      if (err) {
        console.error("fetch tasks err:", err);
        return res.status(500).json({ message: "Error fetching tasks" });
      }

      const taskIds = tasks.map((t) => t.id);
      if (taskIds.length === 0) return res.json([]);

      db.query("SELECT * FROM subtasks WHERE task_id IN (?)", [taskIds], (err, subtasks) => {
        if (err) {
          console.error("fetch subtasks err:", err);
          return res.status(500).json({ message: "Error fetching subtasks" });
        }

        db.query("SELECT * FROM sprints WHERE task_id IN (?)", [taskIds], (err, sprints) => {
          if (err) {
            console.error("fetch sprints err:", err);
            return res.status(500).json({ message: "Error fetching sprints" });
          }

          const tasksWith = tasks.map((task) => ({
            ...task,
            subtasks: subtasks.filter((st) => st.task_id === task.id),
            sprints: sprints.filter((sp) => sp.task_id === task.id),
          }));

          res.json(tasksWith);
        });
      });
    });
  });
});


 app.post("/api/backlog/:projectId/tasks", authenticateToken, (req, res) => {
  const projectId = req.params.projectId;
  const { title, assignee_id, description, status } = req.body || {};
  const userId = req.user.id;
  const role = req.user.role;

  if (!title) return res.status(400).json({ message: "Task title required" });

  
  const checkMembershipSql = "SELECT * FROM project_members WHERE project_id = ? AND user_id = ?";
  db.query(checkMembershipSql, [projectId, userId], (err, membership) => {
    if (err) return res.status(500).json({ message: "Error checking membership" });
    if (membership.length === 0 && role !== "admin")
      return res.status(403).json({ message: "You are not assigned to this project" });

    if (role === "team" && assignee_id != userId)
      return res.status(403).json({ message: "Team members cannot assign tasks to others" });

    db.query(
      "INSERT INTO tasks (project_id, title, description, assignee_id, status ) VALUES (?, ?, ?, ?, ?)",
      [projectId, title,description || "", assignee_id || null, status || "To Do"],
      (err, result) => {
        if (err) return res.status(500).json({ message: "Error creating task" });
        res.json({ id: result.insertId, project_id: projectId, title, assignee_id });
      }
    );
  });
});

app.put("/api/backlog/:projectId/tasks/:taskId", authenticateToken, (req, res) => {
  const { projectId, taskId } = req.params;
  const { status } = req.body; 
  const userId = req.user.id;
  const role = req.user.role;

  if (!status) return res.status(400).json({ message: "Status is required" });

  const checkTaskSql = "SELECT * FROM tasks WHERE id = ? AND project_id = ?";
  db.query(checkTaskSql, [taskId, projectId], (err, task) => {
    if (err) return res.status(500).json({ message: "DB error" });
    if (task.length === 0) return res.status(404).json({ message: "Task not found" });

    
    if (role === "team" && task[0].assignee_id !== userId)
      return res.status(403).json({ message: "You can't update this task" });

    
    const updateSql = "UPDATE tasks SET status = ? WHERE id = ?";
    db.query(updateSql, [status.charAt(0).toUpperCase()+status.slice(1), parseInt(taskId)], (err, result) => {
      if (err) {
         return res.status(500).json({ message: "Error updating task" });
      }
      if(result.affectedRows === 0) return res.status(404).json({message: "Task not found for this project"});
      res.json({ message: "Task status updated", taskId, status });
    });
  });
});


app.delete("/api/backlog/:projectId/tasks/:taskId", authenticateToken, (req, res) => {
  const { projectId, taskId } = req.params;
  const userId = req.user.id;
  const role = req.user.role;

  console.log("Delete request:", { projectId, taskId, role, userId });

  const checkSql = "SELECT * FROM tasks WHERE id = ? AND project_id = ?";
  db.query(checkSql, [taskId, projectId], (err, tasks) => {
    if (err) return res.status(500).json({ message: "DB error", error: err.message });
    if (tasks.length === 0) return res.status(404).json({ message: "Task not found" });
    const deleteCommentsSql = "DELETE FROM comments WHERE task_id = ?";
    db.query(deleteCommentsSql, [taskId], (err) => {
      if (err) return res.status(500).json({ message: "Error deleting comments", error: err.message });
      const deleteSql = "DELETE FROM tasks WHERE id = ?";
      db.query(deleteSql, [taskId], (err) => {
        if (err) return res.status(500).json({ message: "Error deleting task", error: err.message });
        res.json({ message: "Task deleted successfully", taskId });
      });
    });
  });
});

app.post("/api/backlog/:projectId/tasks/delete-multiple", authenticateToken, (req, res) => {
  const { projectId } = req.params;
  const { task_ids } = req.body;
  const userId = req.user.id;
  const role = req.user.role;

  if (!Array.isArray(task_ids) || task_ids.length === 0)
    return res.status(400).json({ message: "No tasks selected" });

  const checkSql = "SELECT * FROM tasks WHERE id IN (?) AND project_id = ?";
  db.query(checkSql, [task_ids, projectId], (err, tasks) => {
    if (err) return res.status(500).json({ message: "DB error", error: err.message });
    if (tasks.length === 0) return res.status(404).json({ message: "Tasks not found" });

    if (role === "team") {
      const unauthorized = tasks.some(t => t.assignee_id !== userId);
      if (unauthorized)
        return res.status(403).json({ message: "Some tasks cannot be deleted by you" });
    }

    const deleteCommentsSql = "DELETE FROM comments WHERE task_id IN (?)";
    db.query(deleteCommentsSql, [task_ids], (err) => {
      if (err) {
        
        return res.status(500).json({ message: "Error deleting related comments", error: err.message });
      }
   
      const deleteTasksSql = "DELETE FROM tasks WHERE id IN (?)";
      db.query(deleteTasksSql, [task_ids], (err, result) => {
        if (err) {
          console.error("Error deleting tasks:", err);
          return res.status(500).json({ message: "Error deleting tasks", error: err.message });
        }

        res.json({ message: "Tasks deleted successfully", deletedCount: result.affectedRows });
      });
    });
  });
});



app.post("/api/backlog/tasks/:taskId/subtasks", authenticateToken, (req, res) => {
  const taskId = req.params.taskId;
  const { title, assignee_id} = req.body || {};
  const userId = req.user.id;
  const role = req.user.role;

  if (!title) return res.status(400).json({ message: "Subtask title required" });

  db.query("SELECT * FROM tasks WHERE id = ?", [taskId, assignee_id], (err, results) => {
    if (err || !results.length) return res.status(404).json({ message: "Task not found" });
    const task = results[0];
    if (role === "team"  && task.assignee_id !== userId)
      return res.status(403).json({ message: "Not allowed" });

    db.query(
      "INSERT INTO subtasks (task_id, title) VALUES (?, ?)",
      [taskId, title|| null],
      (err, result) => {
        if (err) return res.status(500).json({ message: "Error creating subtask" });
        res.json({ id: result.insertId, task_id: taskId, title });
      }
    );
  });
});


app.put("/backlog/tasks/:taskId", authenticateToken, (req, res) => {
  const taskId = req.params.taskId;
  const { title,description, assignee_id,status, sprint_id } = req.body;
  db.query("SELECT * FROM tasks WHERE id = ?", [taskId], (err, results) => {
    if (err || !results.length) return res.status(404).json({ message: "Task not found" });
    const task = results[0];
    if (req.user.role === "team" && task.assignee_id !== req.user.id) {
      return res.status(403).json({ message: "Not allowed" });
    }

    db.query(
      "UPDATE tasks SET title = ?,description = ? ,assignee_id = ?,status = ? ,sprint_id = ? WHERE id = ?",
      [title || task.title,description || task.description ,assignee_id || task.assignee_id,status || task.status ,sprint_id || null, taskId],
      (err2) => {
        if (err2) return res.status(500).json({ message: "Error updating task" });
        res.json({ id: taskId, title: title || task.title, assignee_id: assignee_id || task.assignee_id, sprint_id: sprint_id || null });
      }
    );
  });
});

app.delete("/backlog/tasks/:taskId", authenticateToken, (req, res) => {
  const taskId = req.params.taskId;

  
  db.query("SELECT * FROM tasks WHERE id = ?", [taskId], (err, results) => {
    if(err || !results.length) return res.status(404).json({ message: "Task not found" });
    const task = results[0];

   
    if(req.user.role === 'team' && task.assignee_id !== req.user.id) return res.status(403).json({ message: "Not allowed" });

    db.query("DELETE FROM subtasks WHERE task_id = ?", [taskId], (err) => {
      if(err) return res.status(500).json({ message: "Error deleting subtasks" });

      db.query("DELETE FROM tasks WHERE id = ?", [taskId], (err2) => {
        if(err2) return res.status(500).json({ message: "Error deleting task" });
        res.json({ message: "Task deleted successfully", taskId });
      });
    });
  });
});


app.post("/api/backlog/tasks/:taskId/assign", authenticateToken, authorizeRoles(["admin","pm"]), (req, res) => {
  const {taskId} = req.params;
  const { assignee_id } = req.body;
  if (!assignee_id) return res.status(400).json({ message: "assignee_id required" });

  db.query(
    "UPDATE tasks SET assignee_id = ? WHERE id = ?",
    [assignee_id, taskId],
    (err, result) => {
      if (err) {
        console.error("Assign task error:", err); 
        return res.status(500).json({ message: "Error assigning task" });
      }
      res.json({ message: "Task assigned successfully", taskId, assignee_id });
      
    }
  );

});

app.get("/api/tasks/:taskId/comments", authenticateToken, (req, res) => {
  const taskId = req.params.taskId;
  db.query("SELECT c.*, u.name AS author_name FROM comments c JOIN users u ON c.user_id = u.id WHERE c.task_id = ? ORDER BY c.created_at DESC", [taskId], (err, results) => {
    if(err) return res.status(500).json({ message: "Error fetching comments" });
    res.json(results);
  });
});

app.post("/api/tasks/:taskId/comments", authenticateToken, (req, res) => {
  const taskId = req.params.taskId;
  const { content } = req.body;
  if(!content) return res.status(400).json({ message: "Comment content required" });

  db.query("SELECT * FROM tasks WHERE id = ?", [taskId], (err, results) => {
    if(err || !results.length) return res.status(404).json({ message: "Task not found" });
    const task = results[0];
    if(req.user.role === 'team' && task.assignee_id !== req.user.id) return res.status(403).json({ message: "Not allowed" });

    db.query("INSERT INTO comments (task_id, user_id, content) VALUES (?, ?, ?)", [taskId, req.user.id, content], (err, result) => {
      if(err) return res.status(500).json({ message: "Error adding comment" });
      res.json({ id: result.insertId, task_id: taskId, user_id: req.user.id, content });
    });
  });
});

app.put("/api/comments/:id", authenticateToken, (req, res) => {
  const commentId = req.params.id;
  const { content } = req.body;
  if(!content) return res.status(400).json({ message: "Content required" });

  db.query("SELECT * FROM comments WHERE id = ?", [commentId], (err, results) => {
    if(err || !results.length) return res.status(404).json({ message: "Comment not found" });
    const comment = results[0];
    if(req.user.role === 'team' && comment.user_id !== req.user.id) return res.status(403).json({ message: "Not allowed" });

    db.query("UPDATE comments SET content = ? WHERE id = ?", [content, commentId], (err) => {
      if(err) return res.status(500).json({ message: "Error updating comment" });
      res.json({ id: commentId, content });
    });
  });
});

app.delete("/api/comments/:id", authenticateToken, (req, res) => {
  const commentId = req.params.id;

  db.query("SELECT * FROM comments WHERE id = ?", [commentId], (err, results) => {
    if(err || !results.length) return res.status(404).json({ message: "Comment not found" });
    const comment = results[0];
    if(req.user.role === 'team' && comment.user_id !== req.user.id) return res.status(403).json({ message: "Not allowed" });

    db.query("DELETE FROM comments WHERE id = ?", [commentId], (err) => {
      if(err) return res.status(500).json({ message: "Error deleting comment" });
      res.json({ message: "Comment deleted successfully", id: commentId });
    });
  });
});


app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
