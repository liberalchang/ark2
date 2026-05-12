const { isMaster } = require('cluster');
const Robot = require('../virtual_robot');
const RosMqtt = require('./ros_mqtt');
const RosTask = require('./ros_task');

class RealRobot extends Robot {
    constructor (id, _environment) {
        super(id, _environment, { RosMqtt, RosTask, RosCross: -1, RosClientPort: -1, RosCharge: -1 });

        // 定时任务
        if (!isMaster) {
            this._task_battery();
            this._task_obstacle_array();
            this._task_monitor_info();
        }
    }

    _task_monitor_info () {
        try {
            this.emit('/monitor/status_info', {
                data: '{"IPC_network":{"IPC_to_server":{"latency":0,"netB…o":0,"frequency":0}},"stamp":' + (Date.now() / 1000) + '}'
            });

            this.emit('/monitor/sensor_status/json', {
                data: '{"overall_addition":"not_rcved_node_msg","overall_status":1,"sensor":{"  bottom_laser":{"addition":"","obs_pose_x":2.3589999675750732,"obs_pose_y"  :0.21600000560283661,"stamp":' + (Date.now() / 1000) + ',"status":0},"fall_prevention"  :{"addition":"","obs_pose_x":0,"obs_pose_y":0,"stamp":' + (Date.now() / 1000) + ',"  status":0},"front_camera":{"addition":"around","obs_pose_x":0,"obs_pose_y"  :0,"stamp":' + (Date.now() / 1000) + ',"status":1},"left_arm_sensor":{"addition"  :"sensor is normal","obs_pose_x":0,"obs_pose_y":0,"stamp":' + (Date.now() / 1000) + ',"  status":0},"right_arm_sensor":{"addition":"sensor is normal","obs_pose_x"  :0,"obs_pose_y":0,"stamp":' + (Date.now() / 1000) + ',"status":0},"up_laser":{"  addition":"dynamic_obs_stop","obs_pose_x":0,"obs_pose_y":0,"stamp":' + (Date.now() / 1000) + ',"  status":1}},"stamp":' + (Date.now() / 1000) + '}\n'
            });
        } catch (e) {
            console.error(this.id, e);
        } finally {
            this.__st_task_monitor_info = setTimeout(() => this._task_monitor_info(), 2000);
        }
    }

    _task_battery () {
        try {
            this.emit('/mb_data_check_back', {
                data: 'battery_level,100'
            });
        } catch (e) {
            console.error(this.id, e);
        } finally {
            this.__st_task_battery = setTimeout(() => this._task_battery(), 10 * 1000);
        }
    }

    _task_obstacle_array () {
        try {
            const obstacle_array = [];

            for (const name of Object.keys(this.environment.object)) {
                if (name === 'robot:' + this.id ||
                    (this.environment.timeout[name] && Date.now() > this.environment.timeout[name]) ||
                    !this.environment.object[name].area) continue;

                const object = environment.object[name];
                const area = this.environment.object[name].area;

                const length = 1.7;
                const width = 0.726;

                const obstacle = {
                    id: obstacle_array.length + 1,
                    status: 1,
                    length,
                    width,
                    height: 1,
                    mbr: {
                        center_point: { x: object.x, y: object.y },
                        left_bottom_point: area[2],
                        left_top_point: area[1],
                        right_bottom_point: area[3],
                        right_top_point: area[0]
                    },
                    vel: 0,
                    yaw: 0,
                    acc: 0,
                    min_dist: 0,
                    origin_points: [],
                    shape: area,
                    trace_points: []
                };

                obstacle_array.push(obstacle);
            }

            this.emit('/lidar_perception/obstacle_array', {
                header: {},
                obstacle_array
            });
        } catch (e) {
            console.error(this.id, e);
        } finally {
            this.__st_obstacle_array = setTimeout(() => this._task_obstacle_array(), 1000 / 10);
        }
    }
}

module.exports = RealRobot;
