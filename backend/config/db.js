const { Pool } = require("pg");

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "school_portal",
  password: "Lilchinye996.",
  port: 5432,
});

module.exports = pool;