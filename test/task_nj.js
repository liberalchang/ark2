// 设置配置信息
environment.init({
    map_id: 'map-kynj-20200508-035320',
    rcs_http_server: 'http://127.0.0.1:81',
    rcs_robot_server: 'ws://127.0.0.1:3001',
    mqtt_broker: 'mqtt://10.10.12.56:1883',
    rcs_token: 'S8XScNWwRHsH7yC47ZeCQw5eB4QJrJ5iB3pdy8paYsNkYX5tXdjNjfRPaWWkirMna3S2wJ4QiBrjWyHbXtQMfDnh3CTWTaeGn6im5GDk3kaZ3jYWftMtJMFHQErAazNY',
    customer_id: 'MYTEST'
});

// 设置发车点和返回点
const init_positions = [
    { return_mark: '上货点1', location: [-13.280, -1.200, 0.00781178, 0.999969] },
    { return_mark: '上货点2', location: [-13.632, -10.416, 0.0113614, -0.999935] },
    { return_mark: '上货点3', location: [-13.360, -19.376, 0.0223712, -0.99975] },
    { return_mark: '上货点4', location: [-14.432, -35.776, 0.00961405, -0.999954] }
];

// 设置车辆数量
const MaxRobotNumber = 20;

/*
 * 从这里开始是自动随机任务代码
 */
const defaultLocation = [1000, 1000, 0.000, 1.000];

environment.on('ready', async () => {
    for (let i = 1; i <= MaxRobotNumber; i++) {
        if (environment.isclose) break;
        const robot = await environment.new_robot('F1-Test-' + (i >= 10 ? i : ('0' + i)));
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
                const d = 2.5;
                const res = environment.collision('', [
                    { x: x - d, y: y + d },
                    { x: x + d, y: y + d },
                    { x: x + d, y: y - d },
                    { x: x - d, y: y - d }
                ], true);

                if (!res) {
                    await robot.location.set(x, y, z, w);
                    robot.return_mark = position.return_mark;
                    return;
                }
            }

            // 发送任务
            if ([0].includes(robot.task.result) && robot.x < 900 && robot.y < 900 &&
                Date.now() - robot.task.__last_t > 5000) {
                robot.task.__last_t = Date.now();
                robot.task.pda_push(utils.random_position(environment), robot.return_mark);
            }
        }
    }, 3000);
});
