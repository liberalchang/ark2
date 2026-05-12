const store = require('./store');

const AutoPDA = {
    async close () {
        clearTimeout(environment.pda_st);
        environment.pda_status = 0;

        for (const id in environment.robots) {
            const robot = environment.robots[id];
            if (!robot || !robot.location || !robot.location.robot) continue;

            const default_location = robot.location.default || [0, 0, 0, 1];
            await robot.location.set(...default_location, true, false, false);

            if (robot.worker) {
                robot.worker.send({ type: 'robot.task.cancel', robot_id: robot.id });
            } else {
                robot.task.cancel();
            }
        }
    },

    push () {
        if (environment.status === 0) return;

        clearTimeout(environment.pda_st);
        environment.pda_status = 1;

        environment.pda_st = setTimeout(async function task () {
            try {
                if (environment.status === 0) {
                    AutoPDA.close().then();
                    return clearInterval(environment.pda_st);
                }

                const init_positions = store('positions') || [[0, 0, 0, 1]];
                const returns = store('returns') || [];

                for (const id in environment.robots) {
                    const robot = environment.robots[id];
                    if (!robot || !robot.location || !robot.location.robot) continue;

                    if (!robot.task.__last_t) {
                        robot.task.__last_t = 0;
                    }

                    // 重置定位和任务状态
                    const default_location = robot.location.default;

                    if ([2, 3, 4].includes(robot.task.result) || (default_location[0] !== 0 && robot.x === 0)) {
                        await robot.task.reset();
                        await robot.location.set(...default_location, true, false, false);
                    }

                    // 随机一个初始化和返回点位
                    let i = utils.random_num(0, init_positions.length - 1);
                    const position = init_positions[i];

                    i = utils.random_num(0, returns.length - 1);
                    const return_mark = returns[i];

                    // 初始化定位
                    if ([0].includes(robot.task.result) && Math.abs(robot.x - default_location[0]) <= 10 &&
                        Math.abs(robot.y - default_location[0]) <= 10) {
                        const [x, y, z, w] = position;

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
                            robot.return_mark = return_mark;
                            robot.init_mark = position;
                            return;
                        }
                    }

                    // 发送任务
                    if ([0].includes(robot.task.result) && robot.init_mark &&
                        Math.abs(robot.x - robot.init_mark[0]) < 10 &&
                        Math.abs(robot.y - robot.init_mark[1]) < 10 &&
                        Date.now() - robot.task.__last_t > 5000) {
                        robot.task.__last_t = Date.now();
                        robot.task.pda_push(utils.random_position(environment), robot.return_mark);
                    }
                }
            } catch (e) {
                console.error(e);
            } finally {
                setTimeout(task, 1000);
            }
        }, 1000);
    }
};

module.exports = AutoPDA;
