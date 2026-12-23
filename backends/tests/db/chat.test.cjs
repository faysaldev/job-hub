const assert = require('node:assert/strict');
const { io } = require('socket.io-client');
const { suite, call, person, company, job, teammate, apply, eventually, dist, model, api } = require('./support.cjs');
const test = suite();

const connect = (user) => new Promise((resolve, reject) => {
  const socket = io(api(), { auth: { token: user.token }, transports: ['websocket'], reconnection: false });
  socket.seen = [];
  socket.onAny((event, data) => socket.seen.push([event, data]));
  socket.once('connect', () => resolve(socket)); socket.once('connect_error', reject);
});
const received = (socket, event, match = () => true) =>
  eventually(() => socket.seen.find(([name, data]) => name === event && match(data))?.[1]);
const hired = async () => {
  const owner = await person('recruiter'), seeker = await person('seeker');
  const employer = await company(owner);
  const mate = await teammate(owner, employer);
  await model('Seeker/seeker').create({ userId: seeker.id, privacy: { allowContact: false } });
  const listing = await job(owner, employer);
  const id = (await apply(seeker, listing)).data.application._id;
  return { owner, seeker, mate, employer, id };
};
const service = () => dist('domains/Conversations/conversations.services').default;
const message = (from, to, thread, content = 'Hello') => ({ conversationId: String(thread), senderId: from.id, receiverId: to.id, content });

test('the recruiter handling an application can chat, despite a contact preference', async () => {
  const { owner, seeker, mate, id } = await hired();
  assert.equal((await call('POST', '/conversations', mate, { participants: seeker.id })).status, 403, 'not before screening');
  assert.equal((await call('PATCH', `/applications/${id}`, mate, { action: 'stage', status: 'under_review' })).status, 200);
  const [thread] = await service().getUserConversationsService(mate.id);
  assert.equal(thread.participants[0]._id.toString(), seeker.id);
  assert.equal(thread.participants[0].email, seeker.email);
  assert.equal((await call('POST', '/conversations', mate, { participants: seeker.id })).status < 300, true);
  const inbox = await service().getUserConversationsService(seeker.id);
  assert.equal(inbox.length, 1, 'the owner thread stays hidden until used');
  assert.ok(!JSON.stringify(inbox).includes('@example.com'), 'recruiter email is not shown');
  assert.equal((await service().getUserConversationsService(owner.id)).length, 1);
  await call('PATCH', `/applications/${id}`, owner, { action: 'stage', status: 'shortlisted' });
  assert.equal((await service().getUserConversationsService(mate.id))[0].status, 'shortlisted');
});

test('notifications arrive live, once, with the right link and unread count', async () => {
  const { seeker, mate, id } = await hired();
  const candidate = await connect(seeker);
  await call('PATCH', `/applications/${id}`, mate, { action: 'stage', status: 'under_review' });
  assert.ok(await received(candidate, 'notification:new'), 'stage change arrives live');
  const [thread] = await service().getUserConversationsService(mate.id);
  const recruiter = await connect(mate);
  recruiter.emit('message:send', message(mate, seeker, thread._id));
  assert.equal((await received(candidate, 'message:new')).message.content, 'Hello', 'an online person sees the message itself');
  candidate.close();
  await eventually(async () => !(await dist('config/socketio').isUserOnline(seeker.id)));
  const chats = (user) => model('Notifications/notifications').find({ receiver: user.id, title: /New message/ }).lean();
  recruiter.emit('message:send', message(mate, seeker, thread._id, 'One'));
  recruiter.emit('message:send', message(mate, seeker, thread._id, 'Two'));
  assert.ok(await eventually(async () => (await service().getUserConversationsService(seeker.id))[0].unreadCount === 3));
  assert.ok(await eventually(async () => (await chats(seeker)).length));
  await new Promise((resolve) => setTimeout(resolve, 150));
  const [notice, ...others] = await chats(seeker);
  assert.equal(others.length, 0, 'one notice per burst');
  assert.match(notice.link, /^\/job-seeker\/messages/);
  recruiter.close();
  await eventually(async () => !(await dist('config/socketio').isUserOnline(mate.id)));
  const back = await connect(seeker);
  back.emit('message:send', message(seeker, mate, thread._id, 'Hi'));
  assert.ok(await eventually(async () => (await chats(mate)).length));
  assert.match((await chats(mate))[0].link, /^\/recruiter\//);
  assert.equal((await service().getUserConversationsService(mate.id))[0].lastMessage, 'Hi');
  back.close();
});

test('blocking stops messages both ways', async () => {
  const { seeker, mate, id } = await hired();
  await call('PATCH', `/applications/${id}`, mate, { action: 'stage', status: 'under_review' });
  const [thread] = await service().getUserConversationsService(mate.id);
  const Message = model('Messages/message');
  assert.equal((await call('PUT', `/users/blocked/${mate.id}`, seeker, { blocked: true })).status, 200);
  assert.equal((await call('GET', '/users/blocked', seeker)).data.length, 1);
  const recruiter = await connect(mate), candidate = await connect(seeker);
  recruiter.emit('message:send', message(mate, seeker, thread._id));
  candidate.emit('message:send', message(seeker, mate, thread._id));
  await new Promise((resolve) => setTimeout(resolve, 300));
  assert.equal(await Message.countDocuments({ conversationId: thread._id }), 0);
  await call('PUT', `/users/blocked/${mate.id}`, seeker, { blocked: false });
  recruiter.emit('message:send', message(mate, seeker, thread._id));
  assert.ok(await eventually(() => Message.countDocuments({ conversationId: thread._id })));
  recruiter.close(); candidate.close();
});

test('signing out closes open connections, and floods are refused', async () => {
  const user = await person('seeker');
  const socket = await connect(user);
  for (let i = 0; i < 170; i++) socket.emit('conversations:get', {});
  assert.ok(await received(socket, 'socket:error', (data) => /too quickly/.test(data.message)));
  await dist('domains/Auth/auth.token.services').revokeAllSessions(user.id);
  assert.ok(await eventually(() => socket.disconnected));
});
