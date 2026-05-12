const { default: fetch } = require('node-fetch');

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

function parse_numbers (raw, expected_len) {
    if (!raw) return null;
    const arr = raw.split(',').map(s => Number(s.trim())).filter(v => !Number.isNaN(v));
    if (expected_len && arr.length !== expected_len) return null;
    return arr;
}

async function post_json (base, path, body) {
    const res = await fetch(base + path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body || {})
    });

    return res.json();
}

async function get_json (base, path) {
    const res = await fetch(base + path);
    return res.json();
}

const cli = parse_args(process.argv.slice(2));

// host接口地址，例如：http://127.0.0.1:3100
const host = cli.host || 'http://127.0.0.1:3100';

// 必填：车辆ID
const id = cli.id || cli.robot;

// 操作：
// --spawn            创建车辆
// --loc x,y,z,w      设置定位
// --cancel           取消任务
// --reset-pose x,y,z,w  取消任务+设置定位（组合操作）
// --full-reset       完全重置到初始状态（取消任务+设置默认位置+清空return_mark+重置init状态）
// --points p1,p2     下发任务
// --return 返回点     指定回程点
const need_spawn = !!cli.spawn;
const loc = parse_numbers(cli.loc, 4);
const reset_pose = parse_numbers(cli['reset-pose'], 4);
const full_reset = !!cli['full-reset'];
const cancel = !!cli.cancel;
const points = (cli.points || '').split(',').map(s => s.trim()).filter(Boolean);
const return_mark = cli.return || cli.return_mark || '';

(async () => {
    if (!id) {
        console.error('缺少车辆ID：--id F1-DC-01');
        return;
    }

    // 健康检查
    await get_json(host, '/health');

    if (need_spawn) {
        await post_json(host, '/robot/spawn', { id });
    }

    // 完全重置到初始状态
    if (full_reset) {
        await post_json(host, '/robot/full_reset', { id });
    }

    // 组合操作：取消任务 + 设置定位
    if (reset_pose) {
        await post_json(host, '/robot/reset_pose', {
            id,
            x: reset_pose[0],
            y: reset_pose[1],
            z: reset_pose[2],
            w: reset_pose[3],
            force: true
        });
    }

    if (loc) {
        await post_json(host, '/robot/location/set', {
            id,
            x: loc[0],
            y: loc[1],
            z: loc[2],
            w: loc[3],
            force: true
        });
    }

    if (cancel) {
        await post_json(host, '/robot/task/cancel', { id });
    }

    if (points.length) {
        const body = { id, points };
        if (return_mark) body.return_mark = return_mark;
        await post_json(host, '/robot/task/push', body);
    }

    const robots = await get_json(host, '/robots');
    const r = (robots.data || []).find(x => x && x.id === id);
    console.log(JSON.stringify(r || null, null, 2));
})().catch((e) => {
    console.error(e);
});
