import axios from 'axios'
import dotenv from 'dotenv';
import moment from 'moment';

import cron from 'cron';

dotenv.config();
var config = process.env.API + '/api/'
// let serialportgsm = require('serialport-gsm')
import serialportgsm from 'serialport-gsm';

serialportgsm.list().then(ports => {
  ports.forEach(port => {
    console.log(`Port: ${port.path} - ${port.manufacturer || 'Unknown Manufacturer'}`);
  });
}).catch(err => {
  console.error('Error listing ports:', err);
});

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
const port = 'COM3'; // or COM3 on Windows

axios.defaults.httpsAgent = new https.Agent({ rejectUnauthorized: false });

// modem.open('COM3', options, {})

modem.open(port, options, () => {
  console.log('Modem initialized');

  setInterval(async () => {
    // const { data: messages } = await axios.get(`${BASE_URL}sms/pending`, {
    //     httpsAgent: agent
    // });
    // console.log(`Sending SMS to ${messages}`);
    try {
        const { data: messages } = await axios.get(`${BASE_URL}sms/pending`);
        console.log(`Getting pending SMS to ${BASE_URL}sms/pending`);
        for (const msg of messages) {
            console.log(`Sending SMS to ${msg.recipient}: ${msg.id}`);
            // var _number = msg
            // _number = _number.recipient
            // _number = '63' + _number.substring(1)
            // console.log(`Getting pending SMS to ${BASE_URL}sms/update-status`);
            const { data } = await axios.post(`${BASE_URL}sms/update-status`, {
                id: msg.id,
                dispatch_status_id: 2
            });
            console.log(`Sending SMS response ${data}`);
            // modem.sendSMS(_number, msg.content, false, async (result) => {
            //     if (result.success) {
            //         await axios.post(`${BASE_URL}/sms/update-status`, {
            //             id: msg.id,
            //             dispatch_status_id: 2,
            //             httpsAgent: agent
            //         });
            //         console.log('✅ SMS sent');
            //     } else {
            //         await axios.post(`${BASE_URL}/sms/update-status`, {
            //             id: msg.id,
            //             dispatch_status_id: 3,
            //             httpsAgent: agent
            //         });
            //         console.log('❌ SMS failed');
            //     }
            // });
        }
    } catch (err) {
        console.log('BASE_URL', BASE_URL)
        console.error('API or Modem error:', err.message);
    }
  }, 5000); // Poll every 5 seconds
});

const sms = async () => {
    check({})
        .then((res) => {
            if (res) {
                console.log('>>>>>>>>>>>', res)
                // check({
                //     dispatch_id: res.id,
                //     status_id: 2
                // })
                // return this.send(res.recipient, res.id)
                var n = res
                n = n.recipient
                // console.log('sms', '63' + n.substring(1))
                n = '63' + n.substring(1)
                return send(n, res.content, res.id)
            }
        })
}
import https from 'https';
const check = async (params) => {
    return axios.request({
        url: config + 'dispatch/check',
        method: 'GET',
        params,
        httpsAgent: new https.Agent({
            rejectUnauthorized: false
        })
    })
        .then((res) => {
            // console.log('sms', res)
            return res.data
        })
        .catch((err) => {
            console.log('err', err)
        })
}

const send = (number, content, id) => {
    if (number) {
        modem.sendSMS(number, content, false, (err, sms) => {
            if (err) {
                check({
                    dispatch_id: id,
                    status_id: 3
                })
                return
            }
            console.log('send sms', sms)
            check({
                dispatch_id: id,
                status_id: 2
            })
        })
    }
}

// const schedule = new cron.CronJob('*/5 * * * * *', () => {
//     console.log('Getting Schd ' + moment().format('LTS'))
//     sms()
//     console.log(config + 'dispatch/check')
// }, null, true, 'Asia/Manila')
// schedule.start()


// modem.on('open', data => {
//     modem.initializeModem(() => {
//         console.log('modem is initialized')
//         modem.sendSMS('639000000000', 'Message', tru, (sms) => {
//             console.log('send sms', sms)
//         })
//     })
// })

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
    async sms () {
        this.check({})
            .then((res) => {
                if (res.id) {
                    // return this.send(res.recipient, res.id)
                    var n = res
                    n = n.recipient
                    // console.log('sms', '63' + n.substring(1))
                    n = '63' + n.substring(1)
                    return this.send(n, res.content, res.id)
                }
            })
    },
    async check (params) {
        return axios.request({
            url: config + 'dispatch/check',
            method: 'GET',
            params
        })
            .then((res) => {
                // console.log('sms', res)
                return res.data
            })
            .catch((err) => {
                console.log('err', err.error)
            })
    },
    async update (id, message) {
        return axios.request({
            url: config + 'sms-sender/update',
            method: 'PUT',
            data: {
                id
            }
        })
            .then((res) => {
                return res
            })
            .catch((err) => {
                console.log('err', err.error)
            })
    },
    list () {
        return serialportgsm.list((err, result) => {
            console.log(result)
            return result;
        })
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