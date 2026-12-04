'use strict';


function showMessage(text, color) {
  const msg = document.getElementById('message');
  msg.textContent = text;
  msg.style.color = color;
}


function showUser(username) {
  document.getElementById('login-box').style.display = 'none';
  document.getElementById('user-box').style.display = 'block';
  document.getElementById('welcome').textContent = 'Welcome, ' + username;
}


const registerForm = document.getElementById('register-form');

if (registerForm) {
  registerForm.addEventListener('submit', async function (e) {
    e.preventDefault();

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    if (username === '' || password === '') {
      showMessage('Please fill all fields', 'red');
      return;
    }

    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username, password: password })
    });
    if (!res) return;

    const data = await res.json();

    if (res.status === 201) {
      showMessage('Account created! You can login now.', 'green');
      registerForm.reset();
    } else if (data.error === 'USERNAME_TAKEN') {
      showMessage('This username is already taken', 'red');
    } else {
      showMessage('Please fill all fields', 'red');
    }
  });
}


const loginForm = document.getElementById('login-form');

if (loginForm) {
  loginForm.addEventListener('submit', async function (e) {
    e.preventDefault();

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username, password: password })
    });
    if (!res) return;

    const data = await res.json();

    if (res.status === 200) {
      showUser(data.username);
    } else {
      showMessage('Wrong username or password', 'red');
    }
  });
}


const logoutBtn = document.getElementById('logout-btn');

if (logoutBtn) {
  logoutBtn.addEventListener('click', async function () {
    const res = await apiFetch('/api/auth/logout', { method: 'POST' });
    if (!res) return;

    document.getElementById('user-box').style.display = 'none';
    document.getElementById('login-box').style.display = 'block';
    loginForm.reset();
    showMessage('You logged out', 'green');
  });
}


async function checkUser() {
  if (!document.getElementById('user-box')) return;

  const res = await apiFetch('/api/auth/me');
  if (res && res.status === 200) {
    const data = await res.json();
    showUser(data.username);
  }
}

checkUser();
