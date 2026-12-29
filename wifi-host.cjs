'use strict';
// Share the running loopback game without restarting its in-memory world.
// Usage: node wifi-host.cjs <Wi-Fi IPv4 address> <game server PID>
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const {BlockList} = require('node:net');
const host = process.argv[2], pid = Number(process.argv[3]), port = 4173;
function wifiAddress() {
  return os.networkInterfaces()['Wi-Fi']?.find(v => v.family === 'IPv4' && v.address === host && !v.internal);
}
const address = wifiAddress();
if (!address || !Number.isSafeInteger(pid) || pid < 1) throw new Error('Expected the current Wi-Fi IPv4 address and server PID.');
const [subnet, prefix] = address.cidr.split('/');
const local = new BlockList();
local.addSubnet(subnet, Number(prefix));
const origin = 'http://' + host + ':' + port;
const server = http.createServer((req,res) => {
  const fail = code => { res.writeHead(code, {'Connection':'close'}); res.end(); };
  if (!local.check(req.socket.remoteAddress) || req.headers.host !== host + ':' + port) return fail(403);
  if (req.headers.origin && req.headers.origin !== origin) return fail(403);
  const name = req.url.split('?')[0];
  const room = (name === '/api/room' || name === '/api/ice') && req.method === 'POST';
  const asset = ['GET','HEAD'].includes(req.method) &&
    (name === '/' || name === '/index.html' || /^\/(?:[\w-]+\.)+(?:js|css|svg|jpg|bin|wav)$/.test(name));
  if (!room && !asset) return fail(404);
  if (Number(req.headers['content-length']) > 65536) return fail(413);
  // Never forward administrative routes or client-supplied proxy headers.
  const upstream = http.request({hostname:'127.0.0.1', port, method:req.method, path:name,
    headers:room ? {'content-type':'application/json'} : {}, timeout:10000
  }, response => {
    res.writeHead(response.statusCode, response.headers);
    response.on('error', () => res.destroy());
    response.pipe(res);
  });
  upstream.on('timeout', () => upstream.destroy());
  upstream.on('error', () => res.headersSent ? res.destroy() : fail(502));
  res.on('close', () => upstream.destroy());
  req.pipe(upstream);
});
// The live connection, under the same checks as everything else.
server.on('upgrade', (req,socket,head) => {
  socket.on('error', () => socket.destroy());
  const key = req.headers['sec-websocket-key'];
  if (req.url !== '/api/live' || !local.check(req.socket.remoteAddress) || req.headers.host !== host + ':' + port ||
    req.headers.origin && req.headers.origin !== origin || !/^[\w+/=]{20,30}$/.test(key || '')) return socket.destroy();
  const upstream = net.connect(port,'127.0.0.1',() => {
    upstream.write('GET /api/live HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ' + key + '\r\n\r\n');
    if (head.length) upstream.write(head);
    upstream.pipe(socket); socket.pipe(upstream);
  });
  upstream.setNoDelay(true); socket.setNoDelay(true);
  upstream.on('error', () => socket.destroy());
  upstream.on('close', () => socket.destroy());
  socket.on('close', () => upstream.destroy());
});
server.listen(port,host,() => console.log('Wi-Fi game at ' + origin));
setInterval(() => {
  try {
    process.kill(pid,0);
    if (wifiAddress()?.cidr === address.cidr) return;
  } catch {}
  server.close();
  server.closeAllConnections();
}, 3000).unref();

