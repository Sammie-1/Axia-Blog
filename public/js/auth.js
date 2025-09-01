// Authentication JavaScript file
class AuthManager {
  constructor() {
    this.apiBaseUrl = "http://localhost:3000/api";
    this.init();
  }

  init() {
    this.setupEventListeners();
    this.checkAuthStatus();
  }

  setupEventListeners() {
    // Login form
    const loginForm = document.getElementById("loginForm");
    if (loginForm) {
      loginForm.addEventListener("submit", (e) => this.handleLogin(e));
    }

    // Registration form
    const registerForm = document.getElementById("registerForm");
    if (registerForm) {
      registerForm.addEventListener("submit", (e) => this.handleRegister(e));
    }

    // Profile form
    const profileForm = document.getElementById("profileForm");
    if (profileForm) {
      profileForm.addEventListener("submit", (e) =>
        this.handleProfileUpdate(e)
      );
    }
  }

  checkAuthStatus() {
    const token = localStorage.getItem("authToken");
    if (token) {
      // User is already logged in, redirect to dashboard
      window.location.href = "dashboard.html";
    }
  }

  async handleLogin(e) {
    e.preventDefault();

    const formData = new FormData(e.target);
    const email = formData.get("email");
    const password = formData.get("password");

    try {
      this.showLoadingState();
      const response = await this.login(email, password);

      // Store auth data
      localStorage.setItem("authToken", response.token);
      localStorage.setItem("user", JSON.stringify(response.user));

      this.showSuccessMessage("Login successful! Redirecting...");

      // Redirect to dashboard
      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 1500);
    } catch (error) {
      this.showErrorMessage(error.message || "Login failed");
    } finally {
      this.hideLoadingState();
    }
  }

  async handleRegister(e) {
    e.preventDefault();

    const formData = new FormData(e.target);
    const username = formData.get("username");
    const email = formData.get("email");
    const password = formData.get("password");
    const confirmPassword = formData.get("confirmPassword");

    // Client-side validation
    if (password !== confirmPassword) {
      this.showErrorMessage("Passwords do not match");
      return;
    }

    if (password.length < 6) {
      this.showErrorMessage("Password must be at least 6 characters long");
      return;
    }

    try {
      this.showLoadingState();
      const response = await this.register(username, email, password);

      // Store auth data
      localStorage.setItem("authToken", response.token);
      localStorage.setItem("user", JSON.stringify(response.user));

      this.showSuccessMessage("Registration successful! Redirecting...");

      // Redirect to dashboard
      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 1500);
    } catch (error) {
      this.showErrorMessage(error.message || "Registration failed");
    } finally {
      this.hideLoadingState();
    }
  }

  async handleProfileUpdate(e) {
    e.preventDefault();

    const formData = new FormData(e.target);
    const username = formData.get("username");
    const email = formData.get("email");

    try {
      this.showLoadingState();
      await this.updateProfile({ username, email });

      this.showSuccessMessage("Profile updated successfully!");

      // Update stored user data
      const currentUser = JSON.parse(localStorage.getItem("user"));
      currentUser.username = username;
      currentUser.email = email;
      localStorage.setItem("user", JSON.stringify(currentUser));
    } catch (error) {
      this.showErrorMessage(error.message || "Profile update failed");
    } finally {
      this.hideLoadingState();
    }
  }

  async login(email, password) {
    const response = await fetch(`${this.apiBaseUrl}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Login failed");
    }

    return await response.json();
  }

  async register(username, email, password) {
    const response = await fetch(`${this.apiBaseUrl}/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, email, password }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Registration failed");
    }

    return await response.json();
  }

  async updateProfile(updates) {
    const token = localStorage.getItem("authToken");

    const response = await fetch(`${this.apiBaseUrl}/auth/profile`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Profile update failed");
    }

    return await response.json();
  }

  // UI Helper Methods
  showLoadingState() {
    const submitBtn = document.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML =
        '<span class="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span> Processing...';
    }
  }

  hideLoadingState() {
    const submitBtn = document.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = false;

      // Restore original button text based on form type
      if (document.getElementById("loginForm")) {
        submitBtn.innerHTML =
          '<span class="absolute left-0 inset-y-0 flex items-center pl-3"><svg class="h-5 w-5 text-blue-500 group-hover:text-blue-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clip-rule="evenodd" /></svg></span>Sign in';
      } else if (document.getElementById("registerForm")) {
        submitBtn.innerHTML =
          '<span class="absolute left-0 inset-y-0 flex items-center pl-3"><svg class="h-5 w-5 text-blue-500 group-hover:text-blue-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z" /></svg></span>Create Account';
      } else if (document.getElementById("profileForm")) {
        submitBtn.innerHTML = "Update Profile";
      }
    }
  }

  showErrorMessage(message) {
    const errorDiv = document.getElementById("errorMessage");
    const errorText = document.getElementById("errorText");

    if (errorDiv && errorText) {
      errorText.textContent = message;
      errorDiv.classList.remove("hidden");

      // Hide success message if visible
      const successDiv = document.getElementById("successMessage");
      if (successDiv) {
        successDiv.classList.add("hidden");
      }
    }
  }

  showSuccessMessage(message) {
    const successDiv = document.getElementById("successMessage");
    const successText = document.getElementById("successText");

    if (successDiv && successText) {
      successText.textContent = message;
      successDiv.classList.remove("hidden");

      // Hide error message if visible
      const errorDiv = document.getElementById("errorMessage");
      if (errorDiv) {
        errorDiv.classList.add("hidden");
      }
    }
  }

  clearMessages() {
    const errorDiv = document.getElementById("errorMessage");
    const successDiv = document.getElementById("successMessage");

    if (errorDiv) errorDiv.classList.add("hidden");
    if (successDiv) successDiv.classList.add("hidden");
  }
}

// Initialize authentication manager when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  new AuthManager();
});
