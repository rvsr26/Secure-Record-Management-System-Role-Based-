// Updated client redirect logic to handle signup to mfa navigation
// frontend/js/signup.js
// Handles user registration + MFA setup (QR generation)

const API_URL = "http://localhost:5000";

async function signup() {
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();
  const role = document.getElementById("role").value;

  if (!username || !password || !role) {
    alert("Please fill all fields");
    return;
  }

  try {
    // STEP 1: Register user (username + password + role)
    const signupResponse = await fetch(`${API_URL}/auth/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        username: username,
        password: password,
        role: role
      })
    });

    if (!signupResponse.ok) {
      alert("Signup failed. Username may already exist.");
      return;
    }

    const signupData = await signupResponse.json();
    const userId = signupData.userId;

    // Save userId for OTP verification
    localStorage.setItem("userId", userId);
    localStorage.setItem("role", role);

    // STEP 2: Setup MFA (generate secret + QR code)
    const mfaResponse = await fetch(`${API_URL}/mfa/setup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        userId: userId
      })
    });

    if (!mfaResponse.ok) {
      alert("Failed to setup MFA");
      return;
    }

    const mfaData = await mfaResponse.json();

    // Display QR code to user
    const qrBox = document.getElementById("qrBox");
    const qrImage = document.getElementById("qrImage");

    qrImage.src = mfaData.qr;
    qrBox.style.display = "block";

    alert("Scan the QR code using Google Authenticator, then verify OTP");

  } catch (error) {
    alert("Server error. Please try again later.");
    console.error("Signup error:", error);
  }
}
