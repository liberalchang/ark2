// 设置配置信息
environment.init({
    map_id: 'map-america',
    rcs_http_server: 'http://10.10.13.133',
    rcs_robot_server: 'ws://10.10.18.133:3000',
    mqtt_broker: 'mqtt://10.10.12.56:1883',
    rcs_token: 'z5shPKAQByb7EpJDs8dd63ZAskGZXtyZmscGQHP5TD87ZsBARDRbjspXZbmTpDRPQMyC2H42XaGFWkk5WtpKsEf78DfiNykmQaWrs7QMHYKAZxtHdCzcHMpChPDPBySb',
    customer_id: 'ARK',
    random_disconnect: {
        min: 20,
        max: 120
    }
});

// 设置发车点和返回点
const init_positions = [{
    return_mark: '返回点1',
    location: [126.800, 3.980, 0.705493, -0.708717]
}, {
    return_mark: '返回点1',
    location: [126.800, 2.760, 0.700039, -0.714105]
}, {
    return_mark: '返回点1',
    location: [126.822, 1.540, 0.707156, -0.707057]
}, {
    return_mark: '返回点1',
    location: [126.822, 1.540, 0.707156, -0.707057]
}, {
    return_mark: '返回点1',
    location: [126.789, -0.880, 0.707197, -0.707017]
}];

// 设置车辆数量
const MaxRobotNumber = 30;

/*
 * 从这里开始是自动随机任务代码
 */
const defaultLocation = [1000, 1000, 0.000, 1.000];

environment.on('ready', async () => {
    for (let i = 1; i <= MaxRobotNumber; i++) {
        if (environment.isclose) break;
        const robot = await environment.new_robot('F1-MY-' + (i >= 10 ? i : ('0' + i)));
        await robot.location.set(...defaultLocation, true, false, false);
    }
});

environment.on('ready', async () => {
    setInterval(async () => {
        for (const id in environment.robots) {
            const robot = environment.robots[id];
            if (!robot || !robot.location || !robot.location.robot) continue;

            if (!robot.task.__last_t) {
                robot.task.__last_t = 0;
            }

            // 重置定位和任务状态
            if ([2, 3, 4].includes(robot.task.result)) {
                await robot.task.reset();
                await robot.location.set(...defaultLocation, true, false, false);
            }

            // 随机一个初始化点位
            const i = utils.random_num(0, init_positions.length - 1);
            const position = init_positions[i];

            // 初始化定位
            if ([0].includes(robot.task.result) && robot.x >= 900 && robot.y >= 900) {
                const [x, y, z, w] = position.location;

                // 初始化点位一定距离内没有其他车
                const d = 5;
                const res = environment.collision('', [{
                    x: x - d,
                    y: y + d
                }, {
                    x: x + d,
                    y: y + d
                }, {
                    x: x + d,
                    y: y - d
                }, {
                    x: x - d,
                    y: y - d
                }], true);

                if (!res) {
                    await robot.location.set(x, y, z, w);
                    robot.return_mark = position.return_mark;
                    return;
                }
            }

            // 发送任务
            if ([0].includes(robot.task.result) && robot.x < 900 && robot.y < 900 && Date.now() - robot.task.__last_t > 5000) {
                robot.task.__last_t = Date.now();
                robot.task.pda_push(utils.random_position(environment), robot.return_mark);
            }
        }
    }, 3000);
});
