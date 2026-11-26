const { EventEmitter } = require('events');

class AppEventEmitter extends EventEmitter {}

const appEvents = new AppEventEmitter();

// Configure event listeners to demonstrate event-driven architecture
appEvents.on('user:signup', (user) => {
  const timestamp = new Date().toISOString();
  console.log(`[Event: user:signup] [${timestamp}] New user registered: ${user.username} (${user.email}) - ID: ${user._id || user.id}`);
});

appEvents.on('user:login', (user) => {
  const timestamp = new Date().toISOString();
  console.log(`[Event: user:login] [${timestamp}] User logged in: ${user.username} (${user.email})`);
});

appEvents.on('note:created', (note) => {
  const timestamp = new Date().toISOString();
  console.log(`[Event: note:created] [${timestamp}] Note created: "${note.title}" by owner: ${note.owner}`);
});

appEvents.on('note:updated', (note) => {
  const timestamp = new Date().toISOString();
  console.log(`[Event: note:updated] [${timestamp}] Note updated: "${note.title}" (ID: ${note._id})`);
});

appEvents.on('note:deleted', (data) => {
  const timestamp = new Date().toISOString();
  console.log(`[Event: note:deleted] [${timestamp}] Note deleted: ID ${data.noteId} by user: ${data.userId}`);
});

appEvents.on('chat:message', (data) => {
  const timestamp = new Date().toISOString();
  console.log(`[Event: chat:message] [${timestamp}] Room: "${data.room}" | Sender: ${data.user} | Message: ${data.message}`);
});

module.exports = appEvents;
