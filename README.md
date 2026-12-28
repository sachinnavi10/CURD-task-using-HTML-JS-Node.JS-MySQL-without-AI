# Full-Stack User CRUD Application

A complete Create, Retrieve, Update, and Delete application built with:

- HTML and CSS for the interface
- JavaScript for browser-side data capture, validation, navigation, and API calls
- Node.js as the JavaScript runtime
- Express as the HTTP server and routing framework
- CORS for browser-to-server access
- MySQL2 for MySQL database access
- MySQL for persistent storage

The application manages users with `firstName`, `lastName`, `emailId`, and `password`.

## Documentation

- [DATABASE.md](./DATABASE.md) — database schema, SQL queries, data operations, and troubleshooting
- [INTERVIEW.md](./INTERVIEW.md) — interview questions and answers for this full-stack CRUD project

## Project files

```text
.
├── index.html       Startup page and registration/edit UI
├── styles.css       Responsive interface styles
├── script.js        Frontend capture, validation, loops, conditions, and fetch calls
├── server.js        Express server, backend validation, APIs, password hashing, and MySQL
├── package.json     npm metadata, dependencies, and commands
├── package-lock.json Locked dependency versions
├── README.md        Complete implementation guide
├── DATABASE.md      Database-only guide
└── INTERVIEW.md     Full-stack CRUD interview guide
```

## Requirements

- Node.js 18 or newer
- npm, which is installed with Node.js
- MySQL Server running locally or remotely
- A MySQL user that can create the configured database and table

Default MySQL settings in `server.js`:

| Setting | Default |
| --- | --- |
| Host | `localhost` |
| Port | `3306` |
| User | `root` |
| Password | empty |
| Database | `crud_task` |

Use environment variables instead of editing source code when credentials differ:

```powershell
$env:DB_HOST="localhost"
$env:DB_PORT="3306"
$env:DB_USER="root"
$env:DB_PASSWORD="your_password"
$env:DB_NAME="crud_task"
$env:PORT="3000"
```

`DB_NAME` is restricted to letters, numbers, and underscores.

## Install and run

```bash
npm install
npm start
```

The `npm start` command runs:

```text
node server.js
```

The server:

1. Reads configuration from environment variables or defaults.
2. Connects to MySQL.
3. Creates the `crud_task` database if needed.
4. Creates the `users` table if needed.
5. Starts Express on port `3000` by default.

Open:

```text
http://localhost:3000
```

`http://` is the HTTP protocol, `localhost` identifies this computer, and `3000` is the application port. `index.html` is served by Express at `/`. The browser loads `styles.css` and `script.js` from the same server.

The application can also be opened directly from `index.html`. In that case, `script.js` detects the `file:` protocol and sends API requests to `http://localhost:3000`. The Node.js backend must still be running, and CORS permits the browser-to-server request.

## How the application works

### 1. Frontend data capture

The registration form in `index.html` contains:

- `firstName`
- `lastName`
- `emailId`
- `password`

The JavaScript `validateForm()` function reads values from the form elements. It trims names and email, converts email to lowercase, and reads the password without modifying it.

The edit dialog uses the same process with `editFirstName`, `editLastName`, `editEmailId`, and `editPassword`. An empty update password means “keep the existing password.”

### 2. Frontend validation

Before any API request, `script.js` checks:

- First and last name: 2-50 letters only
- Email: valid email pattern and maximum 254 characters
- Create password: 8-72 characters
- Password complexity: lowercase, uppercase, and number
- Update password: optional; if entered, it uses the same complexity rules

Validation errors are inserted next to the relevant input. Invalid fields receive an `.invalid` CSS class. The form is not submitted when `valid` is `false`.

Frontend validation improves feedback and reduces unnecessary requests, but it is not a security boundary. A caller can bypass browser code, so the backend validates again.

### 3. Frontend-to-backend API interaction

`script.js` uses the browser `fetch()` API:

1. `apiRequest()` builds the URL from `API_BASE`.
2. It sends JSON with `Content-Type: application/json`.
3. It waits for the server response.
4. It parses the JSON response.
5. If the HTTP status is not successful, it creates an Error containing server validation messages.
6. The caller displays a toast or field error.

When the page is served by Express, `API_BASE` is empty, so requests use same-origin paths such as `/api/users`. When `index.html` is opened directly with `file://`, `API_BASE` becomes `http://localhost:3000`.

### 4. Backend validation and processing

`server.js` receives JSON through `express.json()`. The `validateUser()` function repeats the same rules and creates a normalized value object:

- Names are trimmed.
- Email is trimmed and converted to lowercase.
- Password remains unchanged for hashing.
- Validation errors are collected in an object.

The route returns HTTP `400` with field errors if validation fails. This prevents invalid data from reaching MySQL.

### 5. Password handling

Passwords are never stored as plain text:

1. A random 16-byte salt is generated.
2. Node.js `crypto.scryptSync()` creates a 64-byte hash.
3. The salt and hash are stored together in `password_hash`.
4. API responses never include `password_hash`.

### 6. Database operations

On startup, `initializeDatabase()`:

1. Creates a connection without selecting a database.
2. Runs `CREATE DATABASE IF NOT EXISTS`.
3. Creates a pooled MySQL2 connection to that database.
4. Runs `CREATE TABLE IF NOT EXISTS users`.

The CRUD routes then use parameterized MySQL2 queries:

| Operation | Method | Endpoint | SQL operation |
| --- | --- | --- | --- |
| Create | `POST` | `/api/users` | `INSERT` |
| Retrieve | `GET` | `/api/users` | `SELECT` |
| Update | `PUT` | `/api/users/:id` | `UPDATE` |
| Delete | `DELETE` | `/api/users/:id` | `DELETE` |

The `?` placeholders and parameter arrays protect against SQL injection.

### 7. Conditions and loops

The application uses conditions and loops in both layers:

- `if` checks validation errors, HTTP status, duplicate email, missing user, password presence, and server availability.
- `else if` checks password complexity after length validation.
- `try/catch` handles database and network failures.
- `forEach()` iterates through validation errors and navigation tabs.
- `Object.entries()` loops through server error fields.
- `map()` converts database rows into user objects and creates table rows.
- `querySelectorAll()` returns a collection that is iterated to switch tabs.
- `replaceChildren(...result.data.map(createUserRow))` creates multiple table rows from the API array.

The frontend uses an `async`/`await` flow for API calls. The backend uses `async` route handlers and `await` for MySQL operations.

## Important implementation snippets

### Snippet 1: Capture and validate frontend data

```javascript
const values = {
  firstName: (form.elements.firstName?.value || "").trim(),
  lastName: (form.elements.lastName?.value || "").trim(),
  emailId: (form.elements.emailId?.value || "").trim().toLowerCase(),
  password: form.elements.password?.value || "",
};

const errors = validateValues(values, true);
if (Object.keys(errors).length > 0) {
  // Display field errors and stop submission.
  return;
}
```

This snippet reads the form controls, normalizes text, runs frontend validation, and stops submission if an error exists.

### Snippet 2: Send JSON to the backend

```javascript
const result = await apiRequest("/api/users", {
  method: "POST",
  body: JSON.stringify(values),
});
```

The request uses the `POST` method and sends a JSON string. `apiRequest()` adds `Content-Type: application/json`, parses the response, and throws an Error for unsuccessful HTTP responses.

### Snippet 3: Backend validation and create API

```javascript
app.post("/api/users", async (request, response) => {
  const { errors, value } = validateUser(request.body || {}, true);
  if (Object.keys(errors).length > 0) {
    return sendValidationError(response, errors);
  }

  const [result] = await pool.execute(
    "INSERT INTO users (first_name, last_name, email, password_hash) VALUES (?, ?, ?, ?)",
    [value.firstName, value.lastName, value.emailId, hashPassword(value.password)]
  );

  return response.status(201).json({
    success: true,
    message: "User registered successfully.",
    data: { id: result.insertId },
  });
});
```

The backend validates again, checks the error object, and executes a parameterized `INSERT`.

### Snippet 4: Database schema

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
) ENGINE=InnoDB;
```

The table uses an auto-increment ID, required fields, a unique email, and timestamps. The `updated_at` column updates automatically when a row changes.

> The snippet is intentionally shown in readable SQL form. The actual schema in `server.js` also specifies `utf8mb4` character set and collation.

## API response behavior

Success:

```json
{
  "success": true,
  "message": "User registered successfully.",
  "data": {
    "id": 1,
    "firstName": "Jane",
    "lastName": "Doe",
    "emailId": "jane@example.com"
  }
}
```

Validation error:

```json
{
  "success": false,
  "message": "Please correct the highlighted fields.",
  "errors": {
    "emailId": "Enter a valid email address."
  }
}
```

HTTP status meanings:

- `200`: retrieve, update, or delete succeeded
- `201`: create succeeded
- `400`: invalid input or invalid ID
- `404`: user was not found
- `409`: email already exists
- `500`: database or unexpected server error

## Why `package.json` is important

`package.json` is the npm project manifest. It tells npm:

- The project name, version, description, and entry point
- Which packages the application requires
- Which commands can run the application or tests
- Whether the project uses CommonJS modules

This project declares:

```json
{
  "main": "server.js",
  "scripts": {
    "test": "node --check server.js && node --check script.js",
    "start": "node server.js"
  },
  "dependencies": {
    "cors": "^2.8.6",
    "express": "^5.3.0",
    "mysql2": "^3.27.0"
  }
}
```

The `start` script allows `npm start` instead of typing `node server.js`. The dependencies allow `require("express")`, `require("cors")`, and `require("mysql2/promise")`.

`package-lock.json` records exact resolved versions so another machine installs the same dependency tree. Commit both `package.json` and `package-lock.json`.

## Common startup and API errors

| Error | Cause | Fix |
| --- | --- | --- |
| `ECONNREFUSED` | Backend is not running or wrong port | Run `npm start`, then use port `3000` |
| `ER_ACCESS_DENIED_ERROR` | MySQL credentials are wrong | Set the correct `DB_USER` and `DB_PASSWORD` |
| `ER_BAD_DB_ERROR` | Database was not created | Confirm MySQL permissions and restart |
| `ER_DUP_ENTRY` | Email already exists | Use another email or update the existing user |
| `404 Route not found` | Wrong endpoint or method | Use `/api/users` or `/api/users/:id` |
| CORS error | Direct-file page cannot reach the server | Confirm CORS is enabled and backend is running |

## Security notes

- Use a dedicated MySQL account in production.
- Keep database passwords outside source control.
- Use HTTPS for public deployment.
- Do not expose password hashes.
- This CRUD project demonstrates password hashing but does not implement authentication or authorization.
