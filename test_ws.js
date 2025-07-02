// Node.js WebSocket Test Script

const https = require('http'); // Using http since it's a local IP
const { io } = require('socket.io-client');

const loginOptions = {
  hostname: '10.16.60.36',
  port: 3000,
  path: '/auth/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
};

const loginData = JSON.stringify({
  emailOrUsername: 'morgan',
  password: 'morgan',
});

console.log('Attempting to log in...');

const req = https.request(loginOptions, (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    if (res.statusCode === 200) {
      console.log('Login successful.');
      const response = JSON.parse(data);
      const wsTicket = response.data.ws_ticket;

      if (wsTicket) {
        console.log(`Successfully got ws_ticket: ${wsTicket.substring(0, 20)}...`);
        testWebSocket(wsTicket);
      } else {
        console.error('Failed to get ws_ticket from response.');
      }
    } else {
      console.error(`Login failed with status code: ${res.statusCode}`);
      console.error('Response:', data);
    }
  });
});

req.on('error', (error) => {
  console.error('Error during login request:', error);
});

req.write(loginData);
req.end();

function testWebSocket(ticket) {
  console.log('Connecting to WebSocket server...');

  const socket = io('ws://10.16.60.36:3001', {
    transports: ['websocket'],
    query: {
      ticket: ticket
    }
  });

  socket.on('connect', () => {
    console.log('✅ WebSocket connection established! Socket ID:', socket.id);
    console.log('Connection will be closed in 10 seconds.');
    setTimeout(() => {
      socket.disconnect();
    }, 10000);
  });

  socket.on('disconnect', (reason) => {
    console.log('❌ WebSocket disconnected. Reason:', reason);
  });

  socket.on('connect_error', (error) => {
    console.error('Error connecting to WebSocket:', error.message);
  });
}