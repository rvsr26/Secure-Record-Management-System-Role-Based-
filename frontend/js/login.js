// Handled token expiry timeout in client js
// frontend/js/login.js
// Handles username + password login (Single-Factor Authentication)

const API_URL = "http://localhost:5000";

async function login() {
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();

  if (!username || !password) {
    alert("Please enter both username and password");
    return;
  }

  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ username, password })
    });

    if (!response.ok) {
      alert("Invalid username or password");
      return;
    }

    const data = await response.json();

    // Store data for OTP verification step
    localStorage.setItem("userId", data.userId);
    localStorage.setItem("role", data.role);

    // Redirect to OTP verification page
    window.location.href = "verify-otp.html";

  } catch (error) {
    alert("Unable to connect to server");
    console.error("Login error:", error);
  }
}
