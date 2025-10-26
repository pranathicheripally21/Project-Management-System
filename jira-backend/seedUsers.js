const mysql = require("mysql2");
const bcrypt = require("bcrypt");

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Pranathi123",
  database: "jira_clone"
});

db.connect(err => {
  if (err) {
    console.error("MySQL connection error:", err);
    process.exit(1);
  }
  console.log("Connected to MySQL database");
});

const users = [
  { name: "Admin User", email: "admin@example.com", password: "admin123", role: "admin" },
  { name: "Project Manager", email: "pm@example.com", password: "pm123", role: "pm" },
  { name: "Team Member", email: "team@example.com", password: "team123", role: "team" }
];


users.forEach(u => {
  const hashed = bcrypt.hashSync(u.password, 10);
  db.query(
    "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE password=?, role=?",
    [u.name, u.email, hashed, u.role, hashed, u.role],
    (err, result) => {
      if (err) console.log("Error creating user:", u.email, err);
      else console.log("Created/Updated user:", u.email);
    }
  );
});

setTimeout(() => {
  db.end();
  console.log("Done seeding users");
}, 2000);
