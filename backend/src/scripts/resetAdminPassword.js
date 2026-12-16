#!/usr/bin/env node

/**
 * Reset Admin Password Script
 * 
 * Usage:
 *   ADMIN_EMAIL=admin@example.com NEW_PASSWORD=NewPassword123 npm run reset:admin
 */

const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const pool = require("../config/database");
const bcrypt = require("bcryptjs");

async function resetAdminPassword() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const newPassword = process.env.NEW_PASSWORD;

  if (!email || !newPassword) {
    console.error("Error: ADMIN_EMAIL and NEW_PASSWORD environment variables are required.");
    console.error("Usage: ADMIN_EMAIL=admin@example.com NEW_PASSWORD=NewPassword123 npm run reset:admin");
    process.exit(1);
  }

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(email)) {
    console.error("Error: ADMIN_EMAIL must be a valid email address.");
    process.exit(1);
  }

  if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
    console.error(
      "Error: NEW_PASSWORD must be at least 8 characters and include at least one letter and one number."
    );
    process.exit(1);
  }

  const client = await pool.connect();
  try {
    // Find user by email
    const userResult = await client.query(
      "SELECT id, email, role FROM users WHERE email = $1",
      [email]
    );

    if (!userResult.rows.length) {
      console.error(`Error: No user found with email: ${email}`);
      await client.query("ROLLBACK");
      process.exit(1);
    }

    const user = userResult.rows[0];

    if (user.role !== "admin") {
      console.error(`Error: User ${email} is not an admin (role: ${user.role}). Can only reset admin passwords.`);
      await client.query("ROLLBACK");
      process.exit(1);
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await client.query("BEGIN");
    
    await client.query(
      "UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2",
      [hashedPassword, user.id]
    );

    await client.query("COMMIT");

    console.log(`✅ Admin password reset successfully!`);
    console.log(`📧 Email: ${email}`);
    console.log(`🔑 New Password: ${newPassword}`);
    console.log(`\nYou can now login with these credentials.`);

  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Failed to reset admin password:", err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  resetAdminPassword();
}

module.exports = { resetAdminPassword };
