const path = require("path");
const { Pool } = require("pg");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

// Use connection string if available, otherwise build from components
const connectionString = process.env.DATABASE_URL || 
  `postgresql://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`;

const useSsl =
  process.env.DB_SSL === "true" ||
  (process.env.DB_SSL !== "false" && /supabase\.(co|com)/.test(connectionString));

const pool = new Pool({
  connectionString: connectionString,
  ssl: useSsl ? { rejectUnauthorized: false } : false
});

pool.on("error", (err) => {
  console.error("Unexpected connection pool error:", err);
  process.exit(-1);
});

module.exports = pool;
