const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');
const cors = require('@koa/cors');
const deepmerge = require('deepmerge');
const auto_pda = require('./auto_pda');
const store = require('./store');
const path = require('path');

const dbConfig = store('config');
if (dbConfig) global.config = dbConfig;

environment.on('ready', async () => {
    if (!environment.http_api) return;
    const robots = store('robots');

    for (const r of robots) {
        if (r.id.startsWith('real-robot')) {
            const robot = await environment.real_robot(r.id);
            robot.location.default = r.location || [0, 0, 0, 1];
        } else {
            const robot = await environment.robot(r.id);
            robot.location.default = r.location || [0, 0, 0, 1];
        }
    }
});

const app = new Koa();
const router = new Router();

router.post('/save', (ctx) => {
    ctx.body = {
        code: 0,
        data: {
            config: store('config'),
            robots: store('robots'),
            positions: store('positions'),
            returns: store('returns')
        }
    };
});

router.post('/load', (ctx) => {
    for (const name in ctx.request.body) {
        store(name, ctx.request.body[name]);

        if (name === 'config') {
            global.config = ctx.request.body[name];
        }
    }

    ctx.body = { code: 0 };
});

router.post('/config', (ctx) => {
    ctx.body = { code: 0, data: config };
});

router.post('/config/set', (ctx) => {
    global.config = deepmerge(global.config, ctx.request.body);
    store('config', global.config);
    ctx.body = { code: 0, data: config };
});

router.post('/robots', (ctx) => {
    const robots = store('robots') || [];

    for (const robot of robots) {
        const r = environment.robots[robot.id];
        let current_location = [0, 0, 0, 0];
        if (r) {
            const info = r.info();
            current_location = [info.x, info.y, info.z, info.w];
        }

        robot.current_location = current_location;
    }

    ctx.body = { code: 0, data: robots };
});

router.post('/robot/clear', (ctx) => {
    store('robots', []);
    ctx.body = { code: 0 };
});

router.post('/robot/set', (ctx) => {
    const { id, location } = ctx.request.body;
    const robots = store('robots') || [];

    if (Number.isInteger(1 * id)) {
        const number = (1 * id >= 100 ? 99 : 1 * id);

        for (let i = 1; i <= number; i++) {
            const id = 'virtual-robot-' + (i < 10 ? ('0' + i) : i);
            let has = false;

            for (const r of robots) {
                if (r.id === id) {
                    has = true;
                    break;
                }
            }

            if (!has) {
                robots.push({ id });
            }
        }

        store('robots', robots);
        ctx.body = { code: 0 };
    } else {
        let robot = null;

        for (let i = 0; i < robots.length; i++) {
            if (robots[i].id === id) {
                robots[i].location = (location && location.length === 4) ? location : [0, 0, 0, 0];
                robot = robots[i];
            }
        }

        if (!robot) {
            robot = ctx.request.body;
            robots.push(ctx.request.body);
        }

        store('robots', robots);
        ctx.body = { code: 0, data: robot };
    }
});

router.post('/robot/close', (ctx) => {
    const { id } = ctx.request.body;

    for (const name of Object.keys(environment.robots)) {
        if (name === id) {
            environment.robots[name].close();
        }
    }

    let robots = store('robots') || [];

    for (let i = 0; i < robots.length; i++) {
        if (robots[i] && robots[i].id === id) {
            robots[i] = null;
            robots = robots.filter(i => i);
            break;
        }
    }

    store('robots', robots);
    ctx.body = { code: 0 };
});

router.post('/robot/init', (ctx) => {
    const { id } = ctx.request.body;
    const robots = store('robots') || [];

    for (const r of robots) {
        if (r.id === id) {
            const robot = environment.robots[id];

            if (robot) {
                robot.location.set(...r.location);
            }
        }
    }

    ctx.body = { code: 0 };
});

router.post('/environment/init', async (ctx) => {
    try {
        environment.http_api = true;
        environment.init(config).then();
        ctx.body = { code: 0 };
    } catch (e) {
        ctx.body = { code: -1, message: e.toString() };
    }
});

router.post('/environment/close', async (ctx) => {
    try {
        await environment.close();
        ctx.body = { code: 0 };
    } catch (e) {
        ctx.body = { code: -1, message: e.toString() };
    }
});

router.post('/environment', (ctx) => {
    ctx.body = {
        code: 0,
        data: {
            version: require('../../package.json').version,
            status: environment.status || 0,
            pda_status: environment.pda_status || 0
        }
    };
});

router.post('/pda', (ctx) => {
    ctx.body = {
        code: 0,
        data: {
            positions: store('positions') || [],
            returns: store('returns') || []
        }
    };
});

router.post('/pda/positions/set', (ctx) => {
    store('positions', ctx.request.body);
    ctx.body = { code: 0 };
});

router.post('/pda/returns/set', (ctx) => {
    store('returns', ctx.request.body);
    ctx.body = { code: 0 };
});

router.post('/pda/run_push', (ctx) => {
    auto_pda.push();
    ctx.body = { code: 0 };
});

router.post('/pda/close', (ctx) => {
    auto_pda.close();
    ctx.body = { code: 0 };
});

app
    .use(require('koa-static')(path.join(__dirname, '../../public')))
    .use(cors())
    .use(bodyParser())
    .use(router.routes())
    .use(router.allowedMethods())
    .listen(config.http_port);

log.info('http listen:', '0.0.0.0:' + config.http_port);
