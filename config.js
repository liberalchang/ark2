module.exports = {
    // 地图
    map_id: 'map-hcyj-1',

    // 服务器地址
    rcs_http_server: 'http://10.10.12.14',
    rcs_robot_server: 'ws://10.10.12.14:3000',
    // 服务器Token
    rcs_token: 'j8W2eyRXYj5AC4QXf6p5NcJMAZczd2syHeypsBzGZJSjrJQnM5kp8pGswjYeRE6MmAtiGMhzneYkJ7zedrT227CCGdKWAeGw2bkpsB2QARdxyi3eEmex642ydiny8fW7',

    // MQTT broker
    mqtt_broker: 'mqtt://172.16.2.13:1883',
    // 场地编码
    customer_id: 'TEST',

    // 随机后退距离 (米)
    back_distance: { min: 0, max: 50 },
    // 速度频率
    speed_interval: 20,
    // 开启交管
    open_cross: true,

    // 日志显示等级
    log_level: 'info',

    // 多网络复用
    slave: false,

    // 进程数量
    cpu_num: 5,

    // 随机中断网络
    random_disconnect: {},

    robotSeries: 'F1',
    robotVersion: '2.6.002.build4',

    http_port: 3002,

    server_plan: false
};
