import axios from 'axios'
import dotenv from 'dotenv';

dotenv.config();
var config = process.env.PORT + '/api/'
// let serialportgsm = require('serialport-gsm')
import serialportgsm from 'serialport-gsm';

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

modem.open('COM4', options, {})

modem.on('open', data => {
    console.log('open', data)
    modem.initializeModem(() => {
        console.log('modem is initialized')
    })
})

export default {
    async sms () {
        this.check()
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
    async check () {
        return axios.request({
            url: config + 'sms-sender',
            method: 'GET'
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
            modem.sendSMS(number, content, false, (sms) => {
                console.log('send sms', sms)
                this.update(id, sms)
            })
        }
    },
    sample () {
        modem.sendSMS('639215128051', 'Merry Christmas movie review: A thriller. A murder mystery. A murder mystery. A murder mystery A murder mystery A murder mystery A murder my Merry Christmas movie review: A thriller. A murder mystery. A murder mystery. A murder mystery A murder mystery A murder mystery A murder my', false, (sms) => {
            console.log('send sms', sms)
        })
    }
}