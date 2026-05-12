const RosModule = require('../virtual_robot/ros_module');
const { default: fetch } = require('node-fetch');

class RosTask extends RosModule {
    constructor (robot) {
        super();
        this.robot = robot;
        this.result = 0;
    }

    async _pda_request (data) {
        try {
            const res = await fetch(config.rcs_http_server + '/v1/mission_execute', {
                method: 'POST',
                body: JSON.stringify(data)
            });

            const msg = await res.json();
            if (!msg.data || msg.error) return log.error('RosTask.pda(): 请求PDA任务失败 ' + this.robot.id + ' ' + msg.error);

            this.rcs_mission = msg.data;
            if (!this.robot) return;
            log.info('RosTask.pda(): 执行PDA任务', this.robot.id, this.rcs_mission.mission_id, JSON.stringify(data));
        } catch (e) {
            console.error(e);
        }
    }

    pda_push (position, return_position) {
        if (!this.robot) return;
        position = Array.isArray(position) ? position : [position];

        this._pda_request({
            token: config.rcs_token,
            template_id: 4,
            robot_id: this.robot.id,
            positions: position,
            return_position
        }).then();
    }

    pda_pull (position) {
        position = Array.isArray(position) ? position : [position];

        this._pda_request({
            token: config.rcs_token,
            template_id: 3,
            robot_id: this.robot.id,
            positions: position
        }).then();
    }

    async cancel () {
    }
}

module.exports = RosTask;
