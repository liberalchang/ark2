const RosModule = require('./ros_module');
const { isMaster } = require('cluster');

// 速度下发定时器间隔
const TaskIntervalTime = 1000 / config.speed_interval;
const MaxAddLinearSpeed = 0.3 / config.speed_interval;
const MaxAddAngleSpeed = 1.0 / config.speed_interval;
// const MaxSubLinearSpeed = -1.482 / config.speed_interval;

// 模拟底层延迟
const ResponseDurationMs = 200;

class RosMb extends RosModule {
    constructor (robot) {
        super();

        this.robot = robot;

        // 当前速度
        this.now_speed = { linear: 0, angle: 0 };
        // 目标速度
        this.target_speed = { linear: 0, angle: 0, t: 0 };

        if (!isMaster) {
            // 接收 vel_mb
            robot.on('/move_tracker/sim_cmd_vel', msg => setTimeout(() => this.cmd_vel_mb(msg), ResponseDurationMs));
            robot.on('/cmd_vel_mb', msg => setTimeout(() => this.cmd_vel_mb(msg), ResponseDurationMs));

            // 发送 mb_vel
            this._task_mb_vel();
        }
    }

    cmd_vel_mb (msg) {
        const linear = msg.linear.x;
        const angle = (msg.angle || msg.angular).z;

        this.target_speed = { linear, angle, t: Date.now() };
    }

    _task_mb_vel () {
        try {
            let linear_speed = 0;
            let angle_speed = 0;

            // 检查并设置当前目标速度
            if (this.target_speed &&
                Date.now() - this.target_speed.t < TaskIntervalTime * 10) {
                linear_speed = this.target_speed.linear;
                angle_speed = this.target_speed.angle;
            }

            // 设置当前直线速度
            if (Math.abs(linear_speed) > Math.abs(this.now_speed.linear)) {
                const diff = linear_speed - this.now_speed.linear;
                this.now_speed.linear += diff > MaxAddLinearSpeed ? MaxAddLinearSpeed : diff;
            } else if (Math.abs(this.now_speed.linear) > Math.abs(linear_speed)) {
                // let diff = this.now_speed.linear-linear_speed;
                // this.now_speed.linear += diff>MaxSubLinearSpeed?MaxSubLinearSpeed:diff;
                this.now_speed.linear = linear_speed;
            }

            // 设置当前角速度
            if (Math.abs(angle_speed) > Math.abs(this.now_speed.angle)) {
                const diff = angle_speed - this.now_speed.angle;
                this.now_speed.angle += Math.abs(diff) > MaxAddAngleSpeed ? (MaxAddAngleSpeed * (diff > 0 ? 1 : -1)) : diff;
            } else {
                this.now_speed.angle = angle_speed;
            }

            // 发送到 mb_vel
            log.debug('RosMb.task_mb_vel()', this.robot.id, JSON.stringify(this.target_speed), JSON.stringify(this.now_speed));

            this.robot.emit('/vel_mb', {
                linear: { x: this.now_speed.linear, y: 0, z: 0 },
                angle: { x: 0, y: 0, z: this.now_speed.angle }
            });
        } catch (e) {
            console.error(this.robot.id, e);
        } finally {
            this.__st_mb_vel = setTimeout(() => this._task_mb_vel(), TaskIntervalTime);
        }
    }
}

module.exports = RosMb;
