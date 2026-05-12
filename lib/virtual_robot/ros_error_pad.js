const RosModule = require('./ros_module');
const { isMaster } = require('cluster');

class RosErrorPad extends RosModule {
    constructor (robot) {
        super();
        this.robot = robot;
        this.error_code = 'ZC001'; // 错误码
        this.level = 1; // 错误等级
        this.time = parseInt(new Date().getTime() / 1000) + ''; // 错误时间
        this.name = '张三'; // 上报人
        this.publish = false;
        if (!isMaster) {
            this._task_error();
        }
    }

    set (data) {
        try {
            if (isMaster) {
                this.robot.worker.send({ type: 'robot.error_pad.set', robot_id: this.robot.id, data });
            } else {
                this._thread_set({ ...data });
            }
        } catch (e) {
            console.log(e);
        }
    }

    _thread_set (data) {
        const { code, level, time, name } = data;
        this.error_code = code || 'ZC001';
        this.level = level || 1;
        this.time = time || parseInt(new Date().getTime() / 1000) + '';
        this.name = name || '张三';
        this.publish = true;
        console.debug('RosErrorAuto.set(): ', this.robot.id, this.error_code, this.publish);
    }

    send_error () {
        if (!this.publish) return;
        const data = {
            type: 'error_code',
            id: new Date().getTime(), // 消息序号,当前时间戳后6位
            timestamp: new Date().getTime(), // 当前获取到的服务器UNIX时间戳
            error_codes: [
                {
                    errID: this.error_code,
                    source: '3',
                    description: '\u8fd4\u56de\u5f85\u53c98',
                    level: this.level,
                    timeStamp: this.time,
                    tookOver: true,
                    reporterName: this.name
                }
            ]

        };
        this.robot.emit('/errorcode_server_send', data);
    }

    _task_error () {
        try {
            this.send_error();
        } catch (e) {
            console.error(this.robot.id, e);
        } finally {
            this.__st_error = setTimeout(() => this._task_error(), 1000);
        }
    }
}
if (!isMaster) {
    process.on('message', msg => {
        if (msg.type === 'robot.error_pad.set') {
            for (const id in environment.robots) {
                if (id !== msg.robot_id) continue;

                const robot = environment.robots[id];
                robot.error_pad._thread_set({ ...msg.data });
            }
        }
    });
}

module.exports = RosErrorPad;
