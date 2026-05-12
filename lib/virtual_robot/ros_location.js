const RosModule = require('./ros_module');
const { isMaster } = require('cluster');

const SpeedSplitCount = 1;

class RosLocation extends RosModule {
    constructor (robot) {
        super();
        this.robot = robot;

        if (!isMaster) {
            // 获取 mb_vel
            this.robot.on('/vel_mb', msg => this._mb_vel(msg));
        }
    }

    async set (x, y, z = 0, w = 0, show_log = true, collision = true, in_road = true) {
        if (isMaster) {
            this.robot.worker.send({ type: 'robot.location.set', robot_id: this.robot.id, data: [x, y, z, w, show_log, collision, in_road] });
        } else {
            this._thread_set(x, y, z, w, show_log, collision, in_road);
        }

        await utils.sleep(500);
    }

    _thread_set (x, y, z = 0, w = 0, show_log = true, collision = true, in_road = true) {
        const area = this.robot.get_area(x, y, z, w);

        if (x !== 0 && y !== 0) {
            // 限制不能定位到重叠物体上
            const result = this.robot.environment.collision('robot:' + this.robot.id, area);
            if (result && collision) {
                show_log && log.error('RosLocation.set(): 初始化定位失败, 和其他物体重叠', this.robot.id, result, [x, y, z, w]);
                return;
            }

            // 限制了只允许定位在道路上
            const road = utils.mark_to_road(this.robot.map, { x, y }, 0.3);
            if (!road && in_road) {
                log.error('RosLocation.set(): 坐标不在道路上', this.robot.id, JSON.stringify({ x, y, z, w }));
                return;
            }
        }

        this.robot.x = x;
        this.robot.y = y;
        this.robot.z = z;
        this.robot.w = w;
        this.robot.emit('set_location', { x, y, z, w });
        log.info('RosLocation.set(): 初始化定位', this.robot.id, JSON.stringify({ x, y, z, w }));

        this.robot.area = area;
        return true;
    }

    _mb_vel (msg) {
        let linear = msg.linear.x;
        let angle = msg.angle.z;
        let { z, w } = this.robot;

        // 处于手动模式
        if (this.robot.emergent && this.robot.emergent.result) {
            linear = 0;
            angle = 0;
        }

        // 没有下发速度
        if (linear || angle) {
            for (let i = 0; i < SpeedSplitCount; i++) {
                // 检查是否有物体碰撞
                const result = this.robot.environment.collision('robot:' + this.robot.id, this.robot.head_area);

                if (result) {
                    if (!this.last_collision_t || Date.now() - this.last_collision_t > 1000) {
                        log.error('RosLocation._mb_vel(): 碰撞警告',
                            `x:${this.robot.x.toFixed(4) * 1},y:${this.robot.y.toFixed(4) * 1}` +
                            `,z:${this.robot.z.toFixed(4) * 1},w:${this.robot.w.toFixed(4) * 1}`,
                            this.robot.id, result);
                        this.last_collision_t = Date.now();
                    }
                    break;
                }

                const _angle = angle / config.speed_interval / SpeedSplitCount;
                const _linear = linear / config.speed_interval / SpeedSplitCount;

                let r = Math.atan2(2 * z * w, w * w - z * z) + _angle;
                if (r < -Math.PI) r = Math.PI + (Math.PI + r);
                else if (r > Math.PI) r = -Math.PI + (r - Math.PI);

                this.robot.z = Math.sin(r / 2);
                this.robot.w = Math.cos(r / 2);
                z = this.robot.z;
                w = this.robot.w;

                this.robot.x += _linear * Math.cos(r);
                this.robot.y += _linear * Math.sin(r);
            }
        }

        process.send({
            type: 'robot-location',
            robot_id: this.robot.id,
            data: {
                x: this.robot.x,
                y: this.robot.y,
                z: this.robot.z,
                w: this.robot.w
            }
        });
    }
}

if (!isMaster) {
    process.on('message', msg => {
        if (msg.type === 'robot.location.set') {
            for (const id in environment.robots) {
                if (id !== msg.robot_id) continue;

                const robot = environment.robots[id];
                robot.location._thread_set(...msg.data);
            }
        }
    });
}

module.exports = RosLocation;
