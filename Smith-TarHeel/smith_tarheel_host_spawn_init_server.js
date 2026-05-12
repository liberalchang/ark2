const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');
const cors = require('@koa/cors');

// 预置初始点位（Smith-TarHeel 地图）
const init_positions = [{
    return_mark: '返回1',
    location: [-104.220, 167.200, 0.710432, 0.703766]
},
{
    return_mark: '返回2',
    location: [-101.614, 167.350, 0.710432, 0.703766]
},
{
    return_mark: '返回3',
    location: [-98.643, 167.270, 0.710432, 0.703766]
},
{
    return_mark: '返回4',
    location: [-96.070, 167.270, 0.710432, 0.703766]
}];

// 默认位置（用于生成后先放到远处）
const defaultLocation = [1000, 1000, 0.000, 1.000];

function parse_args (argv) {
    const args = {};

    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (!a.startsWith('--')) continue;

        const key = a.slice(2);
        const next = argv[i + 1];

        if (!next || next.startsWith('--')) {
            args[key] = true;
        } else {
            args[key] = next;
            i++;
        }
    }

    return args;
}

function parse_robot_ids (raw) {
    if (!raw) return [];
    return raw.split(',').map(s => s.trim()).filter(Boolean);
}

function build_robot_ids_by_num (num, prefix) {
    const ids = [];
    const n = Number(num);
    if (!Number.isFinite(n) || n <= 0) return ids;

    for (let i = 1; i <= n; i++) {
        ids.push(prefix + '-' + (i >= 10 ? i : ('0' + i)));
    }

    return ids;
}

async function ensure_robot (id) {
    let robot = environment.robots[id];
    if (robot) return robot;

    robot = await environment.new_robot(id);
    return robot;
}

async function set_location (robot, x, y, z, w, force = false) {
    if (!robot || !robot.location) return;
    await robot.location.set(x, y, z, w, force, false, false);
}

async function cancel_task (robot) {
    if (!robot || !robot.task) return;

    if (robot.worker) {
        robot.worker.send({ type: 'robot.task.cancel', robot_id: robot.id });
    } else {
        robot.task.cancel();
    }
}

async function task_push (robot, points, return_mark) {
    if (!robot || !robot.task) return;
    robot.return_mark = return_mark || robot.return_mark;
    robot.task.pda_push(points, robot.return_mark);
}

function robot_brief (robot) {
    if (!robot) return null;

    const info = (typeof robot.info === 'function') ? robot.info() : {};
    const task = (robot.task && robot.task.task) ? robot.task.task : null;
    const st = environment.get_robot_status(robot.id) || {};

    return {
        id: robot.id,
        x: info.x,
        y: info.y,
        z: info.z,
        w: info.w,
        return_mark: robot.return_mark || '',
        init: {
            done: !!(st.init && st.init.done),
            return_mark: (st.init && st.init.return_mark) ? st.init.return_mark : '',
            location: (st.init && st.init.location) ? st.init.location : null
        },
        task: {
            taskID: task ? (task.taskID || 0) : 0,
            status: task ? (task.status || 0) : 0
        }
    };
}

// 设置配置信息
const cli = parse_args(process.argv.slice(2));
const http_port = cli.port ? Number(cli.port) : 3100;
const map_id = cli.map_id || 'map-Smith-TarHeel';

// 可选：指定要创建的车辆列表，例如：--robots F1-SmithTarHeel-01,F1-SmithTarHeel-02
// 不传robots时，可传入数量：--num 13
const robot_prefix = cli.prefix || 'F1-SmithTarHeel';
let robot_ids = parse_robot_ids(cli.robots);
if (!robot_ids.length && cli.num) {
    robot_ids = build_robot_ids_by_num(cli.num, robot_prefix);
}

environment.init({
    map_id,
    rcs_http_server: cli.rcs_http_server || 'http://10.10.12.10',
    rcs_robot_server: cli.rcs_robot_server || 'ws://10.10.12.10:3000',
    mqtt_broker: cli.mqtt_broker || 'mqtt://10.10.12.56:1883',
    rcs_token: cli.rcs_token || config.rcs_token,
    customer_id: cli.customer_id || 'ARK2',
    random_disconnect: {
        min: 20,
        max: 120
    }
});

environment.on('ready', async () => {
    // 1) 生成车辆并放到默认位置
    for (const id of robot_ids) {
        const robot = await ensure_robot(id);
        await set_location(robot, defaultLocation[0], defaultLocation[1], defaultLocation[2], defaultLocation[3], true);

        environment.set_robot_status(robot.id, {
            init: {
                done: false,
                return_mark: '',
                location: null
            }
        });
    }

    // 2) 做一次初始定位（随机预置点位，做避碰）
    setInterval(async () => {
        for (const id in environment.robots) {
            const robot = environment.robots[id];
            if (!robot || !robot.location || !robot.location.robot) continue;

            const st = environment.get_robot_status(robot.id) || {};
            if (st.init && st.init.done) continue;

            if (robot.x < 900 || robot.y < 900) continue;

            const i = utils.random_num(0, init_positions.length - 1);
            const position = init_positions[i];
            const [x, y, z, w] = position.location;

            const d = 7;
            const res = environment.collision('', [
                { x: x - d, y: y + d },
                { x: x + d, y: y + d },
                { x: x + d, y: y - d },
                { x: x - d, y: y - d }
            ], true);

            if (!res) {
                await set_location(robot, x, y, z, w);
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
    }, 1000);
});

// 对外控制接口
const app = new Koa();
const router = new Router();

// 健康检查
router.get('/health', (ctx) => {
    ctx.body = { code: 0, data: { ok: true } };
});

// 获取所有车辆状态
router.get('/robots', (ctx) => {
    const data = [];
    for (const id in environment.robots) {
        const robot = environment.robots[id];
        if (!robot) continue;
        data.push(robot_brief(robot));
    }
    ctx.body = { code: 0, data };
});

// 生成车辆
router.post('/robot/spawn', async (ctx) => {
    try {
        const { id } = ctx.request.body || {};
        if (!id) {
            ctx.body = { code: -1, message: '缺少id' };
            return;
        }

        const robot = await ensure_robot(id);
        await set_location(robot, defaultLocation[0], defaultLocation[1], defaultLocation[2], defaultLocation[3], true);

        ctx.body = { code: 0, data: robot_brief(robot) };
    } catch (e) {
        ctx.body = { code: -1, message: e.toString() };
    }
});

// 完全重置车辆到初始状态
router.post('/robot/full_reset', async (ctx) => {
    try {
        const { id } = ctx.request.body || {};
        if (!id) {
            ctx.body = { code: -1, message: '缺少id' };
            return;
        }

        const robot = environment.robots[id];
        if (!robot) {
            ctx.body = { code: -1, message: '车辆不存在' };
            return;
        }

        await cancel_task(robot);
        await set_location(robot, defaultLocation[0], defaultLocation[1], defaultLocation[2], defaultLocation[3], true);
        robot.return_mark = '';

        // 重置 init 状态，使其可以再次被初始定位
        environment.set_robot_status(robot.id, {
            init: {
                done: false,
                return_mark: '',
                location: null
            }
        });

        ctx.body = { code: 0, data: robot_brief(robot) };
    } catch (e) {
        ctx.body = { code: -1, message: e.toString() };
    }
});

// 设置车辆定位
router.post('/robot/location/set', async (ctx) => {
    try {
        const { id, x, y, z, w, force } = ctx.request.body || {};
        if (!id) {
            ctx.body = { code: -1, message: '缺少id' };
            return;
        }

        const robot = environment.robots[id];
        if (!robot) {
            ctx.body = { code: -1, message: '车辆不存在' };
            return;
        }

        if ([x, y, z, w].some(v => typeof v !== 'number')) {
            ctx.body = { code: -1, message: '缺少x,y,z,w或类型错误' };
            return;
        }

        await set_location(robot, x, y, z, w, !!force);

        ctx.body = { code: 0, data: robot_brief(robot) };
    } catch (e) {
        ctx.body = { code: -1, message: e.toString() };
    }
});

// 取消任务 + 设置定位（组合操作）
router.post('/robot/reset_pose', async (ctx) => {
    try {
        const { id, x, y, z, w, force } = ctx.request.body || {};
        if (!id) {
            ctx.body = { code: -1, message: '缺少id' };
            return;
        }

        const robot = environment.robots[id];
        if (!robot) {
            ctx.body = { code: -1, message: '车辆不存在' };
            return;
        }

        if ([x, y, z, w].some(v => typeof v !== 'number')) {
            ctx.body = { code: -1, message: '缺少x,y,z,w或类型错误' };
            return;
        }

        await cancel_task(robot);
        await set_location(robot, x, y, z, w, !!force);

        ctx.body = { code: 0, data: robot_brief(robot) };
    } catch (e) {
        ctx.body = { code: -1, message: e.toString() };
    }
});

// 取消任务
router.post('/robot/task/cancel', async (ctx) => {
    try {
        const { id } = ctx.request.body || {};
        if (!id) {
            ctx.body = { code: -1, message: '缺少id' };
            return;
        }

        const robot = environment.robots[id];
        if (!robot) {
            ctx.body = { code: -1, message: '车辆不存在' };
            return;
        }

        await cancel_task(robot);

        ctx.body = { code: 0, data: robot_brief(robot) };
    } catch (e) {
        ctx.body = { code: -1, message: e.toString() };
    }
});

// 下发任务
router.post('/robot/task/push', async (ctx) => {
    try {
        const { id, points, return_mark } = ctx.request.body || {};
        if (!id) {
            ctx.body = { code: -1, message: '缺少id' };
            return;
        }

        const robot = environment.robots[id];
        if (!robot) {
            ctx.body = { code: -1, message: '车辆不存在' };
            return;
        }

        if (!Array.isArray(points) || !points.length) {
            ctx.body = { code: -1, message: 'points必须是非空数组' };
            return;
        }

        const rm = return_mark || robot.return_mark;
        if (!rm) {
            ctx.body = { code: -1, message: '缺少return_mark（车辆也没有return_mark）' };
            return;
        }

        await task_push(robot, points, rm);
        ctx.body = { code: 0, data: robot_brief(robot) };
    } catch (e) {
        ctx.body = { code: -1, message: e.toString() };
    }
});

app
    .use(cors())
    .use(bodyParser())
    .use(router.routes())
    .use(router.allowedMethods())
    .listen(http_port);

log.info('Smith-TarHeel Host 启动: http://0.0.0.0:' + http_port);
log.info('地图:', map_id);
log.info('车辆:', robot_ids.join(', '));
log.info('初始定位点:', init_positions.map(p => p.return_mark).join(', '));
