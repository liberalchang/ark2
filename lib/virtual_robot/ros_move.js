const utils = require('../utils/utils');
const RosModule = require('./ros_module');
const { isMaster } = require('cluster');
const deepmerge = require('deepmerge');
const dijkstra = require("../utils/dijkstra");

// 速度下发定时器间隔
const TaskIntervalTime = 1000 / config.speed_interval;

// 下个点位最小距离
const MinPoseDistance = 1;
// 下发速度最大角度
const MaxAngle = Math.PI / 10;
// 下发速度最大值
const MaxSpeed = 1.8;
// 下发速度弯道最大值
const MaxTurnSpeed = 1.0;
// 末端距离
const MaxEndDistance = 1;
// 末端速度
const MaxEndSpeed = 0.3;

const MoveResultText = {
    0: '规划路径',
    1: '开始行走',
    3: '导航到达',
    4: '导航取消',
    5: '规划失败'
};

class RosMove extends RosModule {
    constructor (robot) {
        super();
        this.robot = robot;

        if (!isMaster) {
            // 取消导航
            this.robot.on('/CMD_BASH', (msg) => {
                if (msg === 'CMD_CANCELGOAL' && this.result === 1) {
                    this.pose = [];
                    this.robot.emit('move_result', 4);
                }
            });

            // 初始化定位
            this.robot.on('set_location', () => {
                if (this.result === 1) {
                    this.pose = [];
                    this.robot.emit('move_result', 4);
                }
            });

            // 导航状态
            this.robot.on('move_result', result => {
                if (result === 5) {
                    log.error('RosMove.result', this.robot.id, result, MoveResultText[result] || '');
                } else {
                    log.info('RosMove.result', this.robot.id, result, MoveResultText[result] || '');
                }
                this.result = result;
            });

            this.robot.on('/serverTaskMessage', msg => {
                if (msg.data.startsWith && msg.data.startsWith('server_plan:')) {
                    const arr = msg.data.split(':');
                    const roads = arr[1].split(',').map(i => parseInt(i));
                    if (!roads.length) return;

                    const road = utils.mark_to_road(this.robot.map, this.robot);
                    const result = utils.get_pose(this.robot.map, roads, road.id, this.robot, this._move_pos);
                    if (!result) {
                        return this.robot.emit('move_result', 5);
                    }

                    const { road_plans, pose } = result;
                    this.pose = pose;
                    this.robot.road_plans = road_plans;

                    this.robot.emit('road_plans', road_plans);
                    this.robot.emit('move_result', 1);

                    const { x, y, z, w } = this._move_pos;
                    log.info('RosMove.to():', this.robot.id, JSON.stringify({ x, y, z, w, road_plans }));
                }
                else if (msg.data && msg.data.includes && msg.data.includes(':"server_plan"')) {
                    const data = JSON.parse(msg.data);
                    const {path_ids, node_ids} = data;
                    log.info('server_plan:', JSON.stringify(data));

                    const {map} = this.robot;
                    if (!map.map_data) utils.init_roads(map);

                    const map_data = deepmerge(map.map_data || {}, {});
                    delete map_data[path_ids[0]];

                    for (let i = 0; i < path_ids.length; i++) {
                        if (path_ids[i+1]) {
                            if (!map_data[path_ids[i]]) map_data[path_ids[i]] = {};
                            map_data[path_ids[i]][path_ids[i+1]] = 0;
                        }
                    }

                    const start_node = map.marks[node_ids[0]];
                    const res = utils.select_start_end_pos(this.robot.map, start_node, this._move_pos);
                    if (!res) return;

                    const { start, end } = res;
                    // this._move_pos = goal;
                    this._end_road = end;

                    const road_plans = dijkstra.find_path(map_data, '' + start.id, '' + end.id).map(r => parseInt(r));
                    this.robot.emit('/serverTaskMessage', { data: 'server_plan:' + road_plans.join(',') });
                    log.info('server_plan:', road_plans.join(','));
                }
            });

            this._task_move();
            this._task_speed_control_status();
            this._task_server_plan();
        }
    }

    async to (x, y, z = 0, w = 0) {
        if (isMaster) {
            this.robot.worker.send({ type: 'robot.move.to', robot_id: this.robot.id, data: [x, y, z, w] });
        } else {
            this._thread_to(x, y, z, w);
        }
        await utils.sleep(500);
    }

    _thread_to (x, y, z = 0, w = 0) {
        this.robot.emit('move_to', { x, y, z, w });
        this.robot.emit('move_result', 0);

        const res = utils.select_start_end_pos(this.robot.map, this.robot, { x, y, z, w });
        if (!res)return;

        const { start, end } = res;
        this._move_pos = { x, y, z, w };
        this._start_road = start;
        this._end_road = end;

        const road_plans = utils.get_by_road_id(this.robot.map, start.id, end.id);
        this.robot.emit('/serverTaskMessage', { data: 'server_plan:' + road_plans.join(',') });
    }

    _task_speed_control_status () {
        try {
            if (!this.robot.mb || this.robot.move.result !== 1) return;

            this.robot.emit('/move_base_node/speed_control_status', {
                data: JSON.stringify({
                    aSpeed: this.robot.mb.now_speed.linear,
                    btarget_speed_: this.robot.mb.target_speed.linear,
                    cEmergent: false,
                    dError: false,
                    dObstacle: this.robot.obstacle.result === 'too_near',
                    eCross: !this.robot.cross.is_go,
                    fRoad: false,
                    gLocalization: false,
                    gBrake_reason: '',
                    hremark: '',
                    iTms: 0.01
                })
            });
        } catch (e) {
            console.error(this.robot.id, e);
        } finally {
            this.__st_task_speed_control_status = setTimeout(() => this._task_speed_control_status(), 500);
        }
    }

    _task_server_plan () {
        try {
            if (config.server_plan &&
                Date.now() - this.robot.obstacle.object_name_t > 3000 && this.robot.obstacle.result === 'too_near' &&
                (!this.server_plan_t || Date.now() - this.server_plan_t > 1000)) {
                this.robot.emit('/localTaskMessage', { data: 'server_plan:' + this._end_road.id });
                this.server_plan_t = Date.now();
            }
        } catch (e) {
            console.error(this.robot.id, e);
        } finally {
            this.__st_task_server_plan = setTimeout(() => this._task_server_plan(), 1000);
        }
    }

    _task_move () {
        try {
            if (this.result !== 1) return;

            const result = utils.move_to_pose(this.robot, this.pose, {
                MinPoseDistance,
                MaxEndDistance,
                MaxEndSpeed,
                MaxTurnSpeed,
                MaxSpeed,
                MaxAngle
            });

            this.robot.move_type = 'move';

            if (!result) {
                this.pose = [];

                this.robot.emit('/cmd_vel', {
                    linear: { x: 0, y: 0, z: 0 },
                    angle: { x: 0, y: 0, z: 0 }
                });

                if (this.robot.mb.now_speed && (this.robot.mb.now_speed.linear > 0.001 ||
                Math.abs(this.robot.mb.now_speed.angle) > 0.001)) return;

                return this.robot.emit('move_result', 3);
            }

            let { linear, angle, pose } = result;
            this.pose = pose;

            if (config.open_cross && !this.robot.cross.is_go) {
                if (this.robot.cross.stop_d > 7) {
                    linear = Math.min(0.3, linear);
                } else {
                    linear = 0;
                    angle = 0;
                }
            } else if (config.open_cross && this.robot.cross.is_go) {
                if (this.robot.cross.stop_d < 12 && this.robot.cross.stop_d > 6) {
                    linear = Math.min(0.8, linear);
                }
            }

            log.debug('RosMove.task():', this.robot.id, { linear, angle });

            this.robot.emit('/cmd_vel', {
                linear: { x: linear, y: 0, z: 0 },
                angle: { x: 0, y: 0, z: angle }
            });
        } catch (e) {
            console.error(this.robot.id, e);
        } finally {
            this.__st_move = setTimeout(() => this._task_move(), TaskIntervalTime);
        }
    }
}

if (!isMaster) {
    process.on('message', msg => {
        if (msg.type === 'robot.move.to') {
            for (const id in environment.robots) {
                if (id !== msg.robot_id) continue;

                const robot = environment.robots[id];
                robot.move._thread_to(...msg.data);
            }
        }
    });
}

module.exports = RosMove;
