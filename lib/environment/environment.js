const events = require('events');
const maps = require('./maps');
const Rect = require('./rect');
const Robot = require('../virtual_robot');
const RealRobot = require('../real_robot');
const { isMaster } = require('cluster');
const deepmerge = require('deepmerge');
const cluster = require("cluster");

class Environment extends events.EventEmitter {
    constructor () {
        super();

        this.robots = {};
        this.object = {};
        this.robot_status = {};
        this.timeout = {};
        this.status = 0;
    }

    set_robot_status (id, data = {}) {
        if (!id) return;

        if (!this.robot_status[id]) {
            this.robot_status[id] = {};
        }

        this.robot_status[id] = deepmerge(this.robot_status[id], data);
        return this.robot_status[id];
    }

    get_robot_status (id) {
        return this.robot_status[id];
    }

    async init (config = {}) {
        log.info('Environment.init()');
        this.status = 1;
        this.config = deepmerge(require('../../config'), config);
        global.config = this.config;
        this.map_id = this.config.map_id;
        this.map = await maps.get_map(this.config);

        setTimeout(() => {
            this.emit('ready');
        }, 1000);
    }

    // 添加新的车辆
    async robot (id) {
        if (Number.isInteger(id)) {
            for (let i = 1; i <= id; i++) {
                const id = 'F1-Test-' + (i < 10 ? ('0' + i) : i);
                this.object['robot:' + id] = new Robot(id, this);
                this.robots[id] = this.object['robot:' + id];
            }
        } else {
            this.object['robot:' + id] = new Robot(id, this);
            this.robots[id] = this.object['robot:' + id];
            return this.object['robot:' + id];
        }

        await utils.sleep(1000);
    }

    async new_robot (id) {
        return this.robot(id);
    }

    // 添加mooe-core车辆
    async real_robot (id) {
        this.object['robot:' + id] = new RealRobot(id, this);
        this.robots[id] = this.object['robot:' + id];
        return this.object['robot:' + id];
    }

    // 添加新的矩形
    new_rect (id, width, height, x, y, z, w) {
        if (cluster.workers) {
            for (let id of Object.keys(cluster.workers)) {
                const worker = cluster.workers[id];
                worker.send({ type: 'new_rect', data: {id, width, height, x, y, z, w} });
            }
        }

        this.object['rect:' + id] = new Rect(id, width, height, x, y, z, w);
        return this.object['rect:' + id];
    }

    // 根据id返回物体
    get (id) {
        return this.object[id];
    }

    // 根据id删除物体
    remove (id) {
        delete this.object[id];
        delete this.timeout[id];
        const rid = id.replace('robot:', '');
        delete this.robots[rid];
        delete this.robot_status[rid];
    }

    close () {
        if (isMaster) {
            for (const id in this.robots) {
                this.robots[id].worker.send({ type: 'environment.close' });
            }
        }

        for (const name of Object.keys(this.object)) {
            if (typeof this.object[name].close === 'function') {
                this.object[name].close();
            }
        }

        this.object = {};
        this.robots = {};
        this.robot_status = {};
        this.isclose = true;
        this.status = 0;
        this.pda_status = 0;
    }

    // 用于检查是否和环境其他物体碰撞
    collision (id, area, test = false) {
        for (const name of Object.keys(this.object)) {
            if (name === id || (this.timeout[name] && Date.now() > this.timeout[name]) || !this.object[name].area) continue;

            for (const p of area) {
                if (this.object[name].area && utils.collision(p, this.object[name].area, test)) return name;
            }

            for (const p of this.object[name].area) {
                if (p && utils.collision(p, area, test)) return name;
            }
        }

        return false;
    }
}

if (!isMaster) {
    process.on('message', msg => {
        if (msg.type === 'environment.close') {
            environment.close();
        }
        else if (msg.type === 'new_rect') {
            const {id, width, height, x, y, z, w} = msg.data;
            environment.new_rect(id, width, height, x, y, z, w);
        }
    });
}

module.exports = new Environment();
