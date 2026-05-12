const RosModule = require('./ros_module');
const utils = require('../utils/utils');
const { isMaster } = require('cluster');

const FarDistance = 5.5;
const NearDistance = 2.8;
const TooNearDistance = 1.8;

const BodyWidth = 0.726;
const BodyLength = 1.7;

class RosObstacle extends RosModule {
    constructor (robot) {
        super();
        this.robot = robot;

        this.result = 'safe';

        if (!isMaster) {
            // 处理cmd_vel
            this.robot.on('/cmd_vel', (msg) => this.cmd_vel(msg));
        }
    }

    cmd_vel (msg) {
        let linear = msg.linear.x;
        let angle = msg.angle.z;

        this.result = 'safe';
        const object_name = this.object_name;

        if (this.robot.move_type === 'move') {
            // 检测车辆前方避障范围
            const len = Math.min(BodyLength, this.robot.mb.now_speed.linear);
            const w = Math.min(BodyWidth, this.robot.mb.now_speed.linear);

            const body = this.robot.environment.collision('robot:' + this.robot.id, this.robot_to_area(len, w));
            if (body && ['near', 'far', 'safe'].includes(this.result)) {
                this.result = 'too_near';
                this.object_name = body;
                linear = 0;
                angle = 0;
            }

            // 检查道路避障范围
            const b = Math.max(this.robot.mb.now_speed.linear * 0.3, BodyWidth + 0.2);
            const far = this.robot.environment.collision('robot:' + this.robot.id, this.road_to_area(FarDistance, Math.min(b, BodyWidth + 0.5)));
            const near = this.robot.environment.collision('robot:' + this.robot.id, this.road_to_area(NearDistance, Math.min(b, BodyWidth + 0.5), true));
            const too_near = this.robot.environment.collision('robot:' + this.robot.id, this.road_to_area(TooNearDistance, Math.min(b, BodyWidth - 0.2)));

            // console.log(Object.keys(this.object));

            if (too_near && ['near', 'far', 'safe'].includes(this.result)) {
                this.result = 'too_near';
                this.object_name = too_near;
                linear = 0;
                angle = 0;
            }
            else if (near && ['far', 'safe'].includes(this.result)) {
                this.result = 'near';
                this.object_name = near;
                if (linear) linear = Math.max(0.6, linear - 0.9);
            }
            else if (far && ['safe'].includes(this.result)) {
                this.result = 'far';
                this.object_name = far;
                if (linear) linear = Math.max(0.6, linear - 0.25);
            }

            if (object_name !== this.object_name) {
                this.object_name_t = Date.now();
            }

            // if (this.object_name_t && Date.now() - this.object_name_t > 30 * 1000) {
            //     this.robot.emit('/CMD_BASH', 'CMD_CANCELGOAL');
            // }
        }
        // 后退避障检测
        else if (this.robot.move_type === 'back') {
            const { x, y, z, w } = this.robot;
            const alpha = Math.atan2(2 * z * w, w * w - z * z);

            const h = 1.2;
            const x1 = x - h * Math.cos(alpha);
            const y1 = y - h * Math.sin(alpha);

            const x2 = x1 + 0.7 * Math.cos(alpha);
            const y2 = y1 + 0.7 * Math.sin(alpha);
            const body = utils.road_rect(x1, y1, x2, y2, 0.9, 0);

            const result = this.robot.environment.collision('robot:' + this.robot.id, body);
            if (result) {
                this.result = 'too_near';
                this.object_name = result;
                linear = 0;
                angle = 0;
            }
        }

        this.robot.emit('/obstacle_avoidance', this.result);

        // 输出状态
        if (this.result !== this.last_result) {
            this.last_result = this.result;
            log.info('RosObstacle.cmd_vel(): 避障状态', this.robot.id, this.result, this.object_name);
        }

        // 下发到 vel_mb
        log.debug('RosObstacle.cmd_vel():', this.robot.id, linear, angle);

        this.robot.emit('/cmd_vel_mb', {
            linear: { x: linear, y: 0, z: 0 },
            angle: { x: 0, y: 0, z: angle }
        });
    }

    robot_to_area (max_distance, b) {
        const { x, y, z, w } = this.robot;
        const alpha = Math.atan2(2 * z * w, w * w - z * z);

        const h = -BodyLength;
        const x1 = x - h * Math.cos(alpha);
        const y1 = y - h * Math.sin(alpha);
        // let x1 = x, y1 = y;

        const x2 = x1 + max_distance * Math.cos(alpha);
        const y2 = y1 + max_distance * Math.sin(alpha);

        return utils.road_rect(x1, y1, x2, y2, b, 0);
    }

    road_to_area (max_distance, b, debug) {
        if (!this.robot.move.pose || !this.robot.move.pose.length) return [];

        let pose = [{ x: this.robot.x, y: this.robot.y }];
        let distance = 0;

        const h = 1.91;

        if (this.robot.move.pose && this.robot.move.pose[0] && this.robot.move.pose[0].dataPath) {
            const p = this.robot.move.pose[0];
            pose = [{ x: p.x, y: p.y }];
        }

        // 加入道路点位
        for (const p of this.robot.move.pose || []) {
            if (distance > max_distance) break;
            const last_p = pose[pose.length - 1];

            if (p.type === 1) {
                for (const p1 of p.dataPath) {
                    const d = utils.distance(p1, pose[pose.length - 1]);
                    if (distance + d > max_distance) break;

                    distance += d;
                    pose.push({ x: p1.x, y: p1.y });
                }
            } else {
                // 直道大于参数距离时不添加完整道路
                if (distance + utils.distance(p, last_p) > max_distance) {
                    const alpha = Math.atan2(p.y - last_p.y, last_p.x - p.x) + Math.PI / 2;
                    const h = max_distance - distance;
                    const x1 = last_p.x - h * Math.sin(alpha);
                    const y1 = last_p.y - h * Math.cos(alpha);

                    distance += utils.distance({ x: x1, y: y1 }, last_p);
                    pose.push({ x: x1, y: y1 });
                    break;

                // 直道小于参数距离
                } else {
                    distance += utils.distance(p, last_p);
                    pose.push({ x: p.x, y: p.y });
                }
            }
        }

        if (pose.length <= 1) return;

        // 车体宽度
        const area = [];

        for (let i = 0; i < pose.length; i++) {
            // 设置和下个点位之间的角度
            if (!pose[i].alpha) {
                const p1 = pose[i]; const p2 = pose[i + 1];

                if (!p2) { pose[i].alpha = pose[i - 1].alpha; }
                else {
                    pose[i].alpha = Math.atan2(p1.y - p2.y, p2.x - p1.x) + Math.PI / 2;
                }
            }

            // 加入宽度之后的坐标
            if (!pose[i].left || !pose[i].right) {
                const h = i === 0 ? (BodyWidth + 0.1) : b;

                pose[i].left = {
                    x: pose[i].x + h * Math.sin(pose[i].alpha - Math.PI / 2),
                    y: pose[i].y + h * Math.cos(pose[i].alpha - Math.PI / 2)
                };

                pose[i].right = {
                    x: pose[i].x + h * Math.sin(pose[i].alpha + Math.PI / 2),
                    y: pose[i].y + h * Math.cos(pose[i].alpha + Math.PI / 2)
                };
            }

            // 添加范围点位
            area.push(pose[i].left);
        }

        for (let z = pose.length - 1; z >= 0; z--) {
            area.push(pose[z].right);
        }

        return area;
    }
}

module.exports = RosObstacle;
