// Main application JavaScript file
class AxiaBlogApp {
  constructor() {
    this.apiBaseUrl = "http://localhost:3000/api";
    this.currentUser = null;
    this.init();
  }

  init() {
    this.checkAuthStatus();
    this.initTheme();
    this.setupEventListeners();
  }

  checkAuthStatus() {
    const token = localStorage.getItem("authToken");
    if (token) {
      this.currentUser = JSON.parse(localStorage.getItem("user"));
      this.updateNavigation();
    }
  }

  updateNavigation() {
    const nav = document.querySelector("nav");
    if (!nav) return;

    const authLinks = nav.querySelectorAll(
      'a[href*="login"], a[href*="register"]'
    );
    const dashboardLink = nav.querySelector('a[href*="dashboard"]');
    const logoutBtn = nav.querySelector("#logoutBtn");

    if (this.currentUser) {
      // User is logged in
      authLinks.forEach((link) => (link.style.display = "none"));
      if (dashboardLink) dashboardLink.style.display = "inline-block";
      if (logoutBtn) logoutBtn.style.display = "inline-block";
    } else {
      // User is not logged in
      authLinks.forEach((link) => (link.style.display = "inline-block"));
      if (dashboardLink) dashboardLink.style.display = "none";
      if (logoutBtn) logoutBtn.style.display = "none";
    }
  }

  setupEventListeners() {
    // Logout functionality
    const logoutBtn = document.querySelector("#logoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => this.logout());
    }

    // Theme toggle
    const themeToggle = document.querySelector("#themeToggle");
    if (themeToggle) {
      themeToggle.addEventListener("click", () => this.toggleTheme());
    }

    // Global error handling
    window.addEventListener("error", (e) => {
      console.error("Global error:", e);
      this.showNotification("An unexpected error occurred", "error");
    });
  }

  // Theme handling
  initTheme() {
    try {
      const stored = localStorage.getItem("theme");
      const prefersDark =
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches;
      const isDark = stored ? stored === "dark" : prefersDark;
      document.documentElement.classList.toggle("dark", isDark);
      this.updateThemeToggleUI(isDark);
    } catch (_) {
      // ignore
    }
  }

  toggleTheme() {
    const isDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", isDark);
    try {
      localStorage.setItem("theme", isDark ? "dark" : "light");
    } catch (_) {
      // ignore storage errors
    }
    this.updateThemeToggleUI(isDark);
  }

  updateThemeToggleUI(isDark) {
    const sun = document.getElementById("iconSun");
    const moon = document.getElementById("iconMoon");
    if (sun && moon) {
      if (isDark) {
        sun.classList.add("hidden");
        moon.classList.remove("hidden");
      } else {
        sun.classList.remove("hidden");
        moon.classList.add("hidden");
      }
    }
  }

  logout() {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    this.currentUser = null;
    this.updateNavigation();

    // Redirect to home page
    if (
      window.location.pathname !== "/index.html" &&
      window.location.pathname !== "/"
    ) {
      window.location.href = "index.html";
    }
  }

  showNotification(message, type = "info") {
    // Create notification element
    const notification = document.createElement("div");
    notification.className = `fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg max-w-sm ${
      type === "error"
        ? "bg-red-500 text-white"
        : type === "success"
        ? "bg-green-500 text-white"
        : "bg-blue-500 text-white"
    }`;

    notification.textContent = message;

    // Add to page
    document.body.appendChild(notification);

    // Remove after 5 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 5000);
  }

  // API helper methods
  async apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem("authToken");

    const defaultOptions = {
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    };

    try {
      const response = await fetch(`${this.apiBaseUrl}${endpoint}`, {
        ...defaultOptions,
        ...options,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.error || `HTTP error! status: ${response.status}`
        );
      }

      return await response.json();
    } catch (error) {
      console.error("API request failed:", error);
      throw error;
    }
  }

  // Utility methods
  formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  truncateText(text, maxLength = 150) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + "...";
  }

  getInitials(name) {
    return name
      .split(" ")
      .map((word) => word.charAt(0))
      .join("")
      .toUpperCase()
      .substring(0, 2);
  }
}

// Initialize the app when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  window.axiaApp = new AxiaBlogApp();
});

// Export for use in other modules
if (typeof module !== "undefined" && module.exports) {
  module.exports = AxiaBlogApp;
}
