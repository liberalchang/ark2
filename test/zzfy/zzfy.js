// 设置配置信息
environment.init({
    map_id: 'map-zzfy',
    rcs_http_server: 'http://10.10.12.10',
    rcs_robot_server: 'ws://10.10.12.10:3000',
    mqtt_broker: 'mqtt://10.10.12.56:1883',
    rcs_token: 'j8W2eyRXYj5AC4QXf6p5NcJMAZczd2syHeypsBzGZJSjrJQnM5kp8pGswjYeRE6MmAtiGMhzneYkJ7zedrT227CCGdKWAeGw2bkpsB2QARdxyi3eEmex642ydiny8fW7',
    customer_id: 'ARK2',
    random_disconnect: {
        min: 20,
        max: 120
    }
});

// 设置发车点和返回点
const init_positions = [{
    return_mark: '回车1',
    location: [1.896, 80.689, 0.000, 1.000]
}, {
    return_mark: '回车1',
    location: [2.456, 76.110, 0.999948, -0.0101599]
}, {
    return_mark: '回车1',
    location: [2.197, 71.740, 0.999954, -0.00961832]
}, {
    return_mark: '回车2',
    location: [2.824, 66.160, 0.999769, 0.0214907]
}, {
    return_mark: '回车2',
    location: [2.854, 62.260, 1, -0.000782027]
}, {
    return_mark: '回车3',
    location: [3.198, 55.660, 1, 0.000444737]
}, {
    return_mark: '回车3',
    location: [3.075, 51.600, 0.999989, -0.00468343]
}, {
    return_mark: '回车3',
    location: [2.230, 47.630, 1, -0.000184697]
}];

// 设置车辆数量
const MaxRobotNumber = 15;

/*
 * 从这里开始是自动随机任务代码
 */
const defaultLocation = [1000, 1000, 0.000, 1.000];

environment.on('ready', async () => {
    for (let i = 1; i <= MaxRobotNumber; i++) {
        if (environment.isclose) break;
        const robot = await environment.new_robot('F1-ZZFY-' + (i >= 10 ? i : ('0' + i)));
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
                const d = 10;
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
