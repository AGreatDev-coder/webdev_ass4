// Frontend JavaScript for Lab 4
let currentToken = localStorage.getItem('token') || '';
let currentUser = JSON.parse(localStorage.getItem('user') || 'null');
let currentRoom = 'general';
let socket = null;

// Initialize when DOM loads
document.addEventListener('DOMContentLoaded', () => {
  setupTabs();
  setupAuthForms();
  setupNotesHandlers();
  setupAdminHandlers();
  setupSocketChat();
  setupDemoRunner();
  updateAuthUI();

  if (currentToken) {
    loadNotes();
  }
});

// Logger helper for live console drawer
function logConsole(message, type = 'info') {
  const container = document.getElementById('console-output');
  if (!container) return;
  const line = document.createElement('div');
  line.className = `console-line ${type}`;
  const timestamp = new Date().toLocaleTimeString();
  line.textContent = `[${timestamp}] ${message}`;
  container.appendChild(line);
  container.scrollTop = container.scrollHeight;
}

document.getElementById('clear-console-btn').addEventListener('click', () => {
  document.getElementById('console-output').innerHTML = '';
});

// Setup tab navigation
function setupTabs() {
  const tabs = document.querySelectorAll('.tab-btn');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));

      tab.classList.add('active');
      const targetPane = document.getElementById(tab.dataset.tab);
      if (targetPane) targetPane.classList.add('active');
    });
  });
}

// Update authentication UI elements
function updateAuthUI() {
  const jwtDisplay = document.getElementById('jwt-display');
  const userSessionBadge = document.getElementById('user-session-badge');
  const headerUsername = document.getElementById('header-username');
  const headerRole = document.getElementById('header-role');
  const chatUsernameInput = document.getElementById('chat-username-input');

  if (currentToken && currentUser) {
    jwtDisplay.value = currentToken;
    userSessionBadge.style.display = 'inline-flex';
    headerUsername.textContent = currentUser.username;
    headerRole.textContent = currentUser.role || 'user';
    if (chatUsernameInput) chatUsernameInput.value = currentUser.username;
  } else {
    jwtDisplay.value = '';
    userSessionBadge.style.display = 'none';
  }
}

// Auth Form Listeners
function setupAuthForms() {
  const signupForm = document.getElementById('signup-form');
  const loginForm = document.getElementById('login-form');
  const copyBtn = document.getElementById('copy-token-btn');
  const logoutBtn = document.getElementById('header-logout-btn');

  // Copy token
  copyBtn.addEventListener('click', () => {
    const jwt = document.getElementById('jwt-display').value;
    if (jwt) {
      navigator.clipboard.writeText(jwt);
      logConsole('JWT copied to clipboard', 'success');
      alert('JWT Token copied to clipboard!');
    }
  });

  // Logout
  logoutBtn.addEventListener('click', () => {
    currentToken = '';
    currentUser = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    updateAuthUI();
    document.getElementById('notes-list').innerHTML = '<p class="placeholder-text">Logged out. Please log in to view notes.</p>';
    logConsole('User logged out', 'info');
  });

  // Signup
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('signup-username').value;
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const role = document.getElementById('signup-role').value;

    logConsole(`POST /api/auth/signup - Signing up user "${username}"...`, 'info');

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password, role })
      });
      const data = await res.json();

      if (res.status === 201) {
        logConsole(`Status 201 Created: ${JSON.stringify(data)}`, 'success');
        alert(`User registered successfully!\nID: ${data.id}\nUsername: ${data.username}`);
        // Populate login form
        document.getElementById('login-email').value = email;
        document.getElementById('login-password').value = password;
      } else {
        logConsole(`Signup Failed (${res.status}): ${data.message}`, 'error');
        alert(`Signup error: ${data.message}`);
      }
    } catch (err) {
      logConsole(`Network Error: ${err.message}`, 'error');
    }
  });

  // Login
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    logConsole(`POST /api/auth/login - Logging in "${email}"...`, 'info');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();

      if (res.status === 200) {
        currentToken = data.token;
        localStorage.setItem('token', currentToken);

        // Fetch user profile
        const meRes = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${currentToken}` }
        });
        if (meRes.ok) {
          currentUser = await meRes.json();
          localStorage.setItem('user', JSON.stringify(currentUser));
        } else {
          currentUser = { email, username: email.split('@')[0], role: 'user' };
        }

        updateAuthUI();
        logConsole(`Status 200 OK: Login successful! JWT received.`, 'success');
        loadNotes();
        alert('Login successful! JWT stored and active.');
      } else {
        logConsole(`Login Failed (${res.status}): ${data.message}`, 'error');
        alert(`Login failed: ${data.message}`);
      }
    } catch (err) {
      logConsole(`Network Error: ${err.message}`, 'error');
    }
  });
}

// Notes Handlers (Protected Routes CRUD)
function setupNotesHandlers() {
  const createForm = document.getElementById('create-note-form');
  const refreshBtn = document.getElementById('refresh-notes-btn');
  const testUnauthBtn = document.getElementById('test-unauthorized-btn');

  // Test unauthorized request (Fig 1 bottom / Fig 2: Status 403 No token provided)
  testUnauthBtn.addEventListener('click', async () => {
    logConsole('Testing GET /api/notes without Authorization header...', 'warn');
    try {
      const res = await fetch('/api/notes');
      const data = await res.json();
      logConsole(`Response Status: ${res.status} Forbidden - ${JSON.stringify(data)}`, 'error');
      alert(`Expected 403 Response Received:\nStatus: ${res.status} Forbidden\nBody: ${JSON.stringify(data, null, 2)}`);
    } catch (err) {
      logConsole(`Network error: ${err.message}`, 'error');
    }
  });

  // Refresh notes
  refreshBtn.addEventListener('click', () => {
    loadNotes();
  });

  // Create Note
  createForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentToken) {
      alert('Please log in first to get a JWT token!');
      return;
    }

    const title = document.getElementById('note-title').value;
    const content = document.getElementById('note-content').value;

    logConsole(`POST /api/notes with JWT - Creating "${title}"...`, 'info');

    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentToken}`
        },
        body: JSON.stringify({ title, content })
      });
      const data = await res.json();

      if (res.status === 201) {
        logConsole(`Status 201 Created: ${JSON.stringify(data)}`, 'success');
        document.getElementById('note-title').value = '';
        document.getElementById('note-content').value = '';
        loadNotes();
      } else {
        logConsole(`Error (${res.status}): ${data.message}`, 'error');
        alert(`Note creation failed: ${data.message}`);
      }
    } catch (err) {
      logConsole(`Network error: ${err.message}`, 'error');
    }
  });
}

// Load Notes for current user
async function loadNotes() {
  if (!currentToken) return;

  logConsole('GET /api/notes - Fetching user notes...', 'info');

  try {
    const res = await fetch('/api/notes', {
      headers: { Authorization: `Bearer ${currentToken}` }
    });
    const notes = await res.json();

    if (res.ok) {
      logConsole(`Status 200 OK: Loaded ${notes.length} notes`, 'success');
      document.getElementById('notes-count').textContent = notes.length;
      renderNotes(notes);
    } else {
      logConsole(`Error fetching notes (${res.status}): ${notes.message}`, 'error');
    }
  } catch (err) {
    logConsole(`Network error: ${err.message}`, 'error');
  }
}

// Render Notes to grid
function renderNotes(notes) {
  const container = document.getElementById('notes-list');
  if (!notes || notes.length === 0) {
    container.innerHTML = '<p class="placeholder-text">No notes yet. Create your first note above!</p>';
    return;
  }

  container.innerHTML = notes.map((note) => `
    <div class="note-card" data-id="${note._id}">
      <div>
        <div class="note-card-title">${escapeHtml(note.title)}</div>
        <div class="note-card-content">${escapeHtml(note.content)}</div>
      </div>
      <div>
        <div class="note-card-meta">
          ID: ${note._id}<br>
          Owner: ${note.owner}<br>
          Created: ${new Date(note.createdAt).toLocaleString()}
        </div>
        <div class="note-card-actions">
          <button class="btn-xs" onclick="editNotePrompt('${note._id}', '${escapeQuotes(note.title)}', '${escapeQuotes(note.content)}')">✏️ Edit</button>
          <button class="btn-xs" style="color: #f87171;" onclick="deleteNoteAction('${note._id}')">🗑️ Delete</button>
        </div>
      </div>
    </div>
  `).join('');
}

// Edit note helper
window.editNotePrompt = async (id, currentTitle, currentContent) => {
  const newTitle = prompt('Edit Note Title:', currentTitle);
  if (newTitle === null) return;
  const newContent = prompt('Edit Note Content:', currentContent);
  if (newContent === null) return;

  try {
    const res = await fetch(`/api/notes/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${currentToken}`
      },
      body: JSON.stringify({ title: newTitle, content: newContent })
    });
    const data = await res.json();
    if (res.ok) {
      logConsole(`PUT /api/notes/${id} - Note updated successfully`, 'success');
      loadNotes();
    } else {
      logConsole(`Update failed: ${data.message}`, 'error');
      alert(`Update failed: ${data.message}`);
    }
  } catch (err) {
    logConsole(`Network error: ${err.message}`, 'error');
  }
};

// Delete note helper
window.deleteNoteAction = async (id) => {
  if (!confirm('Are you sure you want to delete this note?')) return;

  try {
    const res = await fetch(`/api/notes/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${currentToken}` }
    });
    const data = await res.json();
    if (res.ok) {
      logConsole(`DELETE /api/notes/${id} - Note deleted`, 'success');
      loadNotes();
    } else {
      logConsole(`Delete failed: ${data.message}`, 'error');
      alert(`Delete failed: ${data.message}`);
    }
  } catch (err) {
    logConsole(`Network error: ${err.message}`, 'error');
  }
};

// Admin Panel Handlers (RBAC testing)
function setupAdminHandlers() {
  const fetchUsersBtn = document.getElementById('fetch-admin-users-btn');
  const fetchNotesBtn = document.getElementById('fetch-admin-notes-btn');
  const usersContainer = document.getElementById('admin-users-container');
  const notesContainer = document.getElementById('admin-notes-container');

  fetchUsersBtn.addEventListener('click', async () => {
    logConsole('GET /api/admin/users - Testing Admin RBAC...', 'info');
    try {
      const res = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${currentToken}` }
      });
      const data = await res.json();
      usersContainer.innerHTML = `<pre>${JSON.stringify(data, null, 2)}</pre>`;
      if (res.ok) {
        logConsole(`Status 200 OK: Admin verified! ${data.count} users found`, 'success');
      } else {
        logConsole(`Status ${res.status}: ${data.message}`, 'error');
      }
    } catch (err) {
      logConsole(`Error: ${err.message}`, 'error');
    }
  });

  fetchNotesBtn.addEventListener('click', async () => {
    logConsole('GET /api/admin/notes - Testing Admin RBAC...', 'info');
    try {
      const res = await fetch('/api/admin/notes', {
        headers: { Authorization: `Bearer ${currentToken}` }
      });
      const data = await res.json();
      notesContainer.innerHTML = `<pre>${JSON.stringify(data, null, 2)}</pre>`;
      if (res.ok) {
        logConsole(`Status 200 OK: Admin verified! ${data.count} notes found across users`, 'success');
      } else {
        logConsole(`Status ${res.status}: ${data.message}`, 'error');
      }
    } catch (err) {
      logConsole(`Error: ${err.message}`, 'error');
    }
  });
}

// Socket.IO Real-Time Chat
function setupSocketChat() {
  try {
    socket = io();

    const socketDot = document.getElementById('socket-dot');
    const socketStatusText = document.getElementById('socket-status-text');
    const chatSocketId = document.getElementById('chat-socket-id');

    socket.on('connect', () => {
      socketDot.classList.add('online');
      socketStatusText.textContent = 'Connected';
      chatSocketId.textContent = `Socket ID: ${socket.id}`;
      logConsole(`Socket.IO Connected (ID: ${socket.id})`, 'success');

      // Join default room 'general'
      joinRoom('general');
    });

    socket.on('disconnect', () => {
      socketDot.classList.remove('online');
      socketStatusText.textContent = 'Disconnected';
      logConsole('Socket.IO Disconnected', 'warn');
    });

    // Handle incoming messages
    socket.on('message', (data) => {
      appendChatMessage(data);
    });

    // Handle room notifications
    socket.on('room_notice', (notice) => {
      appendSystemNotice(notice.message);
    });

    // Room item clicks
    document.querySelectorAll('.room-item').forEach((item) => {
      item.addEventListener('click', () => {
        document.querySelectorAll('.room-item').forEach((i) => i.classList.remove('active'));
        item.classList.add('active');
        joinRoom(item.dataset.room);
      });
    });

    // Custom room join
    document.getElementById('join-custom-room-btn').addEventListener('click', () => {
      const input = document.getElementById('custom-room-input');
      const room = input.value.trim().toLowerCase();
      if (room) {
        joinRoom(room);
        input.value = '';
      }
    });

    // Chat form submit
    const chatForm = document.getElementById('chat-send-form');
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('chat-message-input');
      const message = input.value.trim();
      if (!message) return;

      const user = document.getElementById('chat-username-input').value.trim() || 'Anonymous';

      socket.emit('chatMessage', {
        room: currentRoom,
        user,
        message
      });

      input.value = '';
    });

    // Simulation buttons matching Fig 3
    document.getElementById('sim-aditi-btn').addEventListener('click', () => {
      socket.emit('chatMessage', {
        room: currentRoom,
        user: 'Aditi',
        message: 'Hey team, backend is ready 🚀'
      });
    });

    document.getElementById('sim-rohan-btn').addEventListener('click', () => {
      socket.emit('chatMessage', {
        room: currentRoom,
        user: 'Rohan',
        message: 'Testing chat now...'
      });
    });

  } catch (err) {
    console.error('Socket initialization error:', err);
    logConsole(`Socket error: ${err.message}`, 'error');
  }
}

function joinRoom(room) {
  currentRoom = room;
  document.getElementById('current-room-name').textContent = `# ${room}`;
  const username = document.getElementById('chat-username-input').value || 'Anonymous';

  if (socket && socket.connected) {
    socket.emit('joinRoom', { room, username });
    logConsole(`Joined Socket.IO room "${room}"`, 'info');
  }
}

function appendChatMessage(data) {
  const container = document.getElementById('chat-messages');
  const myUsername = document.getElementById('chat-username-input').value;
  const isMine = data.user === myUsername;

  const msgEl = document.createElement('div');
  msgEl.className = `chat-msg ${isMine ? 'mine' : ''}`;

  const timeStr = data.timestamp ? new Date(data.timestamp).toLocaleTimeString() : new Date().toLocaleTimeString();

  msgEl.innerHTML = `
    <div class="chat-msg-header">
      <span class="chat-msg-sender">${escapeHtml(data.user)}</span>
      <span class="chat-msg-time">${timeStr}</span>
    </div>
    <div class="chat-msg-body">${escapeHtml(data.message)}</div>
  `;

  container.appendChild(msgEl);
  container.scrollTop = container.scrollHeight;
}

function appendSystemNotice(text) {
  const container = document.getElementById('chat-messages');
  const notice = document.createElement('div');
  notice.className = 'system-message';
  notice.textContent = text;
  container.appendChild(notice);
  container.scrollTop = container.scrollHeight;
}

// Demo Runner - runs the exact steps shown in the assignment images
function setupDemoRunner() {
  const runBtn = document.getElementById('run-lab-demo-btn');
  const timeline = document.getElementById('demo-timeline');

  runBtn.addEventListener('click', async () => {
    timeline.innerHTML = '';
    runBtn.disabled = true;
    runBtn.textContent = '⏳ Executing Lab Flow...';

    const addStep = (title, data, success = true) => {
      const step = document.createElement('div');
      step.className = `timeline-step ${success ? 'success' : 'error'}`;
      step.innerHTML = `
        <div class="timeline-step-title">${title}</div>
        <div class="timeline-step-data">${typeof data === 'string' ? data : JSON.stringify(data, null, 2)}</div>
      `;
      timeline.appendChild(step);
      timeline.scrollTop = timeline.scrollHeight;
    };

    try {
      const demoEmail = `victor_${Date.now()}@example.com`;
      const demoUser = 'victor';
      const demoPass = '123456';

      // 1. Signup
      addStep('Step 1: POST /api/auth/signup', `Sending: { username: "${demoUser}", email: "${demoEmail}", password: "${demoPass}" }`);
      const signupRes = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: demoUser, email: demoEmail, password: demoPass })
      });
      const signupData = await signupRes.json();
      addStep('Step 1 Result (Status 201 Created)', signupData, signupRes.status === 201);

      // 2. Login
      addStep('Step 2: POST /api/auth/login', `Sending credentials for "${demoEmail}"`);
      const loginRes = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: demoEmail, password: demoPass })
      });
      const loginData = await loginRes.json();
      addStep('Step 2 Result (Status 200 OK - JWT Generated)', loginData, loginRes.status === 200);

      const demoToken = loginData.token;

      // 3. Unauthorized access check
      addStep('Step 3: GET /api/notes (Blocked without token)', 'Sending request without Authorization header');
      const unauthRes = await fetch('/api/notes');
      const unauthData = await unauthRes.json();
      addStep('Step 3 Result (Status 403 Forbidden - Correctly blocked!)', unauthData, unauthRes.status === 403);

      // 4. Create First Note
      addStep('Step 4: POST /api/notes (Create Note 1)', 'Title: "My First Note"\nContent: "This is my first note of web dev -III"');
      const note1Res = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${demoToken}`
        },
        body: JSON.stringify({
          title: 'My First Note',
          content: 'This is my first note of web dev -III'
        })
      });
      const note1Data = await note1Res.json();
      addStep('Step 4 Result (Status 201 Created - Note 1)', note1Data, note1Res.status === 201);

      // 5. Create Second Note
      addStep('Step 5: POST /api/notes (Create Note 2)', 'Title: "My Second Note"\nContent: "This is my second note of web dev -III"');
      const note2Res = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${demoToken}`
        },
        body: JSON.stringify({
          title: 'My Second Note',
          content: 'This is my second note of web dev -III'
        })
      });
      const note2Data = await note2Res.json();
      addStep('Step 5 Result (Status 201 Created - Note 2)', note2Data, note2Res.status === 201);

      // 6. Get Notes
      addStep('Step 6: GET /api/notes (Fetch with JWT)', 'Requesting notes list with Authorization: Bearer <JWT>');
      const getNotesRes = await fetch('/api/notes', {
        headers: { Authorization: `Bearer ${demoToken}` }
      });
      const getNotesData = await getNotesRes.json();
      addStep('Step 6 Result (Status 200 OK - List of Notes)', getNotesData, getNotesRes.status === 200);

      // 7. Socket.IO Test
      addStep('Step 7: Socket.IO Real-Time Chat Broadcast', 'Emitting test messages to room #general');
      if (socket && socket.connected) {
        socket.emit('chatMessage', {
          room: 'general',
          user: 'Aditi',
          message: 'Hey team, backend is ready 🚀'
        });
        setTimeout(() => {
          socket.emit('chatMessage', {
            room: 'general',
            user: 'Rohan',
            message: 'Testing chat now...'
          });
        }, 500);
        setTimeout(() => {
          socket.emit('chatMessage', {
            room: 'general',
            user: 'Aditi',
            message: 'Messages arriving in real time 📭'
          });
        }, 1000);
      }
      addStep('Step 7 Result: Real-time chat messages sent!', 'Check Real-Time Chat tab and server console for live logs.');

      // Update current session to demo user
      currentToken = demoToken;
      currentUser = { email: demoEmail, username: demoUser, id: signupData.id, role: 'user' };
      localStorage.setItem('token', currentToken);
      localStorage.setItem('user', JSON.stringify(currentUser));
      updateAuthUI();
      loadNotes();

    } catch (err) {
      addStep('Demo Execution Error', err.message, false);
    } finally {
      runBtn.disabled = false;
      runBtn.textContent = '▶ Run Full Lab Scenario';
    }
  });
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
}

function escapeQuotes(str) {
  if (!str) return '';
  return str.replace(/'/g, "\\'").replace(/"/g, '&quot;');
}
