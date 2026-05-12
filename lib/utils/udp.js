const events = require('events');
const dgram = require('dgram');

class UdpServer extends events.EventEmitter {
    constructor (robot) {
        super();

        this.robot = robot;
        this.udp_server = dgram.createSocket('udp4');

        setTimeout(() => {
            this.udp_server.send('ping', 3005, '10.10.12.63');
        }, 1000);
    }

    on (name, cb) {
        this.udp_server.on(name, cb);
    }

    send (topic, data) {
        this.udp_server.send(JSON.stringify({
            device: 'robot',
            topic,
            robotID: this.robot.id,
            data
        }), 3003, '10.10.12.63');
    }
}

module.exports = UdpServer;
