import { writeFileSync } from 'node:fs';
const targets = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const target = targets.find((item) => item.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => { ws.onopen = resolve; });
let id = 0;
const pending = new Map();
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (pending.has(message.id)) {
    pending.get(message.id)(message.result);
    pending.delete(message.id);
  }
};
const send = (method, params = {}) => new Promise((resolve) => {
  const requestId = ++id;
  pending.set(requestId, resolve);
  ws.send(JSON.stringify({ id: requestId, method, params }));
});
await send('Page.enable');
const result = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
writeFileSync(process.argv[2] || 'desktop-check.png', Buffer.from(result.data, 'base64'));
console.log('saved', process.argv[2] || 'desktop-check.png');
ws.close();
