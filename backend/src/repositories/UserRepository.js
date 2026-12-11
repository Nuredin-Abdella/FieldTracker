const pool = require("../config/database");
const bcryptjs = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");

class UserRepository {
  static async create(email, password, firstName, lastName, role = "field_worker") {
    const hashedPassword = await bcryptjs.hash(password, 10);
    const id = uuidv4();
    
    const query = `
      INSERT INTO users (id, email, password_hash, first_name, last_name, role)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, email, first_name, last_name, role, created_at
    `;
    
    const result = await pool.query(query, [id, email.toLowerCase(), hashedPassword, firstName, lastName, role]);
    return result.rows[0];
  }

  static async findByEmail(email) {
    const query = "SELECT * FROM users WHERE email = $1";
    const result = await pool.query(query, [email.toLowerCase()]);
    return result.rows[0];
  }

  static async findById(id) {
    const query = "SELECT id, email, first_name, last_name, role, created_at FROM users WHERE id = $1";
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async verifyPassword(storedHash, plainPassword) {
    return bcryptjs.compare(plainPassword, storedHash);
  }
}

module.exports = UserRepository;
