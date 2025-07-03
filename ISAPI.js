import axios from 'axios';
import https from 'https';

// Device info
const IP = 'http://127.0.0.1:8000/'; // Replace with your device's IP
const USER = 'admin';
const PASS = 'AdV@nce25!';

const username = 'YOUR_USERNAME';
const password = 'YOUR_PASSWORD';
const deviceUrl = 'http://127.0.0.1:8000/ISAPI/System/deviceInfo?format=json';

axios.get(deviceUrl, {
  auth: {
    username,
    password
  }
})
.then(response => {
  console.log('Device info:', response.data);
})
.catch(error => {
  if (error.response) {
    console.error(`Request failed: ${error.response.status} ${error.response.statusText}`);
    console.error('Response body:', error.response.data);
  } else {
    console.error('Error:', error.message);
  }
});

// HTTPS agent to allow self-signed certs (for testing only!)
const httpsAgent = new https.Agent({ rejectUnauthorized: false });

// Basic Auth header (swap to digest auth in production if needed)
const auth = Buffer.from(`${USER}:${PASS}`).toString('base64');

/**
 * Send open or close command to the barrier
 * @param {string} command - 'open' or 'close'
 */
async function controlBarrier(command) {
  try {
    if (!['open', 'close'].includes(command)) {
      throw new Error(`Invalid command: ${command}`);
    }

    const response = await axios.put(
      `https://${IP}/ISAPI/AccessControl/RemoteControl/door/1`,
      `<RemoteControlDoor><cmd>${command}</cmd></RemoteControlDoor>`,
      {
        headers: {
          'Content-Type': 'application/xml',
          Authorization: `Basic ${auth}`
        },
        httpsAgent,
        timeout: 3000
      }
    );
    console.log(`${command.toUpperCase()} command response:`, response.status, response.statusText);
  } catch (error) {
    console.error(`Error sending ${command} command:`, error.message);
  }
}

/**
 * Check current door status
 */
async function checkDoorStatus() {
  try {
    const response = await axios.get(
      `https://${IP}/ISAPI/AccessControl/Door/1`,
      {
        headers: { Authorization: `Basic ${auth}` },
        httpsAgent,
        timeout: 3000
      }
    );
    console.log('Door status XML:\n', response.data);
  } catch (error) {
    console.error('Error getting door status:', error.message);
  }
}

// Example usage: open, wait, then close
(async () => {
  console.log('Sending OPEN command...');
  await controlBarrier('open');

  console.log('Checking status after OPEN...');
  await checkDoorStatus();

  console.log('Waiting 5 seconds...');
  await new Promise(res => setTimeout(res, 5000));

  console.log('Sending CLOSE command...');
  await controlBarrier('close');

  console.log('Checking status after CLOSE...');
  await checkDoorStatus();
})();