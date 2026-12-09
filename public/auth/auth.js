"use strict";

function showMessage(text, color) {
  const msg = document.getElementById("message");
  if (!msg) return;
  msg.textContent = text;
  msg.style.color = color;
}

function showUser(username) {
  const loginBox = document.getElementById("login-box");
  const userBox = document.getElementById("user-box");
  const welcome = document.getElementById("welcome");
  if (loginBox) loginBox.style.display = "none";
  if (userBox) userBox.style.display = "block";
  if (welcome) welcome.textContent = "Welcome, " + username;
}

function openInNewTab(url) {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

document.addEventListener("DOMContentLoaded", function () {
  const registerForm = document.getElementById("register-form");

  if (registerForm) {
    registerForm.addEventListener("submit", async function (e) {
      e.preventDefault();

      const username = document.getElementById("username").value.trim();
      const password = document.getElementById("password").value;

      if (username === "" || password === "") {
        showMessage("Please fill all fields", "red");
        return;
      }

      try {
        const res = await apiFetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: username, password: password }),
        });
        if (!res) return;

        const data = await res.json();

        if (res.status === 201) {
          showMessage("Account created! You can login now.", "green");
          registerForm.reset();
        } else if (data.error === "USERNAME_TAKEN") {
          showMessage("This username is already taken", "red");
        } else {
          showMessage("Please fill all fields", "red");
        }
      } catch (error) {
        console.log("Register error:", error);
      }
    });
  }

  const loginForm = document.getElementById("login-form");

  if (loginForm) {
    loginForm.addEventListener("submit", async function (e) {
      e.preventDefault();

      const username = document.getElementById("username").value.trim();
      const password = document.getElementById("password").value;

      try {
        const res = await apiFetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: username, password: password }),
        });
        if (!res) return;

        const data = await res.json();

        if (res.status === 200) {
          const targetUrl =
            data.role === "admin" || data.username === "admin"
              ? "/admin/list.html"
              : "/catalog/catalog.html";

          openInNewTab(targetUrl);
          showUser(data.username || username);
        } else {
          showMessage("Wrong username or password", "red");
        }
      } catch (error) {
        console.log("Login error:", error);
      }
    });
  }

  const logoutBtn = document.getElementById("logout-btn");

  if (logoutBtn) {
    logoutBtn.addEventListener("click", async function () {
      try {
        const res = await apiFetch("/api/auth/logout", { method: "POST" });
        if (!res) return;

        document.getElementById("user-box").style.display = "none";
        document.getElementById("login-box").style.display = "block";
        if (loginForm) loginForm.reset();
        showMessage("You logged out", "green");
      } catch (error) {
        console.log("Logout error:", error);
      }
    });
  }

  checkUser();
});

async function checkUser() {
  if (!document.getElementById("user-box")) return;

  try {
    const res = await apiFetch("/api/auth/me");
    if (res && res.status === 200) {
      const data = await res.json();
      showUser(data.username);
    }
  } catch (error) {
    console.log("Check user error:", error);
  }
}
