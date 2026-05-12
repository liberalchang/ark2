require('../lib');

environment.init({
    map_id: 'map-HZAN-20200701-004403',
    rcs_http_server: 'http://172.16.2.25',
    rcs_robot_server: 'ws://172.16.2.25:3000',
    rcs_token: 'FY3WcrGwWfTt4RGpieEfiNPzYGbBRX5aMTK3h6SYrwYdPKx76neRSr5CYD3YGYS5peh4X3tMtExfXGAnDZx3EX5NzeEM73C5hTCnFrWeJkDWtJAGYJXKmjmPre24ZKZY',
    customer_id: 'MYTEST',
});

const tasks = {
    positions: [
        {name:'华东2', location:[54.414,19.648,-0.707107,0.707107],  ratio:0.50, missions:[]},
        {name:'大柜3', location:[-0.620,-14.140,0.707107,0.707107],  ratio:0.30, missions:[]},
        {name:'外围3', location:[-191.264,16.032,-0.707107,0.707107],ratio:0.18, missions:[]},
    ],
};

const defaultLocation = [2000,2000,0.000,1.000];

const MaxRobotNumber = 24;
const MaxHourTaskNumber = 60;
const MaxRectNumber = 30;

environment.on('ready', () => {
    let robots = [], rects = [];

    for (let i = 1; i <= MaxRobotNumber; i++) {
        let robot = environment.new_robot('F1-RJ-'+(i>=10? i: ('0'+i) ));
        robot.location.set(...defaultLocation, true,false,false);
        robots.push(robot);
    }

    // for (let i = 1; i <= MaxRectNumber; i++) {
    //     let mark = utils.random_mark(environment);
    //     let {x,y,z,w} = mark;
    //
    //     let rect = environment.new_rect('rect-'+(i>=10? i: ('0'+i) ), 2,2, x,y,z,w);
    //     rects.push(rect);
    // }

    setInterval(() => {
        for (let rect of rects) {
            let mark = utils.random_mark(environment);
            let {x,y,z,w} = mark;
            rect.set_location(x,y,z,w);
        }
    }, 30*1000);

    setInterval(() => {
        for (let robot of robots) {
            if (!robot.task.__last_t) {
                robot.task.__last_t = 0;
            }

            // 重置定位和任务状态
            if ([2,3,4].includes(robot.task.result)) {
                robot.task.result = 0;
                robot.location.set(...defaultLocation, true,false,false);
            }

            for (let position of tasks.positions) {
                // 超时任务
                for (let i = 0; i < position.missions.length; i++) {
                    if (Date.now()-position.missions[i].ts>60*60*1000) {
                        position.missions[i] = null;
                    }
                }

                position.missions = position.missions.filter(i=>i);
                position.num = position.missions.length * position.ratio;

                // 一小时内超过60个任务
                if (position.missions.length > MaxHourTaskNumber) position.num += 100;
            }

            tasks.positions.sort((a,b) => a.num-b.num);

            // 取出比例和数量最小的点位
            let position = tasks.positions[0];
            if (position.missions.length > MaxHourTaskNumber) continue;

            // 初始化定位
            if ([0].includes(robot.task.result) && robot.x>1000 && robot.y>1000) {
                let [x,y,z,w] = position.location;

                let res = environment.collision('', [
                    {x:x-5, y:y+5},
                    {x:x+5, y:y+5},
                    {x:x+5, y:y-5},
                    {x:x-5, y:y-5},
                ], true);

                if (!res) {
                    robot.location.set(x,y,z,w);
                    // return;
                }
            }

            // 发送任务
            if ([0].includes(robot.task.result) && robot.x<1000 && robot.y<1000
                && Date.now()-robot.task.__last_t>5000) {
                robot.task.__last_t = Date.now();
                robot.task.pda_push(utils.random_position(environment), position.name);
                position.missions.push({ts:Date.now()});
            }

        }
    }, 1000);
});
