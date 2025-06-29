import { SerialPort, ReadlineParser } from 'serialport'

const port = new SerialPort({
  path: 'COM4',   // Adjust to your device, e.g., COM3 on Windows
  baudRate: 9600,         // Common baud rate for relay controllers
})

const parser = port.pipe(new ReadlineParser({ delimiter: '\r\n' }));

port.on('open', () => {
  console.log('Serial port opened ✅')
  
  // Turn relay ON
  port.write('1', (err) => {
    if (err) {
      return console.error('Error writing ON signal:', err.message)
    }
    console.log('Relay turned ON ⚡️')

    // Wait 5 seconds, then turn relay OFF
    setTimeout(() => {
      port.write('0', (err) => {
        if (err) {
          return console.error('Error writing OFF signal:', err.message)
        }
        console.log('Relay turned OFF 📴')
        port.close()
      })
    }, 5000)
  })
})


parser.on("data", (data) => {
  console.log("Received:", data);
  // Example: parse turnstile status or card read info
  if (data.includes("CARD_OK")) {
    // Open the gate by sending a command
    port.write("OPEN_GATE\r\n");
  }
});

port.on('error', (err) => {
  console.error('Serial port error:', err.message)
})

port.on('close', () => {
  console.log('Serial port closed 🔌')
})
export default {
    async list () {
        return [];
    }
}