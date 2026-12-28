const crypto = require("crypto");
const cors = require("cors");
const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const DB_CONFIG = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
};
const DB_NAME = process.env.DB_NAME || "crud_task";

if (!/^[A-Za-z0-9_]+$/.test(DB_NAME)) {
  throw new Error("DB_NAME may contain only letters, numbers, and underscores.");
}

app.use(express.json({ limit: "10kb" }));
app.use(cors());

let pool;

function validateUser(input, requirePassword = true) {
  const errors = {};
  const firstName = typeof input.firstName === "string" ? input.firstName.trim() : "";
  const lastName = typeof input.lastName === "string" ? input.lastName.trim() : "";
  const emailId = typeof input.emailId === "string" ? input.emailId.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!/^[A-Za-z]{2,50}$/.test(firstName)) {
    errors.firstName = "First name must be 2-50 letters.";
  }
  if (!/^[A-Za-z]{2,50}$/.test(lastName)) {
    errors.lastName = "Last name must be 2-50 letters.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailId) || emailId.length > 254) {
    errors.emailId = "Enter a valid email address.";
  }

  if (requirePassword || password.length > 0) {
    if (password.length < 8 || password.length > 72) {
      errors.password = "Password must be 8-72 characters.";
    } else if (
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/\d/.test(password)
    ) {
      errors.password = "Password must contain uppercase, lowercase, and a number.";
    }
  }

  return {
    errors,
    value: { firstName, lastName, emailId, password },
  };
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function formatUser(row) {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    emailId: row.email,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function sendValidationError(response, errors) {
  return response.status(400).json({
    success: false,
    message: "Please correct the highlighted fields.",
    errors,
  });
}

async function initializeDatabase() {
  const serverConnection = await mysql.createConnection(DB_CONFIG);
  await serverConnection.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await serverConnection.end();

  pool = mysql.createPool({
    ...DB_CONFIG,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      first_name VARCHAR(50) NOT NULL,
      last_name VARCHAR(50) NOT NULL,
      email VARCHAR(254) NOT NULL,
      password_hash VARCHAR(192) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_users_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

app.post("/api/users", async (request, response) => {
  const { errors, value } = validateUser(request.body || {}, true);
  if (Object.keys(errors).length > 0) return sendValidationError(response, errors);

  try {
    const [result] = await pool.execute(
      "INSERT INTO users (first_name, last_name, email, password_hash) VALUES (?, ?, ?, ?)",
      [value.firstName, value.lastName, value.emailId, hashPassword(value.password)]
    );
    const [rows] = await pool.execute(
      "SELECT id, first_name, last_name, email, created_at, updated_at FROM users WHERE id = ?",
      [result.insertId]
    );

    return response.status(201).json({
      success: true,
      message: "User registered successfully.",
      data: formatUser(rows[0]),
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({
        success: false,
        message: "An account with this email already exists.",
        errors: { emailId: "This email is already registered." },
      });
    }
    console.error("Create user error:", error);
    return response.status(500).json({
      success: false,
      message: "The user could not be created.",
    });
  }
});

app.get("/api/users", async (_request, response) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, first_name, last_name, email, created_at, updated_at FROM users ORDER BY id DESC"
    );
    return response.json({
      success: true,
      message: "Users retrieved successfully.",
      data: rows.map(formatUser),
    });
  } catch (error) {
    console.error("Retrieve users error:", error);
    return response.status(500).json({
      success: false,
      message: "Users could not be retrieved.",
    });
  }
});

app.put("/api/users/:id", async (request, response) => {
  const id = Number(request.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return response.status(400).json({
      success: false,
      message: "A valid user id is required.",
    });
  }

  const { errors, value } = validateUser(request.body || {}, false);
  if (Object.keys(errors).length > 0) return sendValidationError(response, errors);

  try {
    const fields = [
      "first_name = ?",
      "last_name = ?",
      "email = ?",
    ];
    const parameters = [value.firstName, value.lastName, value.emailId];

    if (value.password) {
      fields.push("password_hash = ?");
      parameters.push(hashPassword(value.password));
    }
    parameters.push(id);

    const [result] = await pool.execute(
      `UPDATE users SET ${fields.join(", ")} WHERE id = ?`,
      parameters
    );

    if (result.affectedRows === 0) {
      return response.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const [rows] = await pool.execute(
      "SELECT id, first_name, last_name, email, created_at, updated_at FROM users WHERE id = ?",
      [id]
    );
    return response.json({
      success: true,
      message: "User updated successfully.",
      data: formatUser(rows[0]),
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({
        success: false,
        message: "An account with this email already exists.",
        errors: { emailId: "This email is already registered." },
      });
    }
    console.error("Update user error:", error);
    return response.status(500).json({
      success: false,
      message: "The user could not be updated.",
    });
  }
});

app.delete("/api/users/:id", async (request, response) => {
  const id = Number(request.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return response.status(400).json({
      success: false,
      message: "A valid user id is required.",
    });
  }

  try {
    const [result] = await pool.execute("DELETE FROM users WHERE id = ?", [id]);
    if (result.affectedRows === 0) {
      return response.status(404).json({
        success: false,
        message: "User not found.",
      });
    }
    return response.json({
      success: true,
      message: "User deleted successfully.",
    });
  } catch (error) {
    console.error("Delete user error:", error);
    return response.status(500).json({
      success: false,
      message: "The user could not be deleted.",
    });
  }
});

app.get(["/", "/index.html"], (_request, response) => {
  response.sendFile(path.join(__dirname, "index.html"));
});

app.get(["/styles.css", "/script.js"], (request, response) => {
  response.sendFile(path.join(__dirname, request.path));
});

app.use((_request, response) => {
  response.status(404).json({
    success: false,
    message: "Route not found.",
  });
});

app.use((error, _request, response, _next) => {
  console.error("Unhandled error:", error);
  response.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
});

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
      console.log(`MySQL database: ${DB_NAME}`);
    });
  })
  .catch((error) => {
    console.error("Database initialization failed:", error.message);
    process.exitCode = 1;
  });
