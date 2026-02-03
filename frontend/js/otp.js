// frontend/js/otp.js
// Handles OTP verification (Second Factor Authentication)

const API_URL = "http://localhost:5000";

async function verifyOTP() {
  const otpInput = document.getElementById("otp");
  const otp = otpInput.value.trim();

  const userId = localStorage.getItem("userId");
  const role = localStorage.getItem("role");

  // Basic validation
  if (!otp || otp.length !== 6) {
    alert("Please enter a valid 6-digit OTP");
    return;
  }

  if (!userId) {
    alert("Session expired. Please login again.");
    window.location.href = "login.html";
    return;
  }

  try {
    const response = await fetch(`${API_URL}/mfa/verify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        userId: userId,
        otp: otp
      })
    });

    if (!response.ok) {
      alert("Invalid OTP. Please try again.");
      otpInput.value = "";
      return;
    }

    // OTP verified successfully
    alert("OTP verified successfully!");

    // Redirect user based on role (RBAC demo)
    if (role === "Admin") {
      window.location.href = "dashboards/admin.html";
    } else if (role === "Registrar") {
      window.location.href = "dashboards/registrar.html";
    } else {
      window.location.href = "dashboards/citizen.html";
    }

  } catch (error) {
    alert("Server error. Please try again later.");
    console.error("OTP verification error:", error);
  }
}
