const Ws = require('../utils/ws');
const utils = require('../utils/utils');
const events = require('events');
const RosMove = require('./ros_move');
const RosLocation = require('./ros_location');
const RosCross = require('./ros_cross');
const RosObstacle = require('./ros_obstacle');
const RosBack = require('./ros_back');
const RosTask = require('./ros_task');
const RosMb = require('./ros_mb');
const RosClientPort = require('./ros_clientport');
const RosMqtt = require('./ros_mqtt');
const RosEmergent = require('./ros_emergent');
const RosCharge = require('./ros_charge');
const RosErrorAuto = require('./ros_error_auto');
const RosErrorPad = require('./ros_error_pad');
const { isMaster } = require('cluster');
const cluster = require('cluster');
// const UdpServer = require('../utils/udp');

const DefaultModules = {
    RosMove,
    RosLocation,
    RosCross,
    RosObstacle,
    RosBack,
    RosTask,
    RosMb,
    RosClientPort,
    RosMqtt,
    RosEmergent,
    RosCharge,
    RosErrorAuto,
    RosErrorPad
};

class Robot extends events.EventEmitter {
    constructor (id, _environment, modules = {}) {
        super();

        this.environment = _environment || environment;
        this.id = id;
        this.map_id = this.environment.map_id;
        this.x = 0;
        this.y = 0;
        this.z = 0;
        this.w = 1;
        this.map = this.environment.map;

        if (isMaster) {
            if (!cluster.workers[cluster.workers_i]) {
                cluster.workers_i = 1;
            }

            this.worker = cluster.workers[cluster.workers_i];
            cluster.workers_i++;

            this.worker.send({
                type: 'init-robot',
                data: {
                    type: this.constructor.name,
                    robot_id: id,
                    config: this.environment.config,
                    map_id: this.environment.map_id,
                    map: this.environment.map
                }
            });
        }

        // 和服务器的ws连接
        if (modules.RosClientPort !== -1) {
            this.ws = new Ws(this);
            this.ws.on('open', () => this.clientport.login());
            this.ws.on('message', msg => this.clientport.onmessage(msg));
            // this.ws = new UdpServer(this);
            // this.ws.on('open', () => this.clientport.login());
            // this.ws.on('message', msg => this.clientport.onmessage(msg));
        }

        // 日志
        this.on('move_result', (msg) => log.debug('Robot.move_result:', this.id, msg));

        // 导航规划
        if (modules.RosMove !== -1) this.move = new (modules.RosMove || DefaultModules.RosMove)(this);
        // 定位
        if (modules.RosLocation !== -1) this.location = new (modules.RosLocation || DefaultModules.RosLocation)(this);
        // 交管
        if (modules.RosCross !== -1) this.cross = new (modules.RosCross || DefaultModules.RosCross)(this);
        // 避障/虚拟障碍
        if (modules.RosObstacle !== -1) this.obstacle = new (modules.RosObstacle || DefaultModules.RosObstacle)(this);
        // 后退入卡/取货
        if (modules.RosBack !== -1) this.back = new (modules.RosBack || DefaultModules.RosBack)(this);
        // 任务链
        if (modules.RosTask !== -1) this.task = new (modules.RosTask || DefaultModules.RosTask)(this);
        // 模拟硬件层
        if (modules.RosMb !== -1) this.mb = new (modules.RosMb || DefaultModules.RosMb)(this);
        // clientport
        if (modules.RosClientPort !== -1) this.clientport = new (modules.RosClientPort || DefaultModules.RosClientPort)(this);
        // mqtt
        if (modules.RosMqtt !== -1) this.mqtt = new (modules.RosMqtt || DefaultModules.RosMqtt)(this);
        // 手动模式
        if (modules.RosEmergent !== -1) this.emergent = new (modules.RosEmergent || DefaultModules.RosEmergent)(this);
        // 充电
        if (modules.RosCharge !== -1) this.charge = new (modules.RosCharge || DefaultModules.RosCharge)(this);
        // 自动上报故障
        if (modules.RosErrorAuto !== -1) this.error_auto = new (modules.RosErrorAuto || DefaultModules.RosErrorAuto)(this);
        // pad上报故障
        if (modules.RosErrorPad !== -1) this.error_pad = new (modules.RosErrorPad || DefaultModules.RosErrorPad)(this);
        // 定时任务
        if (!isMaster) {
            this._task_location();
            this._task_environment();
            this._task_obstacle();
        }
    }

    close () {
        this.removeAllListeners();
        if (this.ws) this.ws.close();
        if (this.move) this.move.close();
        if (this.location) this.location.close();
        if (this.cross) this.cross.close();
        if (this.obstacle) this.obstacle.close();
        if (this.back) this.back.close();
        if (this.task) this.task.close();
        if (this.mb) this.mb.close();

        // 释放引用
        setTimeout(() => {
            this.ws = null;
            this.move = null;
            this.location = null;
            this.cross = null;
            this.obstacle = null;
            this.back = null;
            this.task = null;
            this.map = null;
            this.mb = null;
        }, 100);

        // 取消定时器
        for (const name of Object.keys(this)) {
            if (name.startsWith('__st')) {
                clearTimeout(this[name]);
                this[name] = null;
            }
        }
    }

    // 定时发送当前坐标
    _task_location () {
        try {
            let { x, y, z, w } = this;

            const r = utils.random_num(1, 10) / 500;
            x += r;
            y += r;

            log.debug('robot.task_location():', JSON.stringify({ x, y, z, w }));

            this.emit('/baselink_tf', {
                position: { x, y, z: 0, w: 0 },
                orientation: { x: 0, y: 0, z, w }
            });
        } catch (e) {
            console.error(this.id, e);
        } finally {
            this.__st_task_location = setTimeout(() => this._task_location(), 1000 / 20);
        }
    }

    get_area (x, y, z, w, top_h = 1.91, bottom_h = 0.17, h = 0.726) {
        if (!x && !y) return null;

        const alpha = Math.atan2(2 * z * w, w * w - z * z);

        const xt = x + top_h * Math.cos(alpha);
        const yt = y + top_h * Math.sin(alpha);
        const xb = x - bottom_h * Math.cos(alpha);
        const yb = y - bottom_h * Math.sin(alpha);

        return utils.road_rect(xt, yt, xb, yb, h, 0);
    }

    // 定时在环境中更新自己的物体
    _task_environment () {
        try {
            const { x, y, z, w } = this;
            if (!x && !y) return;

            // 车辆大小
            this.area = this.get_area(x, y, z, w);

            // 设置到全局环境
            this.environment.timeout['robot:' + this.id] = Date.now() + 1000;

            // 计算车头矩形
            const top_h = 1.91;
            const bottom_h = -(top_h - 0.2);
            const h = 0.726;

            this.head_area = this.get_area(x, y, z, w, top_h, bottom_h, h);

            process.send({
                type: 'robot-environment',
                robot_id: this.id,
                data: {
                    area: this.area,
                    head_area: this.head_area
                }
            });
        } catch (e) {
            console.error(this.id, e);
        } finally {
            this.__st_task_environment = setTimeout(() => this._task_environment(), 50);
        }
    }

    _task_obstacle () {
        try {
            this.emit('/obstacle_avoidance', this.obstacle.result);
        } catch (e) {
            console.error(this.id, e);
        } finally {
            this.__st_task_obstacle = setTimeout(() => this._task_obstacle(), 10000);
        }
    }

    remove (timeout = 0) {
        this.close();
        setTimeout(() => this.environment.remove('robot:' + this.id), timeout);
    }

    info () {
        return {
            id: this.id,
            x: this.x,
            y: this.y,
            z: this.z,
            w: this.w
        };
    }
}

if (isMaster) {
    cluster.on('fork', worker => {
        worker.on('message', msg => {
            if (msg.type === 'robot-environment') {
                for (const id in environment.robots) {
                    if (id !== msg.robot_id) continue;

                    const robot = environment.robots[id];
                    robot.area = msg.data.area;
                    robot.head_area = msg.data.head_area;
                    robot.environment.timeout['robot:' + robot.id] = Date.now() + 1000;

                    for (const id in cluster.workers) {
                        if (id !== '' + robot.worker.id) {
                            cluster.workers[id].send(msg);
                        }
                    }
                }
            }

            else if (msg.type === 'robot-location') {
                for (const id in environment.robots) {
                    if (id !== msg.robot_id) continue;

                    const robot = environment.robots[id];
                    robot.x = msg.data.x;
                    robot.y = msg.data.y;
                    robot.z = msg.data.z;
                    robot.w = msg.data.w;
                }
            }
        });
    });
} else {
    process.on('message', msg => {
        if (msg.type === 'robot-environment') {
            const { area } = msg.data;
            const { robot_id } = msg;

            if (!environment.robots[robot_id]) {
                const robot = { area: {} };
                environment.robots[robot_id] = robot;
                environment.object['robot:' + robot_id] = robot;
            }

            environment.robots[robot_id].area = area;
        }
    });
}

module.exports = Robot;
