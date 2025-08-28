// server.js
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MySQL connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || "mysql",  // Kubernetes service name
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_NAME || "landingdb",
  waitForConnections: true,
  connectionLimit: 10,  // Max simultaneous connections
  queueLimit: 0
});

// Promise wrapper for cleaner async/await
const db = pool.promise();

// Test database connection at startup
db.getConnection()
  .then(conn => {
    console.log("✅ Connected to MySQL");
    conn.release();
  })
  .catch(err => {
    console.error("❌ DB connection failed:", err);
  });

// Health check endpoint
app.get("/health", (req, res) => {
  res.send("Backend is running");
});

// Form submission route
app.post("/submit", async (req, res) => {
  const { firstName, lastName, email, address, phone } = req.body;

  if (!firstName || !lastName || !email || !address || !phone) {
    return res.status(400).send({ message: "All fields are required" });
  }

  try {
    const sql = `
      INSERT INTO submissions (firstName, lastName, email, address, phone)
      VALUES (?, ?, ?, ?, ?)
    `;
    await db.query(sql, [firstName, lastName, email, address, phone]);
    res.send({ message: "Submission saved!" });
  } catch (err) {
    console.error("❌ Error inserting:", err);
    res.status(500).send("Database error");
  }
});

// Optional: GET all submissions
app.get("/submissions", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM submissions ORDER BY id DESC");
    res.send(rows);
  } catch (err) {
    console.error("❌ Error fetching submissions:", err);
    res.status(500).send("Database error");
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Backend running on port ${PORT}`);
});
