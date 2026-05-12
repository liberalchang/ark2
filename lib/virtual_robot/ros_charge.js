const RosModule = require('./ros_module');
const { isMaster } = require('cluster');

class RosCharge extends RosModule {
    constructor (robot) {
        super();
        this.robot = robot;
        this.status = 'disconnect';

        if (!isMaster) {
            this.robot.on('move_result', result => {
                if (!this.charge_move) return;

                if (this.charge_move && ['charge_success', 'charge_failed'].includes(this.status)) {
                    this.charge_move = false;
                    this.status = 'disconnect';
                }

                if ([1].includes(result)) this.status = 'go_to_charge';
                if ([3].includes(result)) this.status = 'charge_success';
                if ([5].includes(result)) this.status = 'charge_failed';

                this.send_status();
            });

            this._task_charge();
        }
    }

    to (x, y, z = 0, w = 0) {
        this.charge_move = true;
        this.robot.move.to(x, y, z, w);
    }

    single (type, id) {
        const mark = this.robot.map.marks[id];

        if (!mark) {
            this.status = 'charge_failed';
            return;
        }

        this.to(mark.x, mark.y, mark.z, mark.w);
    }

    send_status () {
        this.robot.emit('/mb_data_check_back', { data: 'charge_state,' + this.status });
    }

    _task_charge () {
        try {
            this.send_status();
        } catch (e) {
            console.error(this.robot.id, e);
        } finally {
            this.__st_charge = setTimeout(() => this._task_charge(), 10 * 1000);
        }
    }
}

module.exports = RosCharge;
