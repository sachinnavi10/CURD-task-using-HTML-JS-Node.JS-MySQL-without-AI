const registrationForm = document.getElementById("registrationForm");
const editForm = document.getElementById("editForm");
const editDialog = document.getElementById("editDialog");
const usersTableBody = document.getElementById("usersTableBody");
const toast = document.getElementById("toast");
const API_BASE = window.location.protocol === "file:" ? "http://localhost:3000" : "";
let toastTimer;

function showToast(message, type = "success") {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  toastTimer = setTimeout(() => {
    toast.className = "toast";
  }, 3200);
}

function setFieldError(form, fieldName, message = "") {
  const field = form.elements[fieldName];
  const error = form.querySelector(`[data-error-for="${fieldName}"]`);
  if (field) field.classList.toggle("invalid", Boolean(message));
  if (error) error.textContent = message;
}

function clearErrors(form) {
  form.querySelectorAll(".field-error").forEach((element) => {
    element.textContent = "";
  });
  form.querySelectorAll(".invalid").forEach((element) => {
    element.classList.remove("invalid");
  });
}

function validateValues(values, requirePassword) {
  const errors = {};
  if (!/^[A-Za-z]{2,50}$/.test(values.firstName)) {
    errors.firstName = "First name must be 2-50 letters.";
  }
  if (!/^[A-Za-z]{2,50}$/.test(values.lastName)) {
    errors.lastName = "Last name must be 2-50 letters.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.emailId) || values.emailId.length > 254) {
    errors.emailId = "Enter a valid email address.";
  }
  if (requirePassword || values.password) {
    if (values.password.length < 8 || values.password.length > 72) {
      errors.password = "Password must be 8-72 characters.";
    } else if (!/[a-z]/.test(values.password) || !/[A-Z]/.test(values.password) || !/\d/.test(values.password)) {
      errors.password = "Password must contain uppercase, lowercase, and a number.";
    }
  }
  return errors;
}

function validateForm(form, requirePassword) {
  clearErrors(form);
  const values = {
    firstName: (form.elements.firstName?.value || form.elements.editFirstName?.value || "").trim(),
    lastName: (form.elements.lastName?.value || form.elements.editLastName?.value || "").trim(),
    emailId: (form.elements.emailId?.value || form.elements.editEmailId?.value || "").trim().toLowerCase(),
    password: form.elements.password?.value || form.elements.editPassword?.value || "",
  };
  const errors = validateValues(values, requirePassword);
  Object.entries(errors).forEach(([key, message]) => {
    const fieldName = form === editForm ? `edit${key[0].toUpperCase()}${key.slice(1)}` : key;
    setFieldError(form, fieldName, message);
  });
  return { valid: Object.keys(errors).length === 0, values };
}

async function apiRequest(url, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${url}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error("Cannot connect to the server. Make sure the Node.js backend is running.");
  }
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }
  if (!response.ok) {
    const error = new Error(result.message || "The request failed.");
    error.errors = result.errors || {};
    throw error;
  }
  return result;
}

function applyApiErrors(form, error) {
  Object.entries(error.errors || {}).forEach(([key, message]) => {
    const fieldName = form === editForm ? `edit${key[0].toUpperCase()}${key.slice(1)}` : key;
    setFieldError(form, fieldName, message);
  });
}

async function loadUsers() {
  usersTableBody.innerHTML = '<tr><td colspan="5" class="empty">Loading users...</td></tr>';
  try {
    const result = await apiRequest("/api/users");
    if (result.data.length === 0) {
      usersTableBody.innerHTML = '<tr><td colspan="5" class="empty">No users registered yet.</td></tr>';
      return;
    }
    usersTableBody.replaceChildren(...result.data.map(createUserRow));
  } catch (error) {
    usersTableBody.innerHTML = '<tr><td colspan="5" class="empty">Could not load users.</td></tr>';
    showToast(error.message, "error");
  }
}

function createUserRow(user) {
  const row = document.createElement("tr");
  row.innerHTML = `
    <td>${user.id}</td>
    <td></td>
    <td></td>
    <td>${new Date(user.updatedAt).toLocaleString()}</td>
    <td>
      <button class="action-button edit" type="button">Edit</button>
      <button class="action-button delete" type="button">Delete</button>
    </td>
  `;
  row.children[1].textContent = `${user.firstName} ${user.lastName}`;
  row.children[2].textContent = user.emailId;
  row.querySelector(".edit").addEventListener("click", () => openEditDialog(user));
  row.querySelector(".delete").addEventListener("click", () => deleteUser(user));
  return row;
}

function openEditDialog(user) {
  clearErrors(editForm);
  document.getElementById("editId").value = user.id;
  document.getElementById("editFirstName").value = user.firstName;
  document.getElementById("editLastName").value = user.lastName;
  document.getElementById("editEmailId").value = user.emailId;
  document.getElementById("editPassword").value = "";
  editDialog.showModal();
}

async function deleteUser(user) {
  if (!window.confirm(`Delete ${user.firstName} ${user.lastName}?`)) return;
  try {
    await apiRequest(`/api/users/${user.id}`, { method: "DELETE" });
    showToast("User deleted successfully.");
    await loadUsers();
  } catch (error) {
    showToast(error.message, "error");
  }
}

registrationForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const { valid, values } = validateForm(registrationForm, true);
  if (!valid) return;

  try {
    const result = await apiRequest("/api/users", {
      method: "POST",
      body: JSON.stringify(values),
    });
    showToast(result.message);
    registrationForm.reset();
    clearErrors(registrationForm);
  } catch (error) {
    applyApiErrors(registrationForm, error);
    showToast(error.message, "error");
  }
});

editForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const { valid, values } = validateForm(editForm, false);
  if (!valid) return;

  try {
    const id = document.getElementById("editId").value;
    const result = await apiRequest(`/api/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(values),
    });
    editDialog.close();
    showToast(result.message);
    await loadUsers();
  } catch (error) {
    applyApiErrors(editForm, error);
    showToast(error.message, "error");
  }
});

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(tab.dataset.view).classList.add("active");
    if (tab.dataset.view === "usersView") loadUsers();
  });
});

document.getElementById("refreshUsers").addEventListener("click", loadUsers);
document.getElementById("clearForm").addEventListener("click", () => {
  registrationForm.reset();
  clearErrors(registrationForm);
});
document.getElementById("togglePassword").addEventListener("click", (event) => {
  const password = document.getElementById("password");
  const showing = password.type === "text";
  password.type = showing ? "password" : "text";
  event.currentTarget.textContent = showing ? "Show" : "Hide";
  event.currentTarget.setAttribute("aria-label", showing ? "Show password" : "Hide password");
});
document.getElementById("closeDialog").addEventListener("click", () => editDialog.close());
document.getElementById("cancelEdit").addEventListener("click", () => editDialog.close());

fetch(`${API_BASE}/api/users`)
  .then((response) => {
    const status = document.getElementById("serverStatus");
    status.classList.add(response.ok ? "online" : "offline");
    status.classList.toggle("offline", !response.ok);
    status.innerHTML = `<span></span> ${response.ok ? "Server online" : "Server unavailable"}`;
  })
  .catch(() => {
    const status = document.getElementById("serverStatus");
    status.classList.add("offline");
    status.innerHTML = "<span></span> Server unavailable";
  });
