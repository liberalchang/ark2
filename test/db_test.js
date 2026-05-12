const db = require('knex')({
    client: 'mysql2',
    connection: {
        host : '172.16.2.242',
        user : 'root',
        password : 'muyi@123',
        database : 'mooe',
        decimalNumbers: true,
    },
    pool: { min: 0, max: 100 },
    asyncStackTraces: true,
});

const MaxRobotNumber = 50;


/*setInterval(() => {
    for (let i = 1; i <= MaxRobotNumber; i++) {
        let id = 'F1-RJ-'+(i>=10? i: ('0'+i));

        db('robots')
            .where('id', id)
            .update({ping: 30})
            .then()
            .catch();
    }
}, 10);

setInterval(() => {
    for (let i = 1; i <= MaxRobotNumber; i++) {
        let id = 'F1-RJ-'+(i>=10? i: ('0'+i));

        db('robots')
            .where('id', id)
            .update({updated_at: new Date()})
            .then()
            .catch();
    }
}, 100);

setInterval(() => {
    for (let i = 1; i <= MaxRobotNumber; i++) {
        let id = 'F1-RJ-'+(i>=10? i: ('0'+i));

        db('robots')
            .where('id', id)
            .update({obstacle: 'no_obstacle'})
            .then()
            .catch();
    }
}, 100);

setInterval(() => {
    for (let i = 1; i <= MaxRobotNumber; i++) {
        let id = 'F1-RJ-'+(i>=10? i: ('0'+i));

        db('robots')
            .where('id', id)
            .update({emergent: 'no'})
            .then()
            .catch();
    }
}, 100);

setInterval(() => {
    for (let i = 1; i <= MaxRobotNumber; i++) {
        let id = 'F1-RJ-'+(i>=10? i: ('0'+i));

        db('robots')
            .where('id', id)
            .update({charge: 99})
            .then()
            .catch();
    }
}, 100);

let lastMoveID = 0, lastCrossID = 0;

setInterval(() => {
    let max = random(1,MaxRobotNumber);
    for (let i = 1; i <= max; i++) {
        let id = 'F1-RJ-'+(i>=10? i: ('0'+i));
        db.raw("insert into `move_history` (`a`, `brake_reason`, `cross`, `cross_msg`, `emergent`, `i`, `localization`, `mission_id`, `mission_name`, `obstacle`, `obstacle_avoidance`, `obstacle_cross`, `ping`, `remark`, `road`, `robot_id`, `s`, `t`, `target_speed`, `x`, `y`) values ("+random(1,1000000)+", '', 0, '', false, '移动:燕郊1-前置点', false, "+random(1,1000000)+", '移动:燕郊1;自动入卡', false, DEFAULT, false, 1, '', false, '"+id+"', "+random(1,1000000)+", '2022-07-20 14:53:17.449', "+random(1,1000000)+", "+random(1,1000000)+", "+random(1,1000000)+")")
            .then(res => {lastMoveID = res[0].insertId})
            .catch();
    }
}, 100);

setInterval(() => {
    let max = random(1,MaxRobotNumber);
    for (let i = 1; i <= max; i++) {
        let id = 'F1-RJ-'+(i>=10? i: ('0'+i));
        db.raw("insert into `cross_history` (`logs`, `now_road`, `result`, `robot_id`) values ('{\n    \"response\": {\"id\":"+random(1,1000000)+",\"ts\":"+random(1,1000000)+",\"stop_id\":0},\n    \"request\": {\n        \"id\": "+random(1,1000000)+",\n        \"data\": [60750,70839,60790,70259,60788,70140,60140,70141,60084,70165],\n        \"road\": 70801,\n        \"road_plans\": ["+random(1,1000000)+",70570,70569,70572,70571,70575,70574,70765,70762,70827,70825,70982,70486,70748,70485,70592,70484,70822,70338,70339,70340,70341,70003,"+random(1,1000000)+",70047,70237,70048,70013,70247,70246,70223,70224,70220,70219,70795,70796,70797,70801,70839,70259,70140,70141,70165],\n        \"stop_id\": "+random(1,1000000)+",\n        \"ts\": "+random(1,1000000)+",\n        \"delay_ms\": 37.79,\n        \"stop\": false,\n        \"robot_id\": \"F1-RJ-34\",\n        \"result\": [\n            {\"id\":70801,\"d\":0,\"start\":60746,\"end\":60750,\"safe_stop\":false}\n            {\"id\":60750,\"d\":3.16,\"safe_stop\":false}\n            {\"id\":70839,\"d\":6.34,\"start\":60750,\"end\":60790,\"safe_stop\":false}\n            {\"id\":60790,\"d\":6.34,\"safe_stop\":false}\n            {\"id\":70259,\"d\":8.24,\"start\":60790,\"end\":60788,\"safe_stop\":false}\n            {\"id\":60788,\"d\":8.24,\"safe_stop\":false}\n            {\"id\":70140,\"d\":10.25,\"start\":60788,\"end\":60140}\n            {\"id\":60140,\"d\":10.25}\n            {\"id\":70141,\"d\":11.08,\"start\":60140,\"end\":60084}\n            {\"id\":60084,\"d\":11.08}\n            {\"id\":70165,\"d\":42.18,\"start\":60084,\"end\":60476}\n        ]\n    },\n    \"id\": \"F1-RJ-34\",\n    \"speed\": 2.6,\n    \"speed_angle\": -0.004225664595898682,\n    \"speed_t\": 1658300099949,\n    \"low_speed\": false,\n    \"low_speed_t\": 1658300035548,\n    \"map_id\": \"map-dgkyxg-20200616-215354\",\n    \"raw_road\": 70801,\n    \"worker_id\": \"1\",\n    \"ts\": 1658300116394,\n    \"x\": -33.2117,\n    \"y\": 16.4801,\n    \"ping_ms\": 2,\n    \"road\": 70801,\n    \"road_t\": 1658300099847,\n    \"emergent\": false,\n    \"emergent_t\": 1658297263945,\n    \"obstacle\": false,\n    \"obstacle_t\": 1658298106454,\n    \"time_diff\": 92.5832761377743,\n    \"time_count\": 101,\n    \"last_req_id\": 1269,\n    \"cross_req_t\": 1658300116460,\n    \"cross_stopped\": false,\n    \"last_cross_t\": 1658300116463,\n    \"unlock_t\": 1658298552394\n}', 70801, true, 'F1-RJ-34'), ('{\n    \"response\": {\"id\":1095,\"ts\":1658300116344,\"stop_id\":60542,\"stop_msg\":\"max_distance\"},\n    \"request\": {\n        \"id\": 1095,\n        \"data\": [60778,70825,60634,70982,60814,70486,60542,70748,60148,70485,60776,70592,60303,70484],\n        \"road\": 70827,\n        \"road_plans\": [70373,70326,70563,70565,70566,70568,70569,70572,70571,70575,70574,70765,70762,70827,70825,70982,70486,70748,70485,70592,70484,70822,70338,70339,70340,70341,70003,70004,70047,70237,70048,70013,70247,70246,70223,70224,70220,70219,70795,70796,70797,70801,70839,70259,70140,70141,70165],\n        \"stop_id\": 60542,\n        \"ts\": 1658300116352,\n        \"delay_ms\": -11.12,\n        \"stop\": true,\n        \"robot_id\": \"F1-RJ-43\",\n        \"result\": [\n            {\"id\":70827,\"d\":0,\"start\":60598,\"end\":60778,\"safe_stop\":false}\n            {\"id\":60778,\"d\":2.49,\"safe_stop\":false}\n            {\"id\":70825,\"d\":6.07,\"start\":60778,\"end\":60634,\"safe_stop\":false}\n            {\"id\":60634,\"d\":6.07,\"safe_stop\":false}\n            {\"id\":70982,\"d\":6.6,\"start\":60634,\"end\":60814,\"safe_stop\":false}\n            {\"id\":60814,\"d\":6.6,\"safe_stop\":false}\n            {\"id\":70486,\"d\":18.79,\"start\":60814,\"end\":60542}\n            {\"id\":60542,\"d\":18.79,\"stop\":true,\"stop_msg\":\"max_distance\"}\n            {\"id\":70748,\"d\":20.67,\"start\":60542,\"end\":60148,\"stop\":true}\n            {\"id\":60148,\"d\":20.67,\"stop\":true}\n            {\"id\":70485,\"d\":21.71,\"start\":60148,\"end\":60776,\"stop\":true}\n            {\"id\":60776,\"d\":21.71,\"stop\":true}\n            {\"id\":70592,\"d\":22.25,\"start\":60776,\"end\":60303,\"stop\":true}\n            {\"id\":60303,\"d\":22.25,\"stop\":true}\n            {\"id\":70484,\"d\":35.36,\"start\":60303,\"end\":60775,\"stop\":true}\n        ]\n    },\n    \"id\": \"F1-RJ-43\",\n    \"speed\": 1.0599999999999996,\n    \"speed_angle\": "+random(1,1000000)+",\n    \"speed_t\": 1658300116399,\n    \"low_speed\": false,\n    \"low_speed_t\": 1658300087928,\n    \"map_id\": \"map-dgkyxg-20200616-215354\",\n    \"worker_id\": \"1\",\n    \"ts\": 1658300116400,\n    \"x\": -99.6282,\n    \"y\": -37.4053,\n    \"ping_ms\": 5,\n    \"road\": 70827,\n    \"road_t\": 1658300107383,\n    \"raw_road\": 70827,\n    \"emergent\": false,\n    \"emergent_t\": 1658297263980,\n    \"obstacle\": false,\n    \"obstacle_t\": 1658298424913,\n    \"time_diff\": 119.0128636491434,\n    \"time_count\": 101,\n    \"last_req_id\": 1095,\n    \"cross_req_t\": 1658300116460,\n    \"cross_stopped\": false,\n    \"last_cross_t\": 1658300116464,\n    \"unlock_t\": 1658297916900\n}', 70827, false, 'F1-RJ-43'), ('{\n    \"response\": {\"id\":1266,\"ts\":1658300116362,\"stop_id\":60083,\"stop_msg\":\"max_distance\"},\n    \"request\": {\n        \"id\": 1266,\n        \"data\": [60433,70357,60434,70358,60443,70359,60444,70360,60451,70361,60460,70362,60464,70321,60268,70363,60466,70274,60449,70364,60083,70125,60447,70271,60445,70268,60435,70266,60252,70264,60138,70261,60239,70258,60232,70256],\n        \"road\": 70356,\n        \"road_plans\": [70652,70519,70446,70516,70444,70514,70442,70512,70440,70436,70432,70508,70438,70940,70495,70766,70429,70430,71038,70431,70878,70498,70143,70384,70385,70345,70346,70347,70348,70349,70350,70351,70352,70113,70115,70354,70355,70356,70357,70358,70359,70360,70361,70362,70321,70363,70274,70364,70125,70271,70268,70266,70264,70261,70258,70256,70253,70312,70141,70165],\n        \"stop_id\": 60466,\n        \"ts\": 1658300116358,\n        \"delay_ms\": 0.89,\n        \"stop\": true,\n        \"robot_id\": \"F1-RJ-01\",\n        \"result\": [\n            {\"id\":60432,\"d\":0.64,\"safe_stop\":false}\n            {\"id\":70356,\"d\":3.08,\"start\":60432,\"end\":60433,\"safe_stop\":false}\n            {\"id\":60433,\"d\":3.08,\"safe_stop\":false}\n            {\"id\":70357,\"d\":4.32,\"start\":60433,\"end\":60434,\"safe_stop\":false}\n            {\"id\":60434,\"d\":4.32,\"safe_stop\":false}\n            {\"id\":70358,\"d\":5.84,\"start\":60434,\"end\":60443,\"safe_stop\":false}\n            {\"id\":60443,\"d\":5.84,\"safe_stop\":false}\n            {\"id\":70359,\"d\":8.27,\"start\":60443,\"end\":60444,\"safe_stop\":false}\n            {\"id\":60444,\"d\":8.27,\"safe_stop\":false}\n            {\"id\":70360,\"d\":9.61,\"start\":60444,\"end\":60451}\n            {\"id\":60451,\"d\":9.61}\n            {\"id\":70361,\"d\":10.81,\"start\":60451,\"end\":60460}\n            {\"id\":60460,\"d\":10.81}\n            {\"id\":70362,\"d\":12.25,\"start\":60460,\"end\":60464}\n            {\"id\":60464,\"d\":12.25}\n            {\"id\":70321,\"d\":13.45,\"start\":60464,\"end\":60268}\n            {\"id\":60268,\"d\":13.45}\n            {\"id\":70363,\"d\":14.35,\"start\":60268,\"end\":60466}\n            {\"id\":"+random(1,1000000)+",\"d\":14.35}\n            {\"id\":70274,\"d\":17.23,\"start\":60466,\"end\":60449}\n            {\"id\":70364,\"d\":19.56,\"start\":60449,\"end\":60083}\n            {\"id\":60083,\"d\":19.56,\"stop\":true,\"stop_msg\":\"max_distance\"}\n            {\"id\":70125,\"d\":20.71,\"start\":60083,\"end\":60447,\"stop\":true}\n            {\"id\":60447,\"d\":20.71,\"stop\":true}\n            {\"id\":70271,\"d\":21.64,\"start\":60447,\"end\":60445,\"stop\":true}\n            {\"id\":60445,\"d\":21.64,\"stop\":true}\n            {\"id\":70268,\"d\":23.99,\"start\":60445,\"end\":60435,\"stop\":true}\n            {\"id\":70266,\"d\":25.31,\"start\":60435,\"end\":60252,\"stop\":true}\n            {\"id\":60252,\"d\":25.31,\"stop\":true}\n            {\"id\":70264,\"d\":27.12,\"start\":60252,\"end\":60138,\"stop\":true}\n            {\"id\":60138,\"d\":27.12,\"stop\":true}\n            {\"id\":70261,\"d\":28.62,\"start\":60138,\"end\":60239,\"stop\":true}\n            {\"id\":60239,\"d\":28.62,\"stop\":true}\n            {\"id\":70258,\"d\":30.11,\"start\":60239,\"end\":60232,\"stop\":true}\n            {\"id\":60232,\"d\":30.11,\"stop\":true}\n            {\"id\":70256,\"d\":33.77,\"start\":60232,\"end\":60229,\"stop\":true}\n        ]\n    },\n    \"id\": \"F1-RJ-01\",\n    \"speed\": 2.6,\n    \"speed_angle\": -0.012072550622253875,\n    \"speed_t\": 1658300113610,\n    \"low_speed\": false,\n    \"low_speed_t\": 1658300036220,\n    \"map_id\": \"map-dgkyxg-20200616-215354\",\n    \"worker_id\": \"1\",\n    \"ts\": 1658300116408,\n    \"x\": -15.0125,\n    \"y\": 41.5128,\n    \"raw_road\": 70356,\n    \"ping_ms\": 2,\n    \"road\": 70356,\n    \"road_t\": 1658300113560,\n    \"obstacle\": false,\n    \"obstacle_t\": 1658298423225,\n    \"time_diff\": 101.11928687881598,\n    \"time_count\": 101,\n    \"last_req_id\": 1266,\n    \"cross_req_t\": 1658300116460,\n    \"cross_stopped\": false,\n    \"last_cross_t\": 1658300116464,\n    \"emergent\": false,\n    \"emergent_t\": 1658297128524,\n    \"unlock_t\": 1658299624165\n}', 70356, false, 'F1-RJ-01'), ('{\n    \"response\": {\"id\":1159,\"ts\":1658300116345,\"stop_id\":60195,\"stop_msg\":\"max_distance\"},\n    \"request\": {\n        \"id\": 1159,\n        \"data\": [60023,70047,60201,70237,60043,70048,60199,70013,60195,70247,60267,70246,60737,70223,60193,70224],\n        \"road\": 70004,\n        \"road_plans\": [70622,70722,70721,70487,70485,70592,70484,70822,70338,70339,70340,70341,70003,70004,70047,70237,70048,70013,70247,70246,70223,70224,70220,70219,70795,70796,70797,70801,70839,70259,70140,70141,70165],\n        \"stop_id\": 60195,\n        \"ts\": 1658300116357,\n        \"delay_ms\": -14.44,\n        \"stop\": true,\n        \"robot_id\": \"F1-RJ-49\",\n        \"result\": [\n            {\"id\":70004,\"d\":0,\"start\":60010,\"end\":60023,\"safe_stop\":false}\n            {\"id\":60023,\"d\":0.86,\"safe_stop\":false}\n            {\"id\":70047,\"d\":1.38,\"start\":60023,\"end\":60201,\"safe_stop\":false}\n            {\"id\":70237,\"d\":6.11,\"start\":60201,\"end\":60043,\"safe_stop\":false}\n            {\"id\":60043,\"d\":6.11,\"safe_stop\":false}\n            {\"id\":70048,\"d\":6.61,\"start\":60043,\"end\":60199,\"safe_stop\":false}\n            {\"id\":70013,\"d\":18.29,\"start\":60199,\"end\":60195}\n            {\"id\":60195,\"d\":18.29,\"stop\":true,\"stop_msg\":\"max_distance\"}\n            {\"id\":70247,\"d\":22.54,\"start\":60195,\"end\":60267,\"stop\":true}\n            {\"id\":60267,\"d\":22.54,\"stop\":true}\n            {\"id\":70246,\"d\":24.26,\"start\":60267,\"end\":60737,\"stop\":true}\n            {\"id\":60737,\"d\":24.26,\"stop\":true}\n            {\"id\":70223,\"d\":24.79,\"start\":60737,\"end\":60193,\"stop\":true}\n            {\"id\":70224,\"d\":32,\"start\":60193,\"end\":60738,\"stop\":true}\n        ]\n    },\n    \"id\": \"F1-RJ-49\",\n    \"speed\": 1.4299999999999977,\n    \"speed_angle\": -0.0015897062692502573,\n    \"speed_t\": 1658300116406,\n    \"low_speed\": false,\n    \"low_speed_t\": 1658300068830,\n    \"map_id\": \"map-dgkyxg-20200616-215354\",\n    \"raw_road\": 70004,\n    \"worker_id\": \"1\",\n    \"ts\": 1658300116406,\n    \"x\": -32.7798,\n    \"y\": -33.2562,\n    \"ping_ms\": 6,\n    \"road\": 70004,\n    \"obstacle\": false,\n    \"obstacle_t\": 1658298424911,\n    \"emergent\": false,\n    \"emergent_t\": 1658297263997,\n    \"road_t\": 1658300107170,\n    \"time_diff\": 118.30188713247102,\n    \"time_count\": 101,\n    \"last_req_id\": 1159,\n    \"cross_req_t\": 1658300116461,\n    \"cross_stopped\": false,\n    \"last_cross_t\": 1658300116464,\n    \"unlock_t\": 1658298141319\n}', 70004, false, 'F1-RJ-49'), ('{\n    \"response\": {\"id\":1147,\"ts\":1658300116362,\"stop_id\":60195,\"stop_msg\":\"max_distance\"},\n    \"request\": {\n        \"id\": 1147,\n        \"data\": [60726,70003,60010,70004,60023,70047,60201,70237,60043,70048,60199,70013,60195,70247,60267,70246,60737,70223,60193,70224],\n        \"road\": 70340,\n        \"road_plans\": [70624,70388,70715,70716,70620,70718,70719,70721,70487,70485,70592,70484,70822,70338,70339,70340,70341,70003,70004,70047,70237,70048,70013,70247,70246,70223,70224,70220,70219,70795,70796,70797,70801,70839,70259,70140,70141,70165],\n        \"stop_id\": 60195,\n        \"ts\": 1658300116330,\n        \"delay_ms\": 30.79,\n        \"stop\": true,\n        \"robot_id\": \"F1-RJ-35\",\n        \"result\": [\n            {\"id\":70340,\"d\":0,\"start\":60884,\"end\":60285,\"safe_stop\":false}\n            {\"id\":60285,\"d\":0.03,\"safe_stop\":false}\n            {\"id\":70341,\"d\":1.44,\"start\":60285,\"end\":60726,\"safe_stop\":false}\n            {\"id\":60726,\"d\":1.44,\"safe_stop\":false}\n            {\"id\":70003,\"d\":3.58,\"start\":60726,\"end\":60010}\n            {\"id\":70004,\"d\":6.08,\"start\":60010,\"end\":60023}\n            {\"id\":60023,\"d\":6.08}\n            {\"id\":70047,\"d\":6.59,\"start\":60023,\"end\":60201}\n            {\"id\":70237,\"d\":11.33,\"start\":60201,\"end\":60043}\n            {\"id\":60043,\"d\":11.33}\n            {\"id\":70048,\"d\":11.83,\"start\":60043,\"end\":60199}\n            {\"id\":70013,\"d\":23.51,\"start\":60199,\"end\":60195}\n            {\"id\":60195,\"d\":23.51,\"stop\":true,\"stop_msg\":\"max_distance\"}\n            {\"id\":70247,\"d\":27.76,\"start\":60195,\"end\":60267,\"stop\":true}\n            {\"id\":60267,\"d\":27.76,\"stop\":true}\n            {\"id\":70246,\"d\":29.48,\"start\":60267,\"end\":60737,\"stop\":true}\n            {\"id\":60737,\"d\":29.48,\"stop\":true}\n            {\"id\":70223,\"d\":30,\"start\":60737,\"end\":60193,\"stop\":true}\n            {\"id\":70224,\"d\":37.22,\"start\":60193,\"end\":60738,\"stop\":true}\n        ]\n    },\n    \"id\": \"F1-RJ-35\",\n    \"speed\": 0.5,\n    \"speed_angle\": 0.015152917955241901,\n    \"speed_t\": 1658300116294,\n    \"low_speed\": false,\n    \"low_speed_t\": 1658300072254,\n    \"map_id\": \"map-dgkyxg-20200616-215354\",\n    \"worker_id\": \"2\",\n    \"ts\": 1658300116395,\n    \"x\": -35.2219,\n    \"y\": -36.5816,\n    \"ping_ms\": 1,\n    \"road\": 70340,\n    \"road_t\": 1658300114452,\n    \"raw_road\": 70340,\n    \"emergent\": false,\n    \"emergent_t\": 1658297263968,\n    \"obstacle\": false,\n    \"obstacle_t\": 1658298424913,\n    \"time_diff\": 101.51130417785548,\n    \"time_count\": 101,\n    \"last_req_id\": 1147,\n    \"cross_req_t\": 1658300116462,\n    \"cross_stopped\": false,\n    \"last_cross_t\": 1658300116464,\n    \"unlock_t\": 1658298091850\n}', 70340, false, 'F1-RJ-35'), ('{\n    \"response\": {\"id\":1185,\"ts\":1658300116348,\"stop_id\":0},\n    \"request\": {\n        \"id\": 1185,\n        \"data\": [60750,70839,60790,70259,60788,70140,60140,70141,60084,70165],\n        \"road\": 70797,\n        \"road_plans\": [70628,70392,70488,70758,70759,70688,70692,70764,70819,70818,70817,70153,70154,70155,70156,70786,70241,70334,70333,70246,70223,70224,70220,70219,70795,70796,70797,70801,70839,70259,70140,70141,70165],\n        \"stop_id\": 60140,\n        \"ts\": 1658300116345,\n        \"delay_ms\": 1.94,\n        \"stop\": false,\n        \"robot_id\": \"F1-RJ-39\",\n        \"result\": [\n            {\"id\":70797,\"d\":0,\"start\":60745,\"end\":60746,\"safe_stop\":false}\n            {\"id\":60746,\"d\":0.4,\"safe_stop\":false}\n            {\"id\":70801,\"d\":6.29,\"start\":60746,\"end\":60750,\"safe_stop\":false}\n            {\"id\":60750,\"d\":6.29,\"safe_stop\":false}\n            {\"id\":70839,\"d\":9.47,\"start\":60750,\"end\":60790,\"safe_stop\":false}\n            {\"id\":60790,\"d\":9.47,\"safe_stop\":false}\n            {\"id\":70259,\"d\":11.37,\"start\":60790,\"end\":60788}\n            {\"id\":60788,\"d\":11.37}\n            {\"id\":70140,\"d\":13.38,\"start\":60788,\"end\":60140}\n            {\"id\":60140,\"d\":13.38}\n            {\"id\":70141,\"d\":14.21,\"start\":60140,\"end\":60084}\n            {\"id\":60084,\"d\":14.21}\n            {\"id\":70165,\"d\":45.31,\"start\":60084,\"end\":60476}\n        ]\n    },\n    \"id\": \"F1-RJ-39\",\n    \"speed\": 2.6,\n    \"speed_angle\": -0.0633716587396389,\n    \"speed_t\": 1658300110482,\n    \"low_speed\": false,\n    \"low_speed_t\": 1658300060868,\n    \"map_id\": \"map-dgkyxg-20200616-215354\",\n    \"raw_road\": 70797,\n    \"worker_id\": \"2\",\n    \"ts\": 1658300116398,\n    \"x\": -33.1982,\n    \"y\": 14.1494,\n    \"ping_ms\": 1,\n    \"road\": 70797,\n    \"obstacle\": false,\n    \"obstacle_t\": 1658298042278,\n    \"emergent\": false,\n    \"emergent_t\": "+random(1,1000000)+",\n    \"road_t\": 1658300107390,\n    \"time_diff\": 115.0759777561092,\n    \"time_count\": 101,\n    \"last_req_id\": 1185,\n    \"cross_req_t\": 1658300116462,\n    \"cross_stopped\": false,\n    \"last_cross_t\": 1658300116464,\n    \"unlock_t\": 1658297497370\n}', 70797, true, 'F1-RJ-39'), ('{\n    \"response\": {\"id\":1251,\"ts\":"+random(1,1000000)+",\"stop_id\":0},\n    \"request\": {\n        \"id\": 1251,\n        \"data\": [60750,70839,60790,70259,60788,70140,60140,70141,60084,70165],\n        \"road\": 70801,\n        \"road_plans\": [70623,70387,70717,70718,70719,70721,70487,70485,70592,70484,70822,70338,70339,70340,70341,70003,70004,70047,70237,70048,70013,70247,70246,70223,70224,70220,70219,70795,70796,70797,70801,70839,70259,70140,70141,70165],\n        \"stop_id\": 60140,\n        \"ts\": 1658300116353,\n        \"delay_ms\": -0.37,\n        \"stop\": false,\n        \"robot_id\": \"F1-RJ-46\",\n        \"result\": [\n            {\"id\":70801,\"d\":0,\"start\":60746,\"end\":60750,\"safe_stop\":false}\n            {\"id\":60750,\"d\":1.23,\"safe_stop\":false}\n            {\"id\":70839,\"d\":4.41,\"start\":60750,\"end\":60790,\"safe_stop\":false}\n            {\"id\":60790,\"d\":4.41,\"safe_stop\":false}\n            {\"id\":70259,\"d\":6.31,\"start\":60790,\"end\":60788,\"safe_stop\":false}\n            {\"id\":60788,\"d\":6.31,\"safe_stop\":false}\n            {\"id\":70140,\"d\":8.32,\"start\":60788,\"end\":60140,\"safe_stop\":false}\n            {\"id\":60140,\"d\":8.32,\"safe_stop\":false}\n            {\"id\":70141,\"d\":9.15,\"start\":60140,\"end\":60084,\"safe_stop\":false}\n            {\"id\":60084,\"d\":9.15,\"safe_stop\":false}\n            {\"id\":70165,\"d\":40.25,\"start\":60084,\"end\":60476}\n        ]\n    },\n    \"id\": \"F1-RJ-46\",\n    \"speed\": 2.6,\n    \"speed_angle\": 0,\n    \"speed_t\": 1658300099237,\n    \"low_speed\": false,\n    \"low_speed_t\": 1658300041001,\n    \"map_id\": \"map-dgkyxg-20200616-215354\",\n    \"worker_id\": \"2\",\n    \"ts\": 1658300116404,\n    \"x\": -33.2105,\n    \"y\": 18.285,\n    \"ping_ms\": 1,\n    \"road\": 70801,\n    \"road_t\": 1658300106292,\n    \"raw_road\": 70801,\n    \"obstacle\": false,\n    \"obstacle_t\": 1658298424911,\n    \"emergent\": false,\n    \"emergent_t\": 1658297263997,\n    \"time_diff\": 110.36198111885211,\n    \"time_count\": 101,\n    \"last_req_id\": 1251,\n    \"cross_req_t\": 1658300116463,\n    \"cross_stopped\": false,\n    \"last_cross_t\": 1658300116464,\n    \"unlock_t\": 1658297501716\n}', 70801, true, 'F1-RJ-46'), ('{\n    \"response\": {\"id\":1231,\"ts\":1658300116361,\"stop_id\":60750,\"stop_msg\":\"max_distance\"},\n    \"request\": {\n        \"id\": 1231,\n        \"data\": [60744,70796,60745,70797,60746,70801,60750,70839,60790,70259,60788,70140,60140,70141,60084,70165],\n        \"road\": 70795,\n        \"road_plans\": [70624,70388,70715,70716,70620,70718,70719,70721,70487,70485,70592,70484,70822,70338,70339,70340,70341,70003,70004,70047,70237,70048,70013,70247,70246,70223,70224,70220,70219,70795,70796,70797,70801,70839,70259,70140,70141,70165],\n        \"stop_id\": 60750,\n        \"ts\": 1658300116353,\n        \"delay_ms\": 7.49,\n        \"stop\": true,\n        \"robot_id\": \"F1-RJ-47\",\n        \"result\": [\n            {\"id\":70795,\"d\":0,\"start\":60743,\"end\":60744,\"safe_stop\":false}\n            {\"id\":70796,\"d\":0,\"start\":60744,\"end\":60745,\"safe_stop\":false}\n            {\"id\":60745,\"d\":8.02,\"safe_stop\":false}\n            {\"id\":70797,\"d\":11.3,\"start\":60745,\"end\":60746}\n            {\"id\":60746,\"d\":11.3}\n            {\"id\":70801,\"d\":17.19,\"start\":60746,\"end\":60750}\n            {\"id\":60750,\"d\":17.19,\"stop\":true,\"stop_msg\":\"max_distance\"}\n            {\"id\":70839,\"d\":20.37,\"start\":60750,\"end\":60790,\"stop\":true}\n            {\"id\":60790,\"d\":20.37,\"stop\":true}\n            {\"id\":70259,\"d\":22.27,\"start\":60790,\"end\":60788,\"stop\":true}\n            {\"id\":60788,\"d\":22.27,\"stop\":true}\n            {\"id\":70140,\"d\":24.29,\"start\":60788,\"end\":60140,\"stop\":true}\n            {\"id\":60140,\"d\":24.29,\"stop\":true}\n            {\"id\":70141,\"d\":25.12,\"start\":60140,\"end\":60084,\"stop\":true}\n            {\"id\":60084,\"d\":25.12,\"stop\":true}\n            {\"id\":70165,\"d\":56.22,\"start\":60084,\"end\":60476,\"stop\":true}\n        ]\n    },\n    \"id\": \"F1-RJ-47\",\n    \"speed\": 2.6,\n    \"speed_angle\": 0.026180185602467265,\n    \"speed_t\": 1658300105527,\n    \"low_speed\": false,\n    \"low_speed_t\": 1658300047179,\n    \"map_id\": \"map-dgkyxg-20200616-215354\",\n    \"raw_road\": 70795,\n    \"worker_id\": \"2\",\n    \"ts\": 1658300116405,\n    \"x\": -33.1247,\n    \"y\": 2.4419,\n    \"ping_ms\": 1,\n    \"road\": 70795,\n    \"obstacle\": false,\n    \"obstacle_t\": 1658298424912,\n    \"emergent\": false,\n    \"emergent_t\": 1658297263998,\n    \"road_t\": 1658300036937,\n    \"time_diff\": 102.58711838291198,\n    \"time_count\": 101,\n    \"last_req_id\": 1231,\n    \"cross_req_t\": 1658300116463,\n    \"cross_stopped\": false,\n    \"last_cross_t\": "+random(1,1000000)+",\n    \"unlock_t\": 1658298023240\n}', "+random(1,1000000)+", false, '"+id+"')")
            .then(res => {lastCrossID = res[0].insertId;})
            .catch();
    }
}, 300);

setInterval(() => {
    if (!lastCrossID) return;

    db('cross_history')
        .where('id',random(1,lastCrossID))
        .delete()
        .then()
        .catch();
}, 50);

setInterval(() => {
    if (!lastMoveID) return;

    db('move_history')
        .where('id',random(1,lastMoveID))
        .delete()
        .then()
        .catch();
}, 50);*/

setInterval(async () => {
    await db.raw('update robots set `status`=2 where name like \'%KY%\' ');

    let robots = await db('robots')
        .where('status', 2)
        .select('id');

    let missions = await db('missions')
        .orderBy('id', 'desc')
        .limit(100)
        .select('id','robot_id');

    for (let robot of robots) {
        let result;

        for (let mission of missions) {
            if (mission.robot_id === robot.id) {
                result = mission;
                break;
            }
        }

        if (!result) {
            await db('robots')
                .where('id', robot.id)
                .where('status', 2)
                .update('status', 1);
        }
    }

}, 100);

function random(lower, upper) {
    return Math.floor(Math.random() * (upper - lower)) + lower;
}

process.on('uncaughtException', function(err) {
    console.error('Error caught in uncaughtException event:', err.message);
});
