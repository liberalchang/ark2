const { isMaster } = require('cluster');
const cluster = require('cluster');
const path = require('path');
const deepmerge = require('deepmerge');

process.on('uncaughtException', function (err) {
    console.log('Error caught in uncaughtException event:', err);
});

global.log = require('./utils/log');
global.config = deepmerge(require('../config'), global.config || {});
global.utils = require('./utils/utils');
global.environment = require('./environment');

if (isMaster) {
    log.info('Ark2: v' + require('../package.json').version);

    for (let i = 0; i < config.cpu_num; i++) {
        cluster.fork();
    }

    // 参数中指定了脚本
    // 兼容：node .\lib\ .\xxx.js --a 1
    // 这种情况下脚本不是最后一个参数，因此需要从argv中找到最后一个.js脚本参数
    let script_name = null;
    for (let i = process.argv.length - 1; i >= 0; i--) {
        const arg = process.argv[i];
        if (typeof arg === 'string' && arg.endsWith('.js') && !arg.endsWith('index.js')) {
            script_name = arg;
            break;
        }
    }

    if (script_name) {
        require(path.join(process.cwd(), script_name));
    } else {
        require('./http_api');
    }

    // 交互模式
    if (process.argv.includes('--repl')) {
        const repl = require('node:repl');
        repl.start();
    }
} else {
    process.on('message', (msg) => {
        if (msg.type === 'init-robot') {
            const { type, robot_id, config, map_id, map } = msg.data;
            environment.map_id = map_id;
            environment.map = map;
            environment.config = config;
            global.config = config;

            if (type === 'Robot') {
                environment.robot(robot_id);
            } else if (type === 'RealRobot') {
                environment.real_robot(robot_id);
            }
        }
    });
}
