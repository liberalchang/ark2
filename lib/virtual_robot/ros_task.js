/* eslint-disable eqeqeq */
const RosModule = require('./ros_module');
const { default: fetch } = require('node-fetch');
const { isMaster } = require('cluster');
const utils = require('../utils/utils');
const cluster = require('cluster');

class RosTask extends RosModule {
    constructor (robot) {
        super();
        this.robot = robot;

        // 初始化任务
        this.task = {};
        this.result = 0;

        if (!isMaster) {
            // 任务处理定时器
            this._task_task();
            // 状态发送定时器
            setTimeout(() => this._task_server_info(), 1000);

            // 覆盖任务结果
            const that = this;
            setTimeout(function t () {
                that.result = that.task.status || 0;
                that.__st_task_result = setTimeout(t, 100);
            }, 100);

            // 接收导航结果
            this.robot.on('move_result', (result) => {
                const { task } = this;

                // 设置为失败
                if (result === 5 && task.status === 1 && task.action.missid === 'move') {
                    task.action.status = 4;
                    task.status = 4;
                }
                // 移动成功
                else if (result === 3 && task.status === 1 && task.action.missid === 'move') {
                    task.action.status = 2;
                }
                // 移动成功 暂停开始
                else if (result === 3 && task.status === 1 && task.action.missid === 'pause') {
                    task.status = 5;
                }
            });

            // 接收后退结果
            this.robot.on('back_result', result => {
                const { task } = this;

                // 设置为失败
                if (result === 5 && task.status === 1 && task.action.missid === 'laser_back') {
                    task.action.status = 4;
                    task.status = 4;
                }
                // 移动成功
                else if (result === 3 && task.status === 1 && task.action.missid === 'laser_back') {
                    task.action.status = 2;
                }
            });

            // 接收到取消
            this.robot.on('/mission_implement', (msg) => {
                if (msg.data === 'mission_cancel' && this.task.status === 1 && Date.now() - this.task.start_time > 5000) {
                    this.cancel();
                } else if (msg.data === 'mission_continue' && this.task.status === 5) {
                    this.mission_continue();
                }
            });

            this.robot.on('/mission_control', (msg) => {
                if (msg.data === 'mission_cancel') {
                    this.task.status = 3;
                    if (!this.task || !this.task.action) return;

                    if (this.task.action.missid === 'move') {
                        this.robot.emit('/CMD_BASH', 'CMD_CANCELGOAL');
                    }
                } else if (msg.data[0] === '{') {
                    msg = JSON.parse(msg.data);
                    const { cmd_taskID, cmd_type } = msg.command;
                    // 任务继续,任务链2.0版本
                    if (this.task.taskID === 1 * cmd_taskID && cmd_type === 'continue') {
                        if (this.task.action.missid === 'pause') {
                            this.robot.emit('/mission_implement', { data: 'mission_continue' });
                        }
                    }

                    if (this.task.taskID === 1 * cmd_taskID && cmd_type != 'continue') {
                        this.task.status = 3;

                        if (this.task.action.missid === 'move') {
                            this.robot.emit('/CMD_BASH', 'CMD_CANCELGOAL');
                        }
                    }
                } else if (msg.data.startsWith('change_target:')) {
                    const [, id] = msg.data.split(':');

                    const mark = this.robot.map.marks[id];
                    if (!mark) return this.robot.emit('/position_server_send', { data: msg.data + ':fail' });

                    this.robot.once('move_result', result => {
                        if (result === 0) {
                            this.robot.emit('/position_server_send', { data: msg.data + ':success' });
                        }
                    });
                    this.robot.move.to(mark.x, mark.y, mark.z, mark.w).then();
                } else if (msg.data === 'mission_continue') {
                    if (this.task.action.missid === 'pause') {
                        this.robot.emit('/mission_implement', { data: msg.data });
                    }
                }
            });

            // 接收新的任务
            this.robot.on('/server_task_list', msg => {
                this.new(msg.data);
            });

            this.robot.on('/serverTaskMessage', msg => {
                if (msg.data.includes('areaPositions')) {
                    const data = JSON.parse(msg.data);

                    if (data.positions && data.positions.length) {
                        if (isMaster) {
                            this.robot.worker.send({ type: 'robot.task.serverAreaPositions', robot_id: this.robot.id, data: data.positions });
                        } else {
                            this._thread_serverAreaPositions(data.positions);
                        }
                    }
                }
            });

            this.__st_update = setInterval(() => {
                process.send({
                    type: 'robot.task.data',
                    robot_id: this.robot.id,
                    data: {
                        result: this.result,
                        task: this.task
                    }
                });
            }, 100);
        }
    }

    mission_continue () {
        if (this.task.action.missid === 'pause') {
            this.task.status = 6;
            this.task.action.status = 2;
            clearTimeout(this.__st_mission_continue);

            this.__st_mission_continue = setTimeout(() => {
                if (this.task.action.missid === 'pause') {
                    this.task.status = 1;
                }
            }, 3000);
        }
    }

    cancel () {
        this.task.status = 3;

        if (this.task.action.missid === 'move') {
            this.robot.emit('/CMD_BASH', 'CMD_CANCELGOAL');
        }
    }

    async reset () {
        if (isMaster) {
            this.robot.worker.send({ type: 'robot.task.reset', robot_id: this.robot.id });
        } else {
            this._thread_reset();
        }

        await utils.sleep(500);
    }

    _thread_serverAreaPositions (data) {
        for (const p of this.areaPositions || []) {
            for (const p1 of this.serverAreaPositions || []) {
                if (p.movePos === p1.move_pos) {
                    p.can_go_back = p1.can_go_back;
                }
            }
        }
        this.serverAreaPositions = data;
    }

    _thread_reset () {
        this.task = {};
        this.result = 0;
    }

    async areaPositionsTest (data) {
        if (isMaster) {
            this.robot.worker.send({ type: 'robot.task.areaPositionsTest', robot_id: this.robot.id, data });
        } else {
            this._thread_areaPositionsTest(data);
        }
    }

    _thread_areaPositionsTest (data) {
        this.areaPositionsTest = data;
    }

    new (task) {
        log.info('RosTask.new():', this.robot.id, '创建任务', JSON.stringify(task));

        if (this.task.status === 1 && !task.finishCurrentTask) {
            return;
        }

        // 设置当前步骤索引
        task.miss_i = 0;
        task.miss = task.misslist[task.miss_i];
        task.action = task.miss.posArray[0];

        // 初始化状态
        task.status = 1;
        task.start_time = Date.now();

        this.task = task;
    }

    send_action (action) {
        let mark, back_mark;

        switch (action.missid) {
        case 'move':
            mark = this.robot.map.marks[action.posID];

            log.info('RosTask.send_action(): 发送动作', this.robot.id,
                action.missid, JSON.stringify(mark));

            this.areaPositions = action.areaPositions;
            this.robot.move.to(mark.x, mark.y, mark.z, mark.w);

            action.status = 1;
            break;

        case 'back':
        case 'laser_back':
        case 'rec_fetch_plank':
            action.missid = 'laser_back';

            // 检查是否可以后退
            // if (this.areaPositionsTest && this.areaPositions) {
            //     const canGoBack = true;
            //
            //     // for (const pos of this.areaPositionsTest) {
            //     //     if (pos.backPos === action.posID) {
            //     //         canGoBack = pos.canGoBack;
            //     //         break;
            //     //     }
            //     // }
            //
            //     if (!canGoBack) {
            //         const next_position = null;
            //         //
            //         // for (let i = 0; i < this.areaPositions.length; i++) {
            //         //     if (this.areaPositions[i].backPos === action.posID) {
            //         //         for (let a = i; a >= 0; a--) {
            //         //             this.areaPositions[a].can_go_back = false;
            //         //         }
            //         //     }
            //         // }
            //         //
            //         // for (let i = 0; i < this.areaPositions.length; i++) {
            //         //     if (this.areaPositions[i].can_go_back) {
            //         //         next_position = this.areaPositions[i];
            //         //         break;
            //         //     }
            //         // }
            //
            //         if (!next_position) {
            //             this.task.miss_i++;
            //         } else {
            //             this.task.miss_i--;
            //             this.task.misslist[this.task.miss_i].posArray[0].posID = next_position.movePos;
            //             this.task.misslist[this.task.miss_i + 1].posArray[0].posID = next_position.backPos;
            //         }
            //
            //         this.task.miss = this.task.misslist[this.task.miss_i];
            //         this.task.action = this.task.miss.posArray[0];
            //         this.task.action.status = 0;
            //         return this.task;
            //     }
            // }

            back_mark = this.robot.map.marks[action.posID];

            log.info('RosTask.send_action(): 发送动作', this.robot.id,
                action.missid, action.posID, JSON.stringify(back_mark));

            this.robot.back.to(back_mark.x, back_mark.y, back_mark.z, back_mark.w);

            action.status = 1;
            break;

        case 'jack_down':
        case 'mis1':
            action.missid = 'jack_down';
            action.status = 1;

            log.info('RosTask.send_action(): 发送动作', this.robot.id, action.missid);
            clearTimeout(this.__st_jack_down);

            this.__st_jack_down = setTimeout(() => {
                if (action.missid === 'jack_down') {
                    action.status = 2;
                }
            }, 3000);
            break;

        case 'up':
            action.missid = 'jack_up';
            action.status = 1;

            log.info('RosTask.send_action(): 发送动作', this.robot.id, action.missid);
            clearTimeout(this.__st_jack_up);

            this.__st_jack_up = setTimeout(() => {
                if (action.missid === 'jack_up') {
                    action.status = 2;
                }
            }, 3000);
            break;
        case 'pause':
            action.missid = 'pause';
            mark = this.robot.map.marks[action.posID];

            log.info('RosTask.send_action(): 发送动作', this.robot.id,
                action.missid, JSON.stringify(mark));

            this.areaPositions = action.areaPositions;
            this.robot.move.to(mark.x, mark.y, mark.z, mark.w);

            action.status = 1;

            break;

        default:
            log.error('RosTask.send_action(): 动作不存在', this.robot.id, action);
            action.status = 4;
        }
    }

    send_server_info () {
        const { task } = this;
        let msg = 'mooe_robot_task_center_run';

        // 任务开始执行
        if (task.status === 1 && task.miss_i === 0) {
            msg = task.taskID + ',implement_success';
        }
        else if (task.status === 1 && task.miss_i > 0) {
            msg = `${task.taskID},${task.miss_i},0,workDone`;
        }
        // 任务失败
        else if (task.status === 4) {
            msg = task.taskID + ',workFail';
        }
        // 任务取消
        else if (task.status === 3) {
            msg = task.taskID + ',cancel';
        }
        // 任务执行成功
        else if (task.status === 2) {
            msg = task.taskID + ',workDone';
        }
        // 任务暂停中
        else if (task.status === 5) {
            msg = task.taskID + ',workPause';
        }
        // 任务继续中
        else if (task.status === 6) {
            msg = task.taskID + ',workContinue';
        }

        if (msg !== this._last_msg || Date.now() - this._last_msg_t > 10 * 1000) {
            this._last_msg = msg;
            this._last_msg_t = Date.now();

            log.info('RosTask.server_info():', this.robot.id, msg);
            this.robot.ws.send('task_receive', msg);
        }
    }

    async _pda_request (data) {
        try {
            const res = await fetch(config.rcs_http_server + '/v1/mission_execute', {
                method: 'POST',
                body: JSON.stringify(data)
            });

            const msg = await res.json();
            if (!msg.data || msg.error) return log.error('RosTask.pda(): 请求PDA任务失败 ' + this.robot.id + ' ' + msg.error);

            this.rcs_mission = msg.data;
            if (!this.robot) return;
            log.info('RosTask.pda(): 执行PDA任务', this.robot.id, this.rcs_mission.mission_id, JSON.stringify(data));
        } catch (e) {
            console.error(e);
        }
    }

    pda_push (position, return_position) {
        if (!this.robot) return;
        position = Array.isArray(position) ? position : [position];

        this._pda_request({
            token: config.rcs_token,
            template_id: 4,
            robot_id: this.robot.id,
            positions: position,
            return_position
        }).then();
    }

    pda_pull (position) {
        position = Array.isArray(position) ? position : [position];

        this._pda_request({
            token: config.rcs_token,
            template_id: 3,
            robot_id: this.robot.id,
            positions: position
        }).then();
    }

    _task_task () {
        try {
            const { task } = this;

            if (task.status !== 1) return;

            // 开始当前动作
            if (!task.action.status) {
                const new_task = this.send_action(task.action);
                if (new_task) {
                    this.task = new_task;
                }
            }
            else if (task.action.status === 5) {
                task.status = 5;
            }
            // 当前动作失败, 设置任务为失败
            else if (task.action.status === 4) {
                task.status = 4;
            }
            // 当前动作成功, 设置为下个任务
            else if (task.action.status === 2) {
                task.miss_i++;
                task.miss = task.misslist[task.miss_i];

                if (task.miss) {
                    task.action = task.miss.posArray[0];
                } else {
                    // 任务结束
                    task.action = null;
                    task.status = 2;
                }
            }
        } catch (e) {
            console.error(this.id, e);
        } finally {
            this.__st_task_task = setTimeout(() => this._task_task(), 300);
        }
    }

    _task_server_info () {
        try {
            if (!this.robot) return;
            this.send_server_info();
        } catch (e) {
            console.error(this.id, e);
        } finally {
            this.__st_task_server_info = setTimeout(() => this._task_server_info(), 100);
        }
    }
}

if (!isMaster) {
    process.on('message', msg => {
        if (msg.type === 'robot.task.reset') {
            for (const id in environment.robots) {
                if (id !== msg.robot_id) continue;

                const robot = environment.robots[id];
                robot.task._thread_reset();
            }
        } else if (msg.type === 'robot.task.cancel') {
            for (const id in environment.robots) {
                if (id !== msg.robot_id) continue;

                const robot = environment.robots[id];
                robot.task.cancel();
            }
        } else if (msg.type === 'robot.task.areaPositionsTest') {
            for (const id in environment.robots) {
                if (id !== msg.robot_id) continue;

                const robot = environment.robots[id];
                robot.task.areaPositionsTest = msg.data;
            }
        } else if (msg.type === 'robot.task.serverAreaPositions') {
            for (const id in environment.robots) {
                if (id !== msg.robot_id) continue;

                const robot = environment.robots[id];
                robot.task._thread_serverAreaPositions(msg.data);
            }
        }
    });
}

if (isMaster) {
    cluster.on('fork', worker => {
        worker.on('message', msg => {
            if (msg.type === 'robot.task.data') {
                for (const id in environment.robots) {
                    if (id !== msg.robot_id) continue;

                    const robot = environment.robots[id];
                    robot.task.task = msg.data.task;
                    robot.task.result = msg.data.result;
                }
            }
        });
    });
}

module.exports = RosTask;
