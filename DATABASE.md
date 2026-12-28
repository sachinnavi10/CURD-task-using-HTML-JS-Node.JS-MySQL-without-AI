# Database Guide

This guide explains the MySQL database used by the full-stack CRUD application.

## Database configuration

`server.js` reads these environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_USER` | `root` | MySQL account |
| `DB_PASSWORD` | empty | MySQL password |
| `DB_NAME` | `crud_task` | Database name |

The database name is validated to allow only letters, numbers, and underscores. This prevents unsafe SQL identifier interpolation.

## Automatic schema creation

The server first connects without selecting a database:

```javascript
const serverConnection = await mysql.createConnection(DB_CONFIG);
```

It runs:

```sql
CREATE DATABASE IF NOT EXISTS `crud_task`
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
```

It closes that connection and creates a MySQL2 pool for `crud_task`:

```javascript
pool = mysql.createPool({
  ...DB_CONFIG,
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});
```

The pool reuses connections for better performance. It has a maximum of ten connections.

## `users` table schema

The server runs:

```sql
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  first_name VARCHAR(50) NOT NULL,
  last_name VARCHAR(50) NOT NULL,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(192) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
```

Column details:

| Column | Type | Meaning |
| --- | --- | --- |
| `id` | `INT UNSIGNED`, auto-increment | Unique internal row identifier |
| `first_name` | `VARCHAR(50)` | Required first name |
| `last_name` | `VARCHAR(50)` | Required last name |
| `email` | `VARCHAR(254)` | Required, normalized, unique email |
| `password_hash` | `VARCHAR(192)` | Salt and `scrypt` hash |
| `created_at` | `TIMESTAMP` | Set automatically on insert |
| `updated_at` | `TIMESTAMP` | Set on insert and updated on row change |

`InnoDB` supports transactions and relational integrity. `utf8mb4` supports a broad range of Unicode characters.

## Create query

The create route executes:

```sql
INSERT INTO users (
  first_name,
  last_name,
  email,
  password_hash
)
VALUES (?, ?, ?, ?);
```

The values are passed separately:

```javascript
[
  value.firstName,
  value.lastName,
  value.emailId,
  hashPassword(value.password)
]
```

The `?` placeholders are parameter markers. MySQL2 safely escapes the values.

The route then retrieves the inserted row:

```sql
SELECT id, first_name, last_name, email, created_at, updated_at
FROM users
WHERE id = ?;
```

The password hash is deliberately excluded from the response.

## Retrieve query

The retrieve route executes:

```sql
SELECT id, first_name, last_name, email, created_at, updated_at
FROM users
ORDER BY id DESC;
```

`ORDER BY id DESC` shows the newest user first. The route maps each row to frontend field names:

- `first_name` → `firstName`
- `last_name` → `lastName`
- `email` → `emailId`
- `created_at` → `createdAt`
- `updated_at` → `updatedAt`

## Update query

The update route always updates:

```sql
UPDATE users
SET first_name = ?, last_name = ?, email = ?
WHERE id = ?;
```

If the frontend sends a new password, the server adds:

```sql
password_hash = ?
```

The final update is dynamically assembled:

```javascript
const fields = ["first_name = ?", "last_name = ?", "email = ?"];
const parameters = [value.firstName, value.lastName, value.emailId];

if (value.password) {
  fields.push("password_hash = ?");
  parameters.push(hashPassword(value.password));
}

parameters.push(id);
```

The route checks `affectedRows`. Zero means the ID does not exist and the route returns HTTP `404`.

After updating, the route reads the row again:

```sql
SELECT id, first_name, last_name, email, created_at, updated_at
FROM users
WHERE id = ?;
```

## Delete query

The delete route executes:

```sql
DELETE FROM users
WHERE id = ?;
```

The route checks `affectedRows`:

- Greater than zero: deletion succeeded
- Zero: no row matched that ID

The `id` is converted with `Number()` and checked with `Number.isInteger()` and `id < 1`. Invalid IDs receive HTTP `400`.

## Duplicate email behavior

The `uq_users_email` unique key prevents duplicate emails. MySQL reports duplicate-key errors with code `ER_DUP_ENTRY`.

The server catches that code and returns:

```json
{
  "success": false,
  "message": "An account with this email already exists.",
  "errors": {
    "emailId": "This email is already registered."
  }
}
```

The HTTP status is `409 Conflict`.

## Password storage

The password column stores a hash rather than the original password:

```text
salt_hex:hash_hex
```

`crypto.randomBytes(16)` creates a random salt. `crypto.scryptSync(password, salt, 64)` creates a 64-byte hash. Both values are converted to hexadecimal text.

The database does not verify passwords because this application is CRUD-only. The hash is used as a secure storage demonstration.

## Parameterized queries and SQL injection

The application uses prepared-style MySQL2 execution:

```javascript
pool.execute(sql, parameters)
```

The SQL structure and values are separate. User input is never directly concatenated into SQL. For example:

```javascript
pool.execute(
  "DELETE FROM users WHERE id = ?",
  [id]
);
```

The `?` placeholder receives the `id` value safely.

## Data lifecycle

1. Browser captures form values.
2. Frontend validates and sends JSON.
3. Express receives JSON.
4. Backend validates and normalizes values.
5. Password is hashed.
6. Parameterized SQL writes or reads MySQL.
7. Server returns JSON.
8. Frontend displays success, errors, or refreshed table data.

## Useful manual SQL checks

Show databases:

```sql
SHOW DATABASES;
```

Use the application database:

```sql
USE crud_task;
```

Show table structure:

```sql
DESCRIBE users;
```

View safe user data:

```sql
SELECT id, first_name, last_name, email, created_at, updated_at
FROM users
ORDER BY id DESC;
```

Count users:

```sql
SELECT COUNT(*) AS total_users
FROM users;
```

Delete all test rows:

```sql
DELETE FROM users;
```

Reset the auto-increment value after testing:

```sql
ALTER TABLE users AUTO_INCREMENT = 1;
```

## Database troubleshooting

| Error | Meaning | Resolution |
| --- | --- | --- |
| `ER_ACCESS_DENIED_ERROR` | Credentials rejected | Correct `DB_USER` or `DB_PASSWORD` |
| `ER_BAD_DB_ERROR` | Database missing | Confirm MySQL permissions and restart |
| `ER_DUP_ENTRY` | Unique email already exists | Use another email or update existing row |
| `ER_NO_SUCH_TABLE` | `users` table missing | Restart server to run schema creation |
| `ECONNREFUSED` | MySQL is not reachable | Start MySQL and verify host/port |
| `ER_NOT_SUPPORTED_AUTH_MODE` | Authentication plugin mismatch | Configure a compatible MySQL authentication method |

## Production database recommendations

- Use a dedicated MySQL account instead of `root`.
- Grant only required privileges on the application database.
- Keep credentials in environment variables or a secret manager.
- Use TLS for remote database connections.
- Add backups and restore procedures.
- Add indexes based on actual query patterns.
- Use migrations for schema changes in production.
