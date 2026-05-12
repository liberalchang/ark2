const RosModule = require('./ros_module');
const { isMaster } = require('cluster');

class RosEmergent extends RosModule {
    constructor (robot) {
        super();

        this.robot = robot;
        this.result = false;

        if (!isMaster) {
            // 发送手动模式状态
            this._task_emergent();
        }
    }

    to (x, y, z, w) {

    }

    _task_emergent () {
        try {
            this.robot.emit('/mb_data_check_back', { data: 'emergent,' + (this.result ? 'yes' : 'no') });
        } catch (e) {
            console.error(this.robot.id, e);
        } finally {
            this.__st_task_emergent = setTimeout(() => this._task_emergent(), 10 * 1000);
        }
    }
}

module.exports = RosEmergent;
