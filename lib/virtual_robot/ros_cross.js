const RosModule = require('./ros_module');
const { isMaster } = require('cluster');
const utils = require('../utils/utils');

const MaxDistance = 30;

class RosCross extends RosModule {
    constructor (robot) {
        super();
        this.robot = robot;

        this.stop_id = -1;

        if (!isMaster) {
            // 导航状态
            this.robot.on('move_result', result => {
                if (result === 1) {
                    this.init();
                }
            });

            this.robot.on('road_plans', road_plans => {
                road_plans = road_plans.join(',');

                if (road_plans !== this.road_plans) {
                    this.road_plans = road_plans;
                    this.init();
                }
            });

            // 交管结果
            this.robot.on('/move_base_node/cross_v2_response', (msg) => {
                console.log(msg);
                this.response(msg.data);
            });

            this._task_request();
        }
    }

    init () {
        const all_data = [];
        const map = this.robot.map;

        for (const p of this.robot.move.pose) {
            if (!p.start || !p.end) continue;
            const road = map.roads[p.id];

            if (!all_data.includes(road.id)) {
                all_data.push({ id: p.start, road_id: p.id, is_go: false });
            }
        }

        // 添加末端交管
        const last_road = all_data[all_data.length - 1];

        if (last_road) {
            const results = utils.get_k_road(map, last_road.road_id, last_road.id, 5, 10);

            for (const road of results || []) {
                delete road.k;
                road.is_go = false;
                all_data.push(road);
            }
        }

        this.id = 1000;
        this.all_data = all_data;
        this.stop_id = -1;
        this.stop_d = MaxDistance;
        this.is_go = false;
    }

    request () {
        // 关闭了交管
        if (!this.robot.environment.config.open_cross) return;
        // 没有处于导航状态
        if (this.robot.move.result !== 1) return;

        const map = this.robot.map;

        // 按距离删除
        const robot_road = utils.mark_to_road(this.robot.map, this.robot);

        for (let i = 0; i < this.all_data.length; i++) {
            const road = this.all_data[i];

            if (robot_road && robot_road.id === road.road_id) {
                for (let z = i; z >= 0; z--) {
                    this.all_data[i] = null;
                }
            }
        }
        this.all_data = this.all_data.filter(i => i);

        let last_p = this.robot; let distance = 0;

        for (let i = 0; i < this.all_data.length; i++) {
            const road = this.all_data[i];
            const p = map.marks[road.id];

            distance += utils.distance(last_p, p);
            road.d = distance;
            last_p = p;

            if (road.d < 1.5) {
                for (let z = i; z >= 0; z--) {
                    this.all_data[i] = null;
                }
            }
        }
        this.all_data = this.all_data.filter(i => i);

        // 检索出申请内容
        const data = [];
        for (let i = 0; i < this.all_data.length; i++) {
            const road = this.all_data[i];

            if (road.d < MaxDistance) {
                road.is_request = true;
                data.push(road.id);
                data.push(road.road_id);
            } else {
                road.is_request = false;
            }
        }

        if (data.length) {
            let road_id = 0;
            const robot_road = utils.mark_to_road(map, this.robot, 0.5, this.robot.road_plans);
            if (robot_road) road_id = robot_road.id;

            const request = {
                id: this.id,
                data,
                road: road_id,
                road_plans: this.robot.road_plans,
                stop_id: this.stop_id,
                ts: Date.now()
            };

            for (const road of this.all_data) {
                if (!road.is_go) {
                    this.stop_d = road.d;
                    break;
                }
            }

            this.id++;
            this.robot.emit('/move_base_node/cross_v2_request', { data: JSON.stringify(request) });
        } else if (!this.all_data.length) {
            this.is_go = true;
            this.stop_d = MaxDistance;
        }
    }

    response (msg) {
        const resp = JSON.parse(msg);

        let last_p = this.robot; let distance = 0;
        let stop_d = MaxDistance;

        if (!this.all_data) return;

        for (let i = 0; i < this.all_data.length; i++) {
            const road = this.all_data[i];

            const p = this.robot.map.marks[road.id];

            distance += utils.distance(last_p, p);
            road.d = distance;
            last_p = p;

            if (resp.stop_id > 0 && road.id === resp.stop_id) {
                road.is_go = false;

                if (this.robot.mb.now_speed.linear < 2 || road.d > 7) {
                    for (let z = i - 1; z >= 0; z--) {
                        this.all_data[z].is_go = true;
                    }
                }
            } else road.is_go = !!(resp.stop_id === 0 && road.is_request);
        }

        for (const road of this.all_data) {
            if (!road.is_go) {
                this.stop_id = road.id;
                stop_d = road.d;
                break;
            }
        }

        this.stop_d = stop_d;
        this.is_go = stop_d > 7;
    }

    _task_request () {
        try {
            this.request();
        } catch (e) {
            console.error(this.robot.id, e);
        } finally {
            this.__st_request = setTimeout(() => this._task_request(), 300);
        }
    }
}

module.exports = RosCross;
