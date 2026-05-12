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

function sleep (ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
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

// 生成随机任务点（Smith-TarHeel 规则）
function random_points () {
    // 取货位置：A+(1,2,3)+"-"+(1,2)拼接
    const pick_letter = 'A';
    const pick_prefix = Math.floor(Math.random() * 3) + 1; // 1-3
    const pick_suffix = Math.floor(Math.random() * 2) + 1; // 1-2
    const pick_point = `${pick_letter}${pick_prefix}-${pick_suffix}`;

    // 放货位置：B+(1,2,3,4,5,6,7)+"-" +1拼接
    const drop_letter = 'B';
    const drop_prefix = Math.floor(Math.random() * 7) + 1; // 1-7
    const drop_suffix = 1;
    const drop_point = `${drop_letter}${drop_prefix}-${drop_suffix}`;

    return [pick_point, drop_point];
}

const cli = parse_args(process.argv.slice(2));

// host接口地址，例如：http://127.0.0.1:3100
const host = cli.host || 'http://127.0.0.1:3100';

// 轮询周期(毫秒)
const interval_ms = cli.interval ? Number(cli.interval) : 2000;

// 发送间隔限制(毫秒)
const min_send_ms = cli.min_send_ms ? Number(cli.min_send_ms) : 5000;

// 下发后多久仍未进入执行态，认为失败并允许重试(毫秒)
const pending_timeout_ms = cli.pending_timeout_ms ? Number(cli.pending_timeout_ms) : 10000;

// 每车状态缓存（仅用于自动脚本内部）
const state = {};

function get_state (id) {
    if (!state[id]) {
        state[id] = {
            last_send_t: 0,
            idle_sent: false,
            send_pending: false,
            send_pending_t: 0,
            send_try: 0,
            next_retry_t: 0
        };
    }

    return state[id];
}

async function tick () {
    try {
        const robots_res = await get_json(host, '/robots');
        const robots = (robots_res && robots_res.data) ? robots_res.data : [];

        for (const r of robots) {
            if (!r || !r.id) continue;

            const st = get_state(r.id);

            // 未完成初始定位，不做任务发送
            if (!r.init || !r.init.done) {
                log.info(`AutoSender: ${r.id} 初始定位未完成，跳过任务发送`);
                continue;
            }

            const has_task = !!(r.task && r.task.taskID);
            const task_status = (r.task && r.task.status) ? r.task.status : 0;

            const is_running = has_task && [1, 5, 6].includes(task_status);
            const is_finished = has_task && [2, 3, 4].includes(task_status);
            const no_task = !has_task || is_finished;

            // 下发后长时间仍未进入执行态，认为下发失败，进入重试
            if (st.send_pending && !is_running && !has_task) {
                if (Date.now() - st.send_pending_t > pending_timeout_ms) {
                    const next_try = st.send_try + 1;
                    const backoff_ms = Math.min(60000, 2000 * Math.pow(2, Math.min(next_try, 5)));
                    log.warn(`AutoSender: ${r.id} 任务下发超时，准备第 ${next_try} 次重试，退避 ${backoff_ms}ms`);

                    st.send_pending = false;
                    st.send_pending_t = 0;
                    st.idle_sent = false;
                    st.send_try = next_try;
                    st.next_retry_t = Date.now() + backoff_ms;
                }
            }

            // 进入执行态：清理pending并允许下次空闲再发
            if (is_running) {
                if (st.send_pending) {
                    log.info(`AutoSender: ${r.id} 任务进入执行态，清理pending状态`);
                }
                st.send_pending = false;
                st.send_pending_t = 0;
                st.send_try = 0;
                st.next_retry_t = 0;
            }

            // 任务完成：重置idle_sent状态，允许发送新任务
            if (is_finished) {
                if (st.idle_sent) {
                    log.info(`AutoSender: ${r.id} 任务已完成，重置状态允许发送新任务`);
                }
                st.idle_sent = false;
            }

            // 空闲态只发一次
            if (no_task && !st.idle_sent) {
                if (Date.now() < st.next_retry_t) continue;
                if (Date.now() - st.last_send_t < min_send_ms) continue;

                const points = random_points();
                const return_mark = r.return_mark || (r.init ? r.init.return_mark : '');

                if (!return_mark) {
                    log.warn(`AutoSender: ${r.id} 无有效return_mark，跳过任务发送`);
                    continue;
                }

                log.info(`AutoSender: ${r.id} 发送任务 ${points.join(' -> ')} 返回点 ${return_mark}`);
                const push_res = await post_json(host, '/robot/task/push', {
                    id: r.id,
                    points,
                    return_mark
                });

                // 不依赖返回成功与否，进入pending，等待下一轮检查是否进入执行态
                st.last_send_t = Date.now();
                st.idle_sent = true;
                st.send_pending = true;
                st.send_pending_t = Date.now();

                if (!push_res || push_res.code !== 0) {
                    log.warn(`AutoSender: ${r.id} 任务下发失败，将进入重试机制`);
                    // 保持pending机制即可自动重试，这里不额外处理
                }
            }
        }
    } catch (e) {
        // 防止抛错导致循环退出
        console.error(e);
    }
}

// 先简单健康检查
get_json(host, '/health').then(async () => {
    while (true) {
        await tick();
        await sleep(interval_ms);
    }
}).catch((e) => {
    console.error(e);
});
