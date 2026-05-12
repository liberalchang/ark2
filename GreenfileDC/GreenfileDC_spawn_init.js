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
    location: [-170.143, 83.400, 0.70711, 0.707103]
},
{
    return_mark: '返回5前置点',
    location: [-159.778, 83.340, 0.707156, 0.707058]
},
{
    return_mark: '返回6前置点',
    location: [-132.418, 83.520, 0.707107, 0.707107]
},
{
    return_mark: '返回10前置点',
    location: [-121.394, 83.560, 0.707107, 0.707107]
},
];

// 设置车辆数量
const MaxRobotNumber = 1;

// 默认位置（用于生成后先放到远处）
const defaultLocation = [1000, 1000, 0.000, 1.000];

// 生成车辆 + 初始放到默认位置
environment.on('ready', async () => {
    for (let i = 1; i <= MaxRobotNumber; i++) {
        if (environment.isclose) break;
        const robot = await environment.new_robot('F1-DC-' + (i >= 10 ? i : ('0' + i)));
        await robot.location.set(...defaultLocation, true, false, false);

        // 维护车辆状态字典（初始化）
        environment.set_robot_status(robot.id, {
            id: robot.id,
            init: {
                done: false,
                return_mark: '',
                location: null
            },
            task: {
                status: 0
            },
            __last_task_status: 0,
            __last_send_t: 0,
            __idle_sent: false,
            __send_pending: false,
            __send_pending_t: 0,
            __send_try: 0,
            __next_retry_t: 0
        });
    }
});

// 仅做初始定位（不在这里发送任务）
environment.on('ready', async () => {
    setInterval(async () => {
        for (const id in environment.robots) {
            const robot = environment.robots[id];
            if (!robot || !robot.location || !robot.location.robot) continue;

            const st = environment.get_robot_status(robot.id) || {};

            // 已完成初始定位就跳过
            if (st.init && st.init.done) continue;

            // 随机一个初始化点位
            const i = utils.random_num(0, init_positions.length - 1);
            const position = init_positions[i];

            // 只有在默认位置附近才尝试初始化定位
            if (robot.x >= 900 && robot.y >= 900) {
                const [x, y, z, w] = position.location;

                // 初始化点位一定距离内没有其他车
                const d = 7;
                const res = environment.collision('', [
                    { x: x - d, y: y + d },
                    { x: x + d, y: y + d },
                    { x: x + d, y: y - d },
                    { x: x - d, y: y - d }
                ], true);

                if (!res) {
                    await robot.location.set(x, y, z, w);
                    robot.return_mark = position.return_mark;

                    environment.set_robot_status(robot.id, {
                        init: {
                            done: true,
                            return_mark: position.return_mark,
                            location: position.location
                        }
                    });
                }
            }
        }
    }, 1000);
});

// 每2秒查询虚拟车 task.status，如果为2则发送任务
// 说明：这里的 task.status 来自 virtual_robot/ros_task.js 内部任务状态（robot.task.task.status）
environment.on('ready', async () => {
    setInterval(async () => {
        for (const id in environment.robots) {
            const robot = environment.robots[id];
            if (!robot || !robot.location || !robot.location.robot) continue;

            const task = (robot.task && robot.task.task) ? robot.task.task : null;
            const task_status = (task && task.status) ? task.status : 0;
            const has_task = !!(task && task.taskID);

            // 写入车辆状态字典
            const st = environment.set_robot_status(robot.id, {
                task: {
                    status: task_status
                }
            }) || {};

            // 未完成初始定位时不触发任务下发
            if (!st.init || !st.init.done) continue;

            // 定时检查车辆是否存在任务：
            // - 没有任务（taskID不存在） => 发送新任务
            // - 有任务但已结束/取消/失败 => 认为没有任务，发送新任务
            // - 有任务且执行中/暂停/继续 => 不发送
            const is_running = has_task && [1, 5, 6].includes(task_status);
            const is_finished = has_task && [2, 3, 4].includes(task_status);
            const no_task = !has_task || is_finished;

            // 发送后长时间仍未进入执行态，认为下发失败，清除空闲锁并进入重试
            if (st.__send_pending && !is_running && !has_task) {
                const pending_t = st.__send_pending_t || 0;
                if (Date.now() - pending_t > 10000) {
                    const next_try = (st.__send_try || 0) + 1;
                    const backoff_ms = Math.min(60000, 2000 * Math.pow(2, Math.min(next_try, 5)));

                    environment.set_robot_status(robot.id, {
                        __send_pending: false,
                        __send_pending_t: 0,
                        __idle_sent: false,
                        __send_try: next_try,
                        __next_retry_t: Date.now() + backoff_ms
                    });
                }
            }

            // 只在“空闲期”发送一次，避免空闲状态下每隔几秒重复下发
            if (is_running) {
                if (st.__idle_sent) {
                    environment.set_robot_status(robot.id, { __idle_sent: false });
                }

                if (st.__send_pending) {
                    environment.set_robot_status(robot.id, {
                        __send_pending: false,
                        __send_pending_t: 0,
                        __send_try: 0,
                        __next_retry_t: 0
                    });
                }
                continue;
            }

            if (no_task && !st.__idle_sent) {
                const next_retry_t = st.__next_retry_t || 0;
                if (Date.now() < next_retry_t) continue;

                const last_send_t = st.__last_send_t || 0;
                if (Date.now() - last_send_t > 5000) {
                    // 生成随机位置点（与 GreenfileDC_v2.js 一致）
                    const firstPointType = utils.random_choice([1, 2]);
                    let firstPoint;
                    if (firstPointType === 1) {
                        const letter = String.fromCharCode(utils.random_num(65, 90));
                        const number = utils.random_num(1, 3);
                        const suffix = utils.random_num(1, 6);
                        firstPoint = `${letter}-${number}-${suffix}`;
                    } else {
                        const prefixLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'];
                        const prefix = `A${utils.random_choice(prefixLetters)}`;
                        const number = utils.random_num(1, 3);
                        const suffix = utils.random_num(1, 9);
                        firstPoint = `${prefix}-${number}-${suffix}`;
                    }

                    const pdnNumber = utils.random_num(1, 123);
                    const pdnSuffix = utils.random_num(1, 4);
                    const secondPoint = `PDN${pdnNumber}-${pdnSuffix}`;
                    // robot.task.pda_push([firstPoint, secondPoint], robot.return_mark || (st.init && st.init.return_mark));
                    robot.task.pda_push([firstPoint, secondPoint], robot.return_mark);
                    environment.set_robot_status(robot.id, {
                        __last_send_t: Date.now(),
                        __idle_sent: true,
                        __send_pending: true,
                        __send_pending_t: Date.now()
                    });
                }
            }

            environment.set_robot_status(robot.id, {
                __last_task_status: task_status
            });
        }
    }, 2000);
});
