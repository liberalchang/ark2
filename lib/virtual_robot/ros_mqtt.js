const RosModule = require('./ros_module');
const protobuf = require('protobufjs');
const mqtt = require('mqtt');
const { isMaster } = require('cluster');

const topic_list = {
    '/baselink_tf': { hz: 10, type: 'geometry_msgs.Pose' },
    '/info_back': { hz: 3, type: 'std_msgs.String' },
    '/serverTaskMessage': { hz: 3, type: 'std_msgs.String' },
    '/cmd_vel': { hz: 3, type: 'geometry_msgs.Twist' },
    '/cmd_vel_mb': { hz: 3, type: 'geometry_msgs.Twist' },
    '/vel_mb': { hz: 3, type: 'geometry_msgs.Twist' },
    '/move_base_node/speed_control_status': { hz: 3, type: 'std_msgs.String' },
    '/mb_data_check_back': { hz: 3, type: 'std_msgs.String' },
    '/move_base_node/cross_v2_request': { hz: 3, type: 'std_msgs.String' },
    '/move_base_node/cross_v2_response': { hz: 3, type: 'std_msgs.String' }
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
        const root = protobuf.Root.fromJSON(require('../topic_msgs/msgs.json'));

        for (const topic of Object.keys(topic_list)) {
            const { hz, type } = topic_list[topic];
            const Message = root.lookupType(type);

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
                const mqtt_topic = `robot_pub/${this.robot.environment.config.customer_id}/${this.robot.id}/${topic.substring(1).replace('/', '%2F')}`;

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
}

module.exports = RosMqtt;
