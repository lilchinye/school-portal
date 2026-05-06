const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const verifyToken = require("../middleware/authMiddleware");
const checkRole = require("../middleware/roleMiddleware");

router.post("/enroll", verifyToken, checkRole("student"), async (req, res) => {
  const { course_id } = req.body;

  try {
    // 1. get student id from users table
    const studentResult = await pool.query(
      "SELECT id FROM students WHERE user_id=$1",
      [req.user.id]
    );

    const student = studentResult.rows[0];

    if (!student) {
      return res.status(404).json({ message: "Student profile not found" });
    }

    // 2. check if already enrolled
   // check if course exists
    const courseCheck = await pool.query(
      "SELECT * FROM courses WHERE id=$1",
         [course_id]
      );

    if (courseCheck.rows.length === 0) {
  return res.status(404).json({ message: "Course not found" });
    }

    // 3. insert enrollment
    const result = await pool.query(
      "INSERT INTO enrollments (student_id, course_id) VALUES ($1,$2) RETURNING *",
      [student.id, course_id]
    );

    res.json({
      message: "Enrolled successfully",
      enrollment: result.rows[0]
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET MY COURSES
router.get("/my-courses", verifyToken, checkRole("student"), async (req, res) => {
  try {
    // get student id
    const studentResult = await pool.query(
      "SELECT id FROM students WHERE user_id=$1",
      [req.user.id]
    );

    const student = studentResult.rows[0];

    // join courses + enrollments
    const result = await pool.query(
      `SELECT courses.id, courses.code, courses.title, courses.units
       FROM enrollments
       JOIN courses ON enrollments.course_id = courses.id
       WHERE enrollments.student_id=$1`,
      [student.id]
    );

    res.json(result.rows);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// check course load limit (max 30)
const countResult = await pool.query(
  "SELECT COUNT(*) FROM enrollments WHERE student_id=$1",
  [student.id]
);

const courseCount = parseInt(countResult.rows[0].count);

if (courseCount >= 30) {
  return res.status(400).json({ message: "Course limit reached (max 30)" });
}

// ADMIN: VIEW ALL ENROLLMENTS
router.get("/all", verifyToken, checkRole("admin"), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        students.full_name,
        students.matric_no,
        courses.code,
        courses.title,
        courses.units
      FROM enrollments
      JOIN students ON enrollments.student_id = students.id
      JOIN courses ON enrollments.course_id = courses.id
    `);

    res.json(result.rows);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// DROP COURSE
router.delete("/drop/:course_id", verifyToken, checkRole("student"), async (req, res) => {
  const { course_id } = req.params;

  try {
    const studentResult = await pool.query(
      "SELECT id FROM students WHERE user_id=$1",
      [req.user.id]
    );

    const student = studentResult.rows[0];

    const result = await pool.query(
      "DELETE FROM enrollments WHERE student_id=$1 AND course_id=$2 RETURNING *",
      [student.id, course_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Enrollment not found" });
    }

    res.json({ message: "Course dropped successfully" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});
module.exports = router;