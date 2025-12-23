const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");

const app = express();
const db = new sqlite3.Database("database.db");
const JWT_SECRET = "employee_jwt_secret";

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

// Create table
db.run(`
  CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT
  )
`);

// ================= REGISTER =================
app.post("/register", (req, res) => {
  const { username, password } = req.body;
  const hashedPassword = bcrypt.hashSync(password, 10);

  db.run(
    "INSERT INTO employees (username, password) VALUES (?, ?)",
    [username, hashedPassword],
    function (err) {
      if (err) {
        return res.json({ success: false, message: "User already exists" });
      }
      res.json({ success: true });
    }
  );
});

// ================= LOGIN =================
app.post("/login", (req, res) => {
  const { username, password } = req.body;

  db.get(
    "SELECT * FROM employees WHERE username = ?",
    [username],
    (err, user) => {
      if (!user || !bcrypt.compareSync(password, user.password)) {
        return res.json({ success: false, message: "Invalid credentials" });
      }

      const token = jwt.sign(
        { id: user.id, username: user.username },
        JWT_SECRET,
        { expiresIn: "1h" }
      );

      res.json({ success: true, token, username: user.username });
    }
  );
});

// ================= AUTH MIDDLEWARE =================
function verifyToken(req, res, next) {
  const token = req.headers["authorization"];
  if (!token) return res.status(401).json({ error: "No token" });

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(401).json({ error: "Invalid token" });
    req.user = decoded;
    next();
  });
}

// ================= PROTECTED ROUTE =================
app.get("/profile", verifyToken, (req, res) => {
  res.json({ username: req.user.username });
});

app.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});
