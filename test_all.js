const { io: ioClient } = require('socket.io-client');
const mongoose = require('mongoose');
const { server } = require('./server');

const TEST_PORT = 5000;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

// Helper for making HTTP requests using native fetch
async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const res = await fetch(url, options);
  let data;
  try {
    data = await res.json();
  } catch (e) {
    data = await res.text();
  }
  return { status: res.status, ok: res.ok, data };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runTests() {
  console.log('================================================================');
  console.log('🚀 Running Comprehensive Test Suite for Lab 4: Secure Platform');
  console.log(`🌐 Target: ${BASE_URL}`);
  console.log('================================================================\n');

  // Start server if not already listening
  await new Promise((resolve) => {
    if (!server.listening) {
      server.listen(TEST_PORT, '127.0.0.1', () => {
        console.log(`[test-runner] Server started on ${BASE_URL}`);
        resolve();
      });
    } else {
      resolve();
    }
  });

  // Wait a moment for MongoDB connection
  await sleep(1000);

  let passed = 0;
  let failed = 0;

  function assert(title, condition, extraInfo = '') {
    if (condition) {
      console.log(`  ✅ PASS: ${title}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${title}`);
      if (extraInfo) console.error(`     Details: ${JSON.stringify(extraInfo)}`);
      failed++;
    }
  }

  try {
    // 1. Health check
    console.log('📋 Test Group 1: Server & API Health');
    const health = await request('/api');
    assert('API root is healthy', health.status === 200 && health.data.status === 'healthy', health.data);

    // 2. Auth: Signup
    console.log('\n📋 Test Group 2: User Registration (POST /api/auth/signup)');
    const testTimestamp = Date.now();
    const victorUsername = `victor_${testTimestamp}`;
    const victorEmail = `victor_${testTimestamp}@example.com`;
    const victorPassword = 'password123';

    const signupRes = await request('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: victorUsername,
        email: victorEmail,
        password: victorPassword,
        role: 'user'
      })
    });

    assert('Signup returns 201 Created', signupRes.status === 201, signupRes.data);
    assert('Signup returns message: "User registered"', signupRes.data.message === 'User registered', signupRes.data);
    assert('Signup returns user ID (hex string)', typeof signupRes.data.id === 'string' && signupRes.data.id.length > 10, signupRes.data);
    assert('Signup returns correct username and email', signupRes.data.username === victorUsername && signupRes.data.email === victorEmail, signupRes.data);
    const userId = signupRes.data.id;

    // 3. Auth: Login
    console.log('\n📋 Test Group 3: User Login & JWT Generation (POST /api/auth/login)');
    const loginRes = await request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: victorEmail,
        password: victorPassword
      })
    });

    assert('Login returns 200 OK', loginRes.status === 200, loginRes.data);
    assert('Login returns message: "Login successful"', loginRes.data.message === 'Login successful', loginRes.data);
    assert('Login returns valid JWT token', typeof loginRes.data.token === 'string' && loginRes.data.token.split('.').length === 3, loginRes.data);
    const victorToken = loginRes.data.token;

    // 4. Protected Route without token
    console.log('\n📋 Test Group 4: Protected Routes Authentication Middleware');
    const noTokenRes = await request('/api/notes');
    assert('GET /api/notes without token returns 403 Forbidden', noTokenRes.status === 403, noTokenRes.data);
    assert('Returns exact message "No token provided"', noTokenRes.data.message === 'No token provided', noTokenRes.data);

    // 5. Protected Route with invalid token
    const invalidTokenRes = await request('/api/notes', {
      headers: { Authorization: 'Bearer thisisinvalidtoken' }
    });
    assert('GET /api/notes with invalid token returns 401 Unauthorized', invalidTokenRes.status === 401, invalidTokenRes.data);

    // 6. Notes CRUD: Create First Note
    console.log('\n📋 Test Group 5: Notes CRUD Operations (Matching Fig 2)');
    const note1Res = await request('/api/notes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${victorToken}`
      },
      body: JSON.stringify({
        title: 'My First Note',
        content: 'This is my first note of web dev -III'
      })
    });

    assert('POST /api/notes returns 201 Created', note1Res.status === 201, note1Res.data);
    assert('Note contains title and content', note1Res.data.title === 'My First Note' && note1Res.data.content === 'This is my first note of web dev -III', note1Res.data);
    assert('Note owner matches authenticated user ID', note1Res.data.owner === userId, note1Res.data);
    assert('Note contains timestamps (createdAt, updatedAt)', !!note1Res.data.createdAt && !!note1Res.data.updatedAt, note1Res.data);
    const note1Id = note1Res.data._id;

    // 7. Notes CRUD: Create Second Note
    const note2Res = await request('/api/notes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${victorToken}`
      },
      body: JSON.stringify({
        title: 'My Second Note',
        content: 'This is my second note of web dev -III'
      })
    });
    assert('POST /api/notes (second note) returns 201 Created', note2Res.status === 201, note2Res.data);

    // 8. Notes CRUD: Get All Notes
    const getNotesRes = await request('/api/notes', {
      headers: { Authorization: `Bearer ${victorToken}` }
    });
    assert('GET /api/notes returns 200 OK', getNotesRes.status === 200, getNotesRes.data);
    assert('GET /api/notes returns array of at least 2 notes', Array.isArray(getNotesRes.data) && getNotesRes.data.length >= 2, getNotesRes.data);

    // 9. Notes CRUD: Update Note
    const updateNoteRes = await request(`/api/notes/${note1Id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${victorToken}`
      },
      body: JSON.stringify({
        title: 'My First Note (Updated)',
        content: 'Updated content for web dev lab 4'
      })
    });
    assert('PUT /api/notes/:id returns 200 OK', updateNoteRes.status === 200, updateNoteRes.data);
    assert('Note title was updated', updateNoteRes.data.title === 'My First Note (Updated)', updateNoteRes.data);

    // 10. RBAC: Role-Based Access Control
    console.log('\n📋 Test Group 6: Role-Based Access Control (RBAC)');
    const rbacUserDenied = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${victorToken}` }
    });
    assert('Standard user on /api/admin/users returns 403 Forbidden', rbacUserDenied.status === 403, rbacUserDenied.data);

    // Create Admin user
    const adminUsername = `admin_${testTimestamp}`;
    const adminEmail = `admin_${testTimestamp}@example.com`;
    const adminPass = 'adminpass123';
    await request('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: adminUsername,
        email: adminEmail,
        password: adminPass,
        role: 'admin'
      })
    });

    const adminLoginRes = await request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminEmail, password: adminPass })
    });
    const adminToken = adminLoginRes.data.token;

    const rbacAdminAllowed = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert('Admin user accessing /api/admin/users returns 200 OK', rbacAdminAllowed.status === 200, rbacAdminAllowed.data);
    assert('Admin users list returns users array', Array.isArray(rbacAdminAllowed.data.users), rbacAdminAllowed.data);

    // 11. Socket.IO Real-Time Chat (Matching Fig 3)
    console.log('\n📋 Test Group 7: Real-Time Chat via Socket.IO (Matching Fig 3)');

    await new Promise((resolve, reject) => {
      const client1 = ioClient(BASE_URL, { reconnection: false, timeout: 3000 });
      const client2 = ioClient(BASE_URL, { reconnection: false, timeout: 3000 });

      let client1Joined = false;
      let client2Joined = false;
      let messagesReceived = [];

      const cleanup = () => {
        client1.disconnect();
        client2.disconnect();
        resolve();
      };

      client1.on('connect', () => {
        client1.emit('joinRoom', { room: 'general', username: 'Aditi' });
        client1Joined = true;
      });

      client2.on('connect', () => {
        client2.emit('joinRoom', { room: 'general', username: 'Rohan' });
        client2Joined = true;
      });

      client2.on('message', (msg) => {
        messagesReceived.push(msg);
      });

      // Send chat messages once both are connected
      setTimeout(() => {
        assert('Client 1 (Aditi) connected and joined room general', client1Joined);
        assert('Client 2 (Rohan) connected and joined room general', client2Joined);

        // Aditi sends message 1
        client1.emit('chatMessage', {
          room: 'general',
          user: 'Aditi',
          message: 'Hey team, backend is ready 🚀'
        });

        setTimeout(() => {
          // Rohan sends message 2
          client2.emit('chatMessage', {
            room: 'general',
            user: 'Rohan',
            message: 'Testing chat now...'
          });
        }, 200);

        setTimeout(() => {
          // Aditi sends message 3
          client1.emit('chatMessage', {
            room: 'general',
            user: 'Aditi',
            message: 'Messages arriving in real time 📭'
          });
        }, 400);

        setTimeout(() => {
          assert('Client 2 received broadcasted real-time messages', messagesReceived.length >= 2, messagesReceived);
          cleanup();
        }, 800);
      }, 600);

      client1.on('connect_error', (err) => {
        assert('Socket client 1 error', false, err.message);
        cleanup();
      });
    });

  } catch (error) {
    console.error('Unexpected test error:', error);
    failed++;
  } finally {
    // Close resources cleanly
    server.close();
    await mongoose.connection.close();
  }

  console.log('\n================================================================');
  console.log(`📊 Test Results: Passed: ${passed} | Failed: ${failed}`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

if (require.main === module) {
  runTests();
}

module.exports = runTests;
