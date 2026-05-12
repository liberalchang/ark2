const RosModule = require('./ros_module');
const { isMaster } = require('cluster');

class RosClientPort extends RosModule {
    constructor (robot) {
        super();

        this.robot = robot;

        if (!isMaster) {
            robot.on('/baselink_tf', (msg) => {
                robot.ws.send('pose', {
                    x: msg.position.x,
                    y: msg.position.y,
                    a: msg.orientation.z,
                    w: msg.orientation.w
                });
            });

            robot.on('/vel_mb', msg => {
                robot.ws.send('robot_speed', {
                    linear: msg.linear.x,
                    angle: msg.angle.z
                });
            });

            robot.on('/move_base_node/cross_v2_request', msg => {
                robot.ws.send('cross_v2_request', msg.data);
            });

            robot.on('/info_back', msg => {
                const data = msg.data.split(':');

                if (data[0] === 'map_name') {
                    this.robot.ws.send('get_presentmapname', data[1]);
                }
            });

            robot.on('/obstacle_avoidance', msg => {
                this.robot.ws.send('exception_info', {
                    type: 'moving_state',
                    content: msg === 'too_near' ? 'obstacle_stop' : 'no_obstacle'
                });

                this.robot.ws.send('obstacle_avoidance', msg);
            });

            robot.on('/move_base_node/speed_control_status', msg => {
                this.robot.ws.send('speed_control_status', msg.data);
            });

            robot.on('/mb_data_check_back', msg => {
                const data = msg.data.split(',');

                if (data[0] === 'emergent') {
                    this.robot.ws.send('emergent_state', data[1]);
                } else if (data[0] === 'charge_state') {
                    this.robot.ws.send('charge_state', data[1]);
                }
            });

            robot.on('/position_server_send', msg => {
                this.robot.ws.send('position_server_send', msg.data);
            });

            robot.on('/localTaskMessage', msg => {
                this.robot.ws.send('local_task_message', msg.data);
            });

            robot.on('/robot_status_send', msg => {
                this.robot.ws.send('robot_status_interval', JSON.stringify(msg));
            });
            robot.on('/errorcode_server_send', msg => {
                this.robot.ws.send('error_code_send', JSON.stringify(msg));
            });
        }
    }

    onmessage (msg) {
        if (typeof msg === 'string' || Buffer.isBuffer(msg)) {
            msg = JSON.parse(msg);
        }

        switch (msg.topic) {
        case 'task_send':
            this.robot.emit('/server_task_list', msg);
            this.robot.ws.send('task_send', '');
            break;

        case 'cancel':
            this.robot.emit('/mission_implement', { data: 'mission_cancel' });
            break;

        case 'mission_control':
            this.robot.emit('/mission_control', msg);
            break;

        case 'cross_v2_response':
            this.robot.emit('/move_base_node/cross_v2_response', { data: msg.data });
            break;

        case 'server_task_message':
            this.robot.emit('/serverTaskMessage', { data: msg.data });
            break;

        case 'get_presentmapname':
            this.robot.emit('/info_back', { data: 'map_name:' + this.robot.map_id });
            break;

        case 'server_time_now':
        case 'robot_version':
            break;

        case 'charge_single':
            this.robot.charge.single(msg.data.type, msg.data.id);
            break;

            // default:
            //     console.log(msg);
        }
    }

    login () {
        log.info('Robot.login():', this.robot.id, this.robot.map_id);

        // 发送登录后服务端才会上线
        this.robot.ws.send('login', { psd: 1990, MAC: '000000000000', IP: '127.0.0.1' });

        // 登录后顺便发送当前地图和电量
        setTimeout(() => {
            if (this.robot.ws) this.robot.ws.send('get_charge', 100);
            if (this.robot.ws) { this.robot.ws.send('robot_version', {
                robotid: this.robot.id, robotseries: config.robotSeries, robotverion: config.robotVersion
            }); }
            this.robot.emit('/info_back', { data: 'map_name:' + this.robot.map_id });
        }, 1000);
    }
}
module.exports = RosClientPort;
