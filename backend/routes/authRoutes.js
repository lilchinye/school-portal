const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const verifyToken = require("../middleware/authMiddleware");
const checkRole = require("../middleware/roleMiddleware");

// REGISTER
router.post("/register", async (req, res) => {
  const { email, password, role } = req.body;

  try {
    const check = await pool.query(
      "SELECT * FROM users WHERE email=$1",
      [email]
    );

    if (check.rows.length > 0) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      "INSERT INTO users (email, password, role) VALUES ($1,$2,$3) RETURNING id,email,role",
      [email, hashedPassword, role]
    );

    const user = result.rows[0];

    // ✅ CREATE STUDENT PROFILE ONLY HERE
    if (role && role.toLowerCase() === "student") {
      await pool.query(
        "INSERT INTO students (user_id, full_name, matric_no, department, level) VALUES ($1,$2,$3,$4,$5)",
        [
          user.id,
          "New Student",
          `MAT-${user.id}`,
          "Not Assigned",
          "100"
        ]
      );
    }

    res.json({
      message: "User created",
      user
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});


// LOGIN
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await pool.query(
      "SELECT * FROM users WHERE email=$1",
      [email]
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      "secretkey123",
      { expiresIn: "1h" }
    );

    res.json({
      message: "Login successful",
      token,
      role: user.role
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});


// PROFILE (USER)
router.get("/profile", verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, email, role FROM users WHERE id=$1",
      [req.user.id]
    );

    res.json(result.rows[0]);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});


// ADMIN ONLY
router.get("/admin", verifyToken, checkRole("admin"), (req, res) => {
  res.json({
    message: "Welcome Admin",
    user: req.user
  });
});


// STUDENT PROFILE
router.get("/student/profile", verifyToken, checkRole("student"), async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM students WHERE user_id=$1",
      [req.user.id]
    );

    res.json(result.rows[0]);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;