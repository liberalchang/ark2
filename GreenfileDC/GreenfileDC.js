// 设置配置信息
environment.init({
    map_id: 'map-Smithfield-Greenfield',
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
    return_mark: '返回1前置点',
    location: [-170.143,83.400,0.70711,0.707103]
},
{
    return_mark: '返回2前置点',
    location: [-168.006,83.390,0.703073,0.711118]
},
{
    return_mark: '返回3前置点',
    location: [-166.196,83.310,0.706848,0.707365]
},
{
    return_mark: '返回4前置点',
    location: [-161.557,83.420,0.711872,0.702309]
},
{
    return_mark: '返回5前置点',
    location: [-159.778,83.340,0.707156,0.707058]
},
{
    return_mark: '返回6前置点',
    location: [-132.418,83.520,0.707107,0.707107]
},
{
    return_mark: '返回7前置点',
    location: [-130.249,83.520,0.707107,0.707107]
},
{
    return_mark: '返回8前置点',
    location: [-128.105,83.530,0.707107,0.707107]
},
{
    return_mark: '返回9前置点',
    location: [-123.308,83.560,0.707107,0.707107]
}, 
];

// 设置车辆数量
const MaxRobotNumber = 9;

/*
 * 从这里开始是自动随机任务代码
 */
const defaultLocation = [1000, 1000, 0.000, 1.000];

environment.on('ready', async () => {
    for (let i = 1; i <= MaxRobotNumber; i++) {
        if (environment.isclose) break;
        const robot = await environment.new_robot('F1-DC-' + (i >= 10 ? i : ('0' + i)));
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
                const d = 2;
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

                // 生成随机位置点
                // 前一个位置点规则: A-Z拼接1,2,3拼接"-"拼接1,2,3,4,5,6 和 AA,AB...AL拼接1,2,3拼接"-"拼接1,2,3,4,5,6
                // 例如: A1-3,M2-7,AA1-3,AF2-3
                const firstPointType = utils.random_choice([1, 2]);
                let firstPoint;
                if (firstPointType === 1) {
                    // A-Z拼接1,2,3拼接"-"拼接1,2,3,4,5,6
                    const letter = String.fromCharCode(utils.random_num(65, 90)); // A-Z的ASCII码为65-90
                    const number = utils.random_num(1, 3);
                    const suffix = utils.random_num(1, 6);
                    firstPoint = `${letter}-${number}-${suffix}`;
                } else {
                    // AA-AL拼接1,2,3拼接"-"拼接1,2,3,4,5,6
                    const prefixLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L','M'];
                    const prefix = `A${utils.random_choice(prefixLetters)}`;
                    const number = utils.random_num(1, 3);
                    const suffix = utils.random_num(1, 9);
                    firstPoint = `${prefix}-${number}-${suffix}`;
                }

                // 后一个位置点规则: PDN拼接1到134拼接"-"拼接1,2,3
                // 例如: PDN28-2
                const pdnNumber = utils.random_num(1, 124);
                const pdnSuffix = utils.random_num(1, 4);
                const secondPoint = `PDN${pdnNumber}-${pdnSuffix}`;

                robot.task.pda_push([firstPoint, secondPoint], robot.return_mark);
            }
        }
    }, 3000);
});
