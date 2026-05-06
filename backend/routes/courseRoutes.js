const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const verifyToken = require("../middleware/authMiddleware");
const checkRole = require("../middleware/roleMiddleware");

//CREATE COURSE (ADMIN ONLY)
router.post("/create", verifyToken, checkRole("admin"), async (req, res) => {
  const { code, title, units } = req.body;

  try {
    const result = await pool.query(
      "INSERT INTO courses (code, title, units) VALUES ($1,$2,$3) RETURNING *",
      [code, title, units]
    );

    res.json({
      message: "Course created",
      course: result.rows[0]
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET ALL COURSES (STUDENT + ADMIN)
router.get("/", verifyToken, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM courses");

    res.json(result.rows);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;