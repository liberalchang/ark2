const RosModule = require('../virtual_robot/ros_module');
const protobuf = require('protobufjs');
const mqtt = require('mqtt');
const { isMaster } = require('cluster');

const pub_topic_list = {
    '/baselink_tf': { hz: 50, type: 'geometry_msgs.Pose' },
    '/mb_data_check_back': { hz: 10, type: 'std_msgs.String' },
    '/vel_mb': { hz: 50, type: 'geometry_msgs.Twist' },
    '/lidar_perception/obstacle_array': { hz: 10, type: 'mooe_msgs.ObstacleArray' },
    '/back_go_ahead_result': { hz: 10, type: 'std_msgs.String' }
};

class RosMqtt extends RosModule {
    constructor (robot) {
        super();

        this.robot = robot;
        this.hz_map = {};

        if (!isMaster) {
            this.init().then();
        }
    }

    async init () {
        // 初始化mqtt client
        this.mqtt = mqtt.connect(this.robot.environment.config.mqtt_broker, { username: 'mgej2a62', password: 'xat8t86j' });

        // 初始化 protobuf
        this.root = protobuf.Root.fromJSON(require('../topic_msgs/msgs.json'));

        // sub
        const mqtt_topic = `robot_pub/${this.robot.environment.config.customer_id}/${this.robot.id}/#`;
        this.mqtt.subscribe(mqtt_topic);

        const that = this;
        this.mqtt.on('message', function (topic, message) {
            const [, customer_id, robot_id, topicName] = topic.split('/');
            that.onmessage(customer_id, robot_id, '/' + topicName, message);
        });

        // pub
        for (const topic of Object.keys(pub_topic_list)) {
            const { hz, type } = pub_topic_list[topic];
            const Message = this.root.lookupType(type);

            this.robot.on(topic, (msg) => {
                // 检查topic发送频率
                if (!this.check_hz(topic, hz)) return;

                // 检查数据是否符合protobuf结构
                const errMsg = Message.verify(msg);
                if (errMsg) {
                    return log.error(topic, errMsg);
                }

                // 转换为二进制
                const buffer = Message.encode(msg).finish();

                // mqtt topic
                const mqtt_topic = `robot_sub/${this.robot.environment.config.customer_id}/${this.robot.id}/${topic.substring(1).replace('/', '%2F')}`;
                this.mqtt.publish(mqtt_topic, Buffer.from(buffer), { qos: 0 });
            });
        }
    }

    check_hz (topic, max_hz) {
        if (!this.hz_map[topic] || Date.now() - this.hz_map[topic] > 1000 / max_hz) {
            this.hz_map[topic] = Date.now();
            return true;
        }
    }

    onmessage (customer_id, robot_id, topic, msg) {
        if (topic === '/packets') {
            const Message = this.root.lookupType('Packets');
            const packages = Message.decode(msg);

            for (const pkg of packages.packages) {
                this.onmessage(customer_id, robot_id, pkg.topic, pkg.data);
            }
        }
        else if (topic === '/move_tracker/sim_cmd_vel') {
            const Message = this.root.lookupType('geometry_msgs.Twist');
            const vel = Message.decode(msg);
            this.robot.emit('/move_tracker/sim_cmd_vel', vel);
        }
        else if (topic === '/position_server_receive') {
            const Message = this.root.lookupType('std_msgs.String');
            msg = Message.decode(msg);
            this.robot.emit('/position_server_receive', msg);
        }
        else if (topic === '/jack_up') {
            const Message = this.root.lookupType('std_msgs.String');
            msg = Message.decode(msg);
            this.robot.emit('/jack_up', msg);

            setTimeout(() => {
                const buffer = Message.encode({ data: 'jack_up,down_done' }).finish();
                const mqtt_topic = `robot_sub/${this.robot.environment.config.customer_id}/${this.robot.id}/cmd_back`;
                this.mqtt.publish(mqtt_topic, Buffer.from(buffer), { qos: 0 });
            }, 3000);
        }
        else if (topic === '/serverTaskMessage') {
            if (msg.toString().includes('missionInfo')) {
                const start = msg.toString().indexOf('{');
                const end = msg.toString().lastIndexOf('}');
                const msg1 = msg.toString().substring(start, end);

                try {
                    const msg = JSON.parse(msg1 + '}');
                    this.robot.task.result = msg.message.status;
                    this.robot.emit('/jack_up', msg);
                } catch (e) {
                    console.error(msg1, e);
                }
            }
        }
    }
}

module.exports = RosMqtt;
