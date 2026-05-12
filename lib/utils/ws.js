const WebSocket = require('ws');
const events = require('events');
const { isMaster } = require('cluster');

class Ws extends events.EventEmitter {
    constructor (robot) {
        super();

        this.robot = robot;

        if (!isMaster) {
            this.connect();
        }
    }

    connect () {
        log.info('ws.connect()', this.robot.id);
        if (this._close) {
            return;
        }

        if (this.ws && this.ws.readyState === this.ws.OPEN) {
            this.ws.terminate();
            this.ws = null;
        }

        if (!isMaster) {
            this.ws = new WebSocket(this.robot.environment.config.rcs_robot_server);
            this.ws.on('open', () => this.emit('open'));
            this.ws.on('error', e => log.error(this.robot.id, e.message));
            this.ws.on('close', () => {
                log.error('ws_master close:', this.robot.id);
                setTimeout(() => this.connect(), 5000);
            });
            this.ws.on('message', msg => this.message(msg));

            if (config.slave !== false) {
                if (this.slave && this.slave.readyState === this.slave.OPEN) {
                    this.slave.terminate();
                    this.slave = null;
                }
                this.slave = new WebSocket(this.robot.environment.config.rcs_robot_server);
                this.slave.on('open', () => this.emit('open'));
                this.slave.on('error', e => log.error(this.robot.id, e.message));
                this.slave.on('message', msg => this.message(msg));
                this.ws.on('close', () => {
                    log.error('ws_slave close:', this.robot.id);
                });
            }
        }

        if (config.random_disconnect.min && config.random_disconnect.max) {
            setTimeout(() => {
                if (this.ws && this.ws.readyState === this.ws.OPEN) {
                    this.ws.terminate();
                }

                if (this.slave && this.slave.readyState === this.slave.OPEN) {
                    this.slave.terminate();
                }
            }, utils.random_num(config.random_disconnect.min * 1000, config.random_disconnect.max * 1000));
        }
    }

    message (msg) {
        msg = JSON.parse(msg);

        const { random_id } = msg;
        const [topic] = msg.topic.split('#');

        if (random_id && this.is_multi_msg(topic, random_id)) {
            return;
        }

        msg.topic = topic;

        this.emit('message', msg);
    }

    // 检查此消息是否已接收
    is_multi_msg (topic, random_id) {
        if (!this.multi_random_id) this.multi_random_id = {};
        const randoms = this.multi_random_id[topic] || [];

        if (randoms.includes(random_id)) return true;
        randoms.unshift(random_id);

        this.multi_random_id[topic] = randoms.slice(0, 10);
    }

    send (topic, data) {
        const random_id = Math.random() * 100000 | 0;

        setTimeout(() => {
            if (this.ws.readyState === this.ws.OPEN) {
                this.ws.send(JSON.stringify({
                    device: 'robot',
                    topic,
                    random_id,
                    robotID: this.robot.id,
                    data
                }));
            }
        }, random_num(0, 10));

        if (this.slave && this.slave.readyState === this.slave.OPEN) {
            this.slave.send(JSON.stringify({
                device: 'robot',
                topic: topic + '#slave1',
                random_id,
                robotID: this.robot.id,
                data

            }));
        }
    }

    close () {
        this._close = true;
        if (this.ws) this.ws.terminate();
    }
}

function random_num (minNum, maxNum) {
    return parseInt(Math.random() * (maxNum - minNum + 1) + minNum, 10);
}

module.exports = Ws;
