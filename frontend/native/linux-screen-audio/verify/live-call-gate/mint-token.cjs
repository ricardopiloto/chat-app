const crypto = require('node:crypto');

function fail(message) { throw new Error(message); }
const [room, identity, publishArg, subscribeArg] = process.argv.slice(2);
if (!room || !identity || !['true', 'false'].includes(publishArg) || !['true', 'false'].includes(subscribeArg)) {
  fail('Usage: node mint-token.cjs ROOM IDENTITY canPublish(true|false) canSubscribe(true|false)');
}
const key = process.env.LIVEKIT_API_KEY;
const secret = process.env.LIVEKIT_API_SECRET;
if (!key || !secret) fail('Set LIVEKIT_API_KEY and LIVEKIT_API_SECRET');
const now = Math.floor(Date.now() / 1000);
const header = { alg: 'HS256', typ: 'JWT' };
const payload = {
  iss: key, sub: identity, iat: now, nbf: now - 5, exp: now + 600,
  video: { room, roomJoin: true, canPublish: publishArg === 'true', canSubscribe: subscribeArg === 'true', canPublishData: false }
};
const base64url = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const unsigned = `${base64url(header)}.${base64url(payload)}`;
const signature = crypto.createHmac('sha256', secret).update(unsigned).digest('base64url');
process.stdout.write(`${unsigned}.${signature}\n`);
