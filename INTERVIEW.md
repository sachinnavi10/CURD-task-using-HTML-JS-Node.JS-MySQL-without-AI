# Full-Stack CRUD Interview Questions and Answers

This guide explains the implementation in this project and is suitable for interview preparation.

## 1. What does CRUD mean?

CRUD means:

- **Create**: insert a new record
- **Retrieve/Read**: fetch existing records
- **Update**: change an existing record
- **Delete**: remove an existing record

In this project, the four operations map to `POST`, `GET`, `PUT`, and `DELETE`.

## 2. Why is this a full-stack application?

It has all three major layers:

- Frontend: HTML, CSS, and JavaScript
- Backend: Node.js and Express
- Database: MySQL

The frontend captures and displays data. Express receives and validates requests. MySQL stores persistent records.

## 3. What is Node.js?

Node.js is a JavaScript runtime built on Chrome's V8 engine. It lets JavaScript run outside a browser. In this project, Node.js runs `server.js`, loads npm packages, creates the HTTP server, and communicates with MySQL.

## 4. What is Express?

Express is a Node.js web framework. It simplifies:

- HTTP routes
- Request parsing
- Response generation
- Middleware
- Static file serving
- Error handling

This project uses `express.json()` to parse JSON, `app.post/get/put/delete()` for CRUD routes, and `app.listen()` to start the server.

## 5. What is CORS?

CORS means Cross-Origin Resource Sharing. Browsers restrict requests across origins. An origin includes protocol, host, and port.

The project uses `cors()` middleware because direct `file://` pages can call `http://localhost:3000`. CORS allows that browser request. When the page is served from `http://localhost:3000`, requests are same-origin and CORS is less important.

## 6. What is MySQL2?

MySQL2 is the npm package used to connect Node.js to MySQL. This project imports `mysql2/promise`, which supports `async`/`await`.

It uses:

- `mysql.createConnection()` for database initialization
- `mysql.createPool()` for reusable connections
- `pool.execute()` for parameterized queries
- `pool.query()` for schema and retrieval queries

## 7. What is `package.json`?

`package.json` is npm's project manifest. It declares metadata, scripts, and dependencies. It lets another developer run:

```bash
npm install
npm start
```

The `start` script executes `node server.js`. `package-lock.json` locks exact dependency versions.

## 8. How is data captured in the frontend?

The browser uses `document.getElementById()` and `form.elements` to read input values. It trims names and email, converts email to lowercase, and creates a JavaScript object:

```javascript
const values = {
  firstName,
  lastName,
  emailId,
  password,
};
```

The object is converted to JSON using `JSON.stringify()` before sending.

## 9. Why validate on both frontend and backend?

Frontend validation gives immediate feedback and avoids unnecessary requests. Backend validation is essential because browser code can be bypassed with tools such as Postman, curl, or custom JavaScript.

The backend is the trusted validation boundary and protects MySQL.

## 10. How do frontend and backend communicate?

The frontend uses `fetch()`:

```javascript
fetch("/api/users", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(values),
});
```

Express receives the JSON through `express.json()`, processes it, and sends a JSON response. The frontend parses that response and updates the UI.

## 11. What is an API?

An API is a defined interface for communication. This application's REST-style APIs use HTTP methods and URLs:

| Method | URL | Action |
| --- | --- | --- |
| `POST` | `/api/users` | Create |
| `GET` | `/api/users` | Retrieve |
| `PUT` | `/api/users/:id` | Update |
| `DELETE` | `/api/users/:id` | Delete |

## 12. What is HTTP?

HTTP is the protocol used for browser-server communication. This application uses HTTP on port `3000`. The URL `http://localhost:3000` means:

- `http` — protocol
- `localhost` — local machine
- `3000` — server port

The application is development-only HTTP. Production should use HTTPS.

## 13. What is a port?

A port is a numbered communication endpoint. Multiple services can run on one machine using different ports. This server listens on port `3000`, configured by `PORT` or defaulting to `3000`.

## 14. What does `app.listen()` do?

`app.listen(PORT)` starts the Express HTTP server and makes it listen for requests on that port. The server is ready only after database initialization succeeds.

## 15. What are conditions and loops in this project?

Conditions include:

- `if (Object.keys(errors).length > 0)` — stop invalid input
- `if (!response.ok)` — detect unsuccessful HTTP response
- `if (error.code === "ER_DUP_ENTRY")` — handle duplicate email
- `if (result.affectedRows === 0)` — detect missing user
- `if (value.password)` — decide whether to update the password

Loops and iteration include:

- `forEach()` for tabs and validation fields
- `Object.entries()` for server error objects
- `map()` for database rows and table rows
- `querySelectorAll()` collection iteration

## 16. What is `async`/`await`?

`async` marks a function as asynchronous. `await` pauses that function until a Promise resolves. It makes asynchronous code easier to read.

The frontend awaits `fetch()` and JSON parsing. The backend awaits MySQL operations.

## 17. What is a Promise?

A Promise represents a future result: success or failure. `fetch()` returns a Promise. MySQL2's promise API also returns Promises. `await` retrieves the resolved value.

## 18. How are database queries parameterized?

The application uses `?` placeholders:

```javascript
pool.execute(
  "DELETE FROM users WHERE id = ?",
  [id]
);
```

MySQL2 sends the query structure and values separately. This prevents user input from changing SQL structure.

## 19. What is the database schema?

The `users` table contains:

- `id`: auto-increment primary key
- `first_name`: required name
- `last_name`: required name
- `email`: required, unique email
- `password_hash`: required hash
- `created_at`: creation timestamp
- `updated_at`: update timestamp

The database is `crud_task`, and the table is `users`.

## 20. What happens during create?

1. Frontend validates and sends `POST /api/users`.
2. Backend validates again.
3. Backend hashes the password.
4. SQL inserts the row.
5. SQL retrieves the new row.
6. Server returns HTTP `201` and safe user data.

## 21. What happens during retrieve?

1. Frontend calls `GET /api/users`.
2. Backend executes `SELECT`.
3. Rows are mapped to frontend property names.
4. Server returns HTTP `200` and a `data` array.
5. Frontend uses `map()` and `replaceChildren()` to render rows.

## 22. What happens during update?

1. User clicks Edit.
2. Frontend fills the edit dialog.
3. User submits changes.
4. Frontend validates.
5. Backend validates and checks the ID.
6. SQL updates the row.
7. Server checks `affectedRows`.
8. Server returns the updated safe user object.

An empty update password leaves the existing password unchanged.

## 23. What happens during delete?

1. User clicks Delete.
2. Browser confirmation is shown.
3. Frontend sends `DELETE /api/users/:id`.
4. Backend validates the ID.
5. SQL deletes the matching row.
6. Server checks `affectedRows`.
7. Frontend reloads the table.

## 24. How are HTTP status codes used?

- `200`: successful retrieve/update/delete
- `201`: successful create
- `400`: invalid input or ID
- `404`: user not found
- `409`: duplicate email
- `500`: database or unexpected server error

Status codes tell the frontend whether a request succeeded and why it failed.

## 25. Why is password hashing used?

Hashing protects passwords if the database is exposed. The project uses:

- Random salt: `crypto.randomBytes(16)`
- `scrypt` hash: `crypto.scryptSync()`
- Stored format: `salt:hash`

The API never returns `password_hash`. This CRUD project does not implement login or authentication.

## 26. What is a database pool?

A pool maintains reusable database connections. It avoids opening a new connection for every request. The pool is configured with `connectionLimit: 10`.

## 27. What is `CREATE DATABASE IF NOT EXISTS`?

It creates the database only if it does not already exist. This makes startup repeatable.

## 28. What is `CREATE TABLE IF NOT EXISTS`?

It creates the table only if it does not exist. Existing data is preserved when the server restarts.

## 29. What is `affectedRows`?

`affectedRows` tells how many MySQL rows matched a write operation:

- `UPDATE`: zero means no matching ID
- `DELETE`: zero means no matching ID

The server uses this to return `404`.

## 30. What is `insertId`?

`insertId` is the auto-increment ID generated by MySQL for a successful insert. The server uses it to retrieve the created row.

## 31. What is a unique key?

A unique key prevents duplicate values. `uq_users_email` prevents two users from having the same email.

## 32. What is `INNODB`?

InnoDB is MySQL's storage engine. It supports transactions and relational integrity. The table is created with `ENGINE=InnoDB`.

## 33. What is `utf8mb4`?

`utf8mb4` is a MySQL character set that supports a broad range of Unicode characters, including emoji. The database and table use `utf8mb4_unicode_ci`.

## 34. What is the difference between frontend and backend validation?

Frontend validation:

- Runs in the browser
- Provides immediate feedback
- Can be bypassed

Backend validation:

- Runs on the server
- Is the trusted boundary
- Protects database operations

## 35. How would you improve this project for production?

- Add authentication and role-based authorization
- Use HTTPS
- Use environment-specific configuration
- Add migration tooling
- Add automated tests
- Add rate limiting and request logging
- Use a dedicated database account
- Add database backups
- Use a secure password algorithm and login verification
- Add pagination for large user lists
