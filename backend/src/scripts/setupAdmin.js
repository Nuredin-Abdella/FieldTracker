#!/usr/bin/env node

/**
 * Secure Initial Administrator Setup Script
 *
 * Usage:
 *   INITIAL_ADMIN_EMAIL=admin@yourdomain.com INITIAL_ADMIN_PASSWORD=StrongPassword123 npm run setup:admin
 *
 * Security:
 *   - Never hardcodes an administrator password in source code.
 *   - Enforces strong password requirements and hashes with bcrypt.
 *   - Creates an active Administrator only if the email does not already exist.
 */

const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const pool = require("../config/database");
const UserRepository = require("../repositories/UserRepository");
const AdminRepository = require("../repositories/AdminRepository");
const { parseNameParts } = require("../services/AuthService");

async function setupInitialAdmin() {
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  const fullName = process.env.INITIAL_ADMIN_NAME || "System Administrator";
  const mustChangePassword = process.env.INITIAL_ADMIN_MUST_CHANGE_PASSWORD === "true";

  if (!email || !password) {
    console.error(
      "Error: INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD environment variables are required."
    );
    process.exit(1);
  }

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(email)) {
    console.error("Error: INITIAL_ADMIN_EMAIL must be a valid email address.");
    process.exit(1);
  }

  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    console.error(
      "Error: INITIAL_ADMIN_PASSWORD must be at least 8 characters and include at least one letter and one number."
    );
    process.exit(1);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const existing = await UserRepository.findByEmail(email, client);
    if (existing) {
      console.log(`Administrator account already exists for ${email} (role: ${existing.role}). No changes made.`);
      await client.query("ROLLBACK");
      return;
    }

    const { firstName, lastName } = parseNameParts({ fullName });
    const adminUser = await UserRepository.create(
      {
        email,
        password,
        firstName,
        lastName,
        role: "admin",
        accountStatus: "active",
        isActive: true,
        mustChangePassword
      },
      client
    );

    await UserRepository.recordStatusHistory(
      {
        userId: adminUser.id,
        previousStatus: null,
        newStatus: "active",
        changedBy: adminUser.id,
        reason: "Initial Administrator created via secure setup script"
      },
      client
    );

    await AdminRepository.logAdminActivity(
      {
        actorId: adminUser.id,
        targetUserId: adminUser.id,
        actionType: "initial_admin_created",
        details: { email: adminUser.email }
      },
      client
    );

    await client.query("COMMIT");
    console.log(`Initial Administrator created successfully: ${adminUser.email} (ID: ${adminUser.id})`);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Failed to create initial Administrator:", err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  setupInitialAdmin();
}

module.exports = { setupInitialAdmin };
