const RosModule = require('./ros_module');
const { isMaster } = require('cluster');

class RosErrorAuto extends RosModule {
    constructor (robot) {
        super();
        this.robot = robot;
        this.error_code = null;
        this.publish = false;
        if (!isMaster) {
            this._task_error();
        }
    }

    set (code) {
        try {
            if (isMaster) {
                this.robot.worker.send({ type: 'robot.error_auto.set', robot_id: this.robot.id, data: code });
            } else {
                this._thread_set(code);
            }
        } catch (e) {
            console.log(e);
        }
    }

    _thread_set (code = 'A001') {
        this.error_code = code;
        this.publish = true;
        console.debug('RosErrorAuto.set(): ', this.robot.id, this.error_code, this.publish);
    }

    send_error () {
        if (!this.publish) return;
        this.robot.emit('/robot_status_send', {
            type: 'heart_status',
            id: new Date().getTime(), // 消息序号,当前时间戳后6位
            timestamp: new Date().getTime(), // 当前获取到的服务器UNIX时间戳
            mission: { // 当前执行的任务信息
                go: 0, // 任务状态（0- 空闲，1- 进行中，2- 取消，3- 暂停<任务叫暂停>,4 - 完成）
                id: null, // 任务ID
                type: null, // 任务类型（0 - 呼叫任务，1 - PDA, 2 - 平板， 3 - 自定义任务）
                action_id: null, // 任务节点的序号
                action_mbr: null // 指示节点中的动作序号
            },
            error: [
                JSON.stringify({ errID: this.error_code || 'A001', platform: 'auto', description: '\u8fd4\u56de\u5f85\u53c98' })
            ],
            robot: { // 车辆
                self: { // 工控机本体状态
                    position: {
                        x: 0.0,
                        y: 0.0,
                        z: 0 // 方位角
                    },
                    land_id: 70001, // 道路ID
                    cross: 0, // 交管状态（1- 交管中， 0 - 无交管）
                    vel: { // 速度信息
                        ros_vel: { // 下发速度（预订的线速度、角速度）
                            x: 0.0,
                            y: 0, // 常量0
                            z: 0.0 // 角速度，左正右负
                        },
                        ctrl_vel: { // 上传速度（实际的线速度、角速度）
                            x: 0.0,
                            y: 0,
                            z: 0.0
                        }
                    }
                },
                sensor: { // 传感器状态
                    avoidance: 0, // 下激光，（取值：-2 - 传感器无数据, -1 - 禁用传感器, 0 - 无障碍，1 - far， 2 - near, 3 - toonear, 4 - 极度危险紧急停止）
                    up: 0, // 上激光，（取值：-2 - 传感器无数据, -1 - 禁用传感器, 0 - 无障碍，1 - far， 2 - near, 3 - toonear, 4 - 极度危险紧急停止）
                    camera: 0 // 前摄像头，（取值：-2 - 传感器无数据, -1 - 禁用传感器, 0 - 无障碍，1 - far， 2 - near, 3 - toonear, 4 - 极度危险紧急停止）
                },
                emergent: 0, // 急停开关状态（1 - 开，0 -关）
                charge_level: 0 // 当前电量
            }

        });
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
        if (msg.type === 'robot.error_auto.set') {
            for (const id in environment.robots) {
                if (id !== msg.robot_id) continue;

                const robot = environment.robots[id];
                robot.error_auto._thread_set(msg.data);
            }
        }
    });
}

module.exports = RosErrorAuto;
