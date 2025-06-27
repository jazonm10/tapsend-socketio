import axios from 'axios'
import dotenv from 'dotenv';
import moment from 'moment';
import https from 'https';
import cron from 'cron';

dotenv.config();
var config = process.env.API + '/api/'
// let serialportgsm = require('serialport-gsm')
import serialportgsm from 'serialport-gsm';

const portSelected = 'COM9';
let accept = ['wch.cn'];

let modem = serialportgsm.Modem()
let options = {
    baudRate: 9600,
    dataBits: 8,
    stopBits: 1,
    parity: 'none',
    rtscts: false,
    xon: false,
    xoff: false,
    xany: false,
    autoDeleteOnReceive: true,
    enableConcatenation: true,
    incomingCallIndication: true,
    incomingSMSIndication: true,
    pin: '',
    customInitCommand: '',
    cnmiCommand: 'AT+CMGS=GSM',
    logger: console
}

const BASE_URL = config; // Laravel API base
 // or COM3 on Windows

axios.defaults.httpsAgent = new https.Agent({ rejectUnauthorized: false });


// modem.open('COM3', options, {})
const sendSMS = async () => {
    setInterval(async () => {
        try {
            const { data: messages } = await axios.get(`${BASE_URL}sms/pending`);
            console.log(`Getting pending SMS to ${BASE_URL}sms/pending`);
            for (const msg of messages) {
                console.log(`Sending SMS to ${msg.recipient}: ${msg.id}`);
                var _number = msg
                _number = _number.recipient
                _number = '63' + _number.substring(1)
                modem.sendSMS(_number, msg.content, false, async (res) => {
                    // console.log('res ----------------------------------------------->', res, err)
                    var status = ['success']
                    if (status.includes(res.status)) {
                        await axios.post(`${BASE_URL}sms/update-status`, {
                            id: msg.id,
                            dispatch_status_id: 2
                        });
                        console.log('✅ SMS sent');
                    } else {
                        await axios.post(`${BASE_URL}sms/update-status`, {
                            id: msg.id,
                            dispatch_status_id: 3
                        });
                        console.log('❌ SMS failed');
                    }
                });
            }
        } catch (err) {
            console.log('BASE_URL', BASE_URL)
            console.error('API or Modem error:', err.message);
        }
    }, 20000); // Poll every 20 seconds
}

serialportgsm.list().then(ports => {
    const modemPort = ports.find(p => p.manufacturer && p.manufacturer.includes('wch.cn'));
    if (!modemPort) {
        console.error('❌ Could not find modem!');
        return;
    }
    const port = modemPort.path; // e.g., /dev/ttyUSB2
    const options = { baudRate: 115200 };
    console.log(`✅ Connecting: ${modemPort.friendlyName}`);

    modem.open(port, options, (err) => {
        if (err) {
            console.error(`❌ Failed to open port ${port}:`, err.message);
            return;
        }
        console.log(`✅ Successfully opened modem on dynamic port: ${port}`);
        sendSMS();
    });
}).catch(err => {
  console.error('Error listing ports:', err);
});

modem.on('onSendingMessage', result => {
    console.log('onSendingMessage', result)
})

modem.on('onNewMessage', result => {
    console.log('onNewMessage', result)
})

// modem.open('COM3', options, {})

// modem.on('open', data => {
//     console.log('open', data)
//     modem.initializeModem(() => {
//         console.log('modem is initialized')
//     })
// })

export default {
    async list () {
        return await serialportgsm.list()
    },
    model_serial () {
        return modem.getModemSerial((err, result) => {
            console.log(result)
            return result;
        })
    },
    own_number () {
        return modem.getOwnNumber((err, result) => {
            console.log(result)
            return result;
        })
    },
    send (number, content, id) {
        if (number) {
            modem.sendSMS(number, content, false, (err,sms) => {
                if (err) {
                    this.check({
                        dispatch_id: id,
                        status_id: 3
                    })
                    return
                }
                console.log('send sms', sms)
                this.check({
                    dispatch_id: id,
                    status_id: 2
                })
            })
        }
    },
    sample () {
        modem.sendSMS('639215128051', 'Merry Christmas movie review: A thriller. A murder mystery. A murder mystery. A murder mystery A murder mystery A murder mystery A murder my Merry Christmas movie review: A thriller. A murder mystery. A murder mystery. A murder mystery A murder mystery A murder mystery A murder my', false, (sms) => {
            console.log('send sms', sms)
        })
    }
}