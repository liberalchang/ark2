const RosModule = require('./ros_module');
const utils = require('../utils/utils');
const log = require('../utils/log');
const config = require('../../config');
const { isMaster } = require('cluster');

// 速度下发定时器间隔
const TaskIntervalTime = 1000 / config.speed_interval;

// 下个点位最小距离
const MinPoseDistance = 2.5;
// 下发速度最大角度
const MaxAngle = 2.0;
// 下发速度最大值
const MaxSpeed = 1.0;
// 下发速度弯道最大值
const MaxTurnSpeed = 0.5;
// 末端距离
const MaxEndDistance = 2;
// 末端速度
const MaxEndSpeed = 0.2;

const BackResultText = {
    0: '规划后退路径',
    1: '开始后退',
    3: '后退到达',
    4: '后退取消',
    5: '后退规划失败'
};

class RosBack extends RosModule {
    constructor (robot) {
        super();
        this.robot = robot;

        if (!isMaster) {
            // 取消导航
            this.robot.on('/cancel', (msg) => {
                if (this.result === 1) {
                    this.pose = [];
                    this.robot.emit('back_result', 4);
                }
            });

            // 初始化定位
            this.robot.on('set_location', () => {
                if (this.result === 1) {
                    this.pose = [];
                    this.robot.emit('back_result', 4);
                }
            });

            // 收到新的点位时取消
            this.robot.on('move_to', () => {
                if (this.result === 1) {
                    this.pose = [];
                    this.robot.emit('back_result', 4);
                }
            });

            this.robot.on('back_result', result => {
                this.result = result;
                log.info('RosBack.back_result:', this.robot.id, result, BackResultText[result]);

                if (result === 3) this.robot.emit('/back_go_ahead_result', { data: 'success' });
            });

            this.robot.on('/position_server_receive', msg => {
                if (msg.data.startsWith('laser_back')) {
                    const [, x, y] = msg.data.split(',');
                    this.to(1 * x, 1 * y);
                }
            });

            this._task_back();
        }
    }

    async to (x, y, z = 0, w = 0) {
        if (isMaster) {
            this.robot.worker.send({ type: 'robot.back.to', robot_id: this.robot.id, data: [x, y, z, w] });
        } else {
            this._thread_to(x, y, z, w);
        }

        await utils.sleep(500);
    }

    _thread_to (x, y) {
        const map = this.robot.map;

        // 规划后退路径
        const result = utils.get_road_plan_pose(map, { x, y }, this.robot);
        if (!result) {
            return this.robot.emit('back_result', 4);
        }

        let { pose, road_plans } = result;

        // 后退需要翻转数据
        road_plans = road_plans.reverse();
        pose = pose.reverse();

        for (const p of pose) {
            if (p.dataPath) p.dataPath = p.dataPath.reverse();
        }

        this.pose = pose;
        this.road_plans = road_plans;
        this.robot.emit('back_result', 1);

        log.info('RosBack.to():', this.robot.id, JSON.stringify({ x, y, road_plans }));
    }

    _task_back () {
        try {
            if (this.result !== 1) return;

            const result = utils.move_to_pose(this.robot, this.pose, {
                MinPoseDistance,
                MaxEndDistance,
                MaxEndSpeed,
                MaxTurnSpeed,
                MaxSpeed,
                MaxAngle,
                back_mode: true
            });
            this.robot.move_type = 'back';

            if (!result) {
                this.pose = [];

                this.robot.emit('/cmd_vel', {
                    linear: { x: 0, y: 0, z: 0 },
                    angle: { x: 0, y: 0, z: 0 }
                });

                if (this.robot.mb.now_speed && (this.robot.mb.now_speed.linear > 0.001 ||
                    Math.abs(this.robot.mb.now_speed.angle) > 0.001)) return;

                return this.robot.emit('back_result', 3);
            }

            const { linear, angle, pose } = result;
            this.pose = pose;

            log.debug('RosBack.task():', this.robot.id, { linear, angle });

            this.robot.emit('/cmd_vel', {
                linear: { x: linear, y: 0, z: 0 },
                angle: { x: 0, y: 0, z: angle }
            });
        } catch (e) {
            console.error(this.robot.id, e);
        } finally {
            this.__st_back = setTimeout(() => this._task_back(), TaskIntervalTime);
        }
    }
}

if (!isMaster) {
    process.on('message', msg => {
        if (msg.type === 'robot.back.to') {
            for (const id in environment.robots) {
                if (id !== msg.robot_id) continue;

                const robot = environment.robots[id];
                robot.back._thread_to(...msg.data);
            }
        }
    });
}

module.exports = RosBack;
