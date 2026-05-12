exports.distance = distance;

function distance (p1, p2) {
    const dx = Math.abs(p2.x - p1.x);
    const dy = Math.abs(p2.y - p1.y);
    return Math.sqrt(Math.pow(dx, 2) + Math.pow(dy, 2));
}

exports.road_plan_length = road_plan_length;

function road_plan_length (map, start_id, end_id) {
    try {
        if (!map.map_data) init_roads(map);
        const roads = dijkstra.find_path(map.map_data, '' + start_id, '' + end_id).map(r => parseInt(r));
        let length = 0;

        for (const road of roads) {
            for (const id of map.roads_id || []) {
                if (id !== road) continue;
                length += map.roads[id].length;
            }
        }

        return length;
    } catch (e) {
        // console.error(e);
    }
    return 1000;
}

exports.road_rect = road_rect;
function road_rect (x1, y1, x2, y2, h, b) {
    const d = (x2 < x1 && y2 < y1) || (x2 > x1 && y2 < y1) ||
        (x2 === x1 && y2 < y1) || (x2 < x1 && y2 === y1);
    const p1 = rect_pos(x1, y1, x2, y2, h / 2 + b);
    const p2 = rect_pos(x1, y1, x2, y2, -(h / 2 + b));
    const p3 = rect_pos(p1[0].x, p1[0].y, p2[0].x, p2[0].y, d ? -b : b);
    const p4 = rect_pos(p1[1].x, p1[1].y, p2[1].x, p2[1].y, d ? b : -b);
    return [
        p3[1],
        p4[1],
        p4[0],
        p3[0]
    ];
}

function rect_pos (x1, y1, x2, y2, h) {
    const alpha = Math.atan((y2 - y1) / (x2 - x1));
    const x3 = x2 - (h * Math.sin(alpha));
    const y3 = y2 + (h * Math.cos(alpha));
    const x4 = x1 - (h * Math.sin(alpha));
    const y4 = y1 + (h * Math.cos(alpha));
    return [{ x: x3, y: y3 }, { x: x4, y: y4 }];
}

exports.collision = rayCasting;

function rayCasting (p, poly) {
    const px = p.x;
    const py = p.y;
    let flag = false;
    for (let i = 0, l = poly.length, j = l - 1; i < l; j = i, i++) {
        const sx = poly[i].x;
        const sy = poly[i].y;
        const tx = poly[j].x;
        const ty = poly[j].y;
        if ((sx === px && sy === py) || (tx === px && ty === py)) {
            return true;
        }
        if ((sy < py && ty >= py) || (sy >= py && ty < py)) {
            const x = sx + (py - sy) * (tx - sx) / (ty - sy);
            if (x === px) {
                return true;
            }
            if (x > px) {
                flag = !flag;
            }
        }
    }
    return flag;
}

exports.rayCasting = function (p, road, h = 0.3, b = 2) {
    const rect = road_rect(
        road.start.x, road.start.y,
        road.end.x, road.end.y,
        h, b);

    if (rayCasting(p, rect)) return true;
};

exports.in_road = function (map, p, road_id, b = 0.2) {
    const road = map.roads[road_id];

    const start = map.marks[road.startPos];
    const end = map.marks[road.endPos];

    if (distance(p, start) > 20 && distance(p, end) > 20) {
        return false;
    }

    if (road.type === 1) {
        for (const pose of road.dataPath) {
            if (distance(p, pose) < 0.2 + b) {
                return true;
            }
        }
    } else {
        const rect = road_rect(
            start.x, start.y,
            end.x, end.y,
            0.4, b);

        if (rayCasting(p, rect)) return true;
    }

    return false;
};

exports.init_roads = init_roads;
function init_roads (map) {
    const map_roads = [];
    for (const road_id of Object.keys(map.roads)) {
        const road = map.roads[road_id];
        const r = { id: road.id, start: road.startPos, end: road.endPos, direction: road.direction, length: road.length };
        if (r.direction === 2) {
            const p = r.end;
            r.end = r.start;
            r.start = p;
            r.direction = 1;
        }
        map_roads.push(r);
    }

    for (const r of map_roads) {
        const data = {};

        for (const r1 of map_roads) {
            if (r === r1) continue;
            const r2 = is_next_road(r, r1);
            if (r2) data[r2.id] = r2.length;
        }

        if (!map.map_data) map.map_data = {};
        map.map_data['' + r.id] = data;
    }
}

function is_next_road (r1, r2) {
    if ((r1.direction === 1 && r2.direction === 1 && r1.end === r2.start) ||
        (r1.direction === 1 && r2.direction === 0 && (r2.start === r1.end || r2.end === r1.end)) ||
        (r1.direction === 0 && r2.direction === 1 && (r2.start === r1.start || r2.start === r1.end)) ||
        (r1.direction === 0 && r2.direction === 0 && (r2.start === r1.start || r2.start === r1.end || r2.end === r1.start || r2.end === r1.end))) {
        const r = Object.assign({}, r2);

        if (r.end === r1.end || r.end === r1.start) {
            const m = r.start;
            r.start = r.end;
            r.end = m;
        }

        return r;
    }
}

const dijkstra = require('./dijkstra');
const util = require('util');

exports.get_by_road_id = get_by_road_id;

function get_by_road_id (map, start, end) {
    if (!map.map_data) init_roads(map);
    return dijkstra.find_path(map.map_data, '' + start, '' + end).map(r => parseInt(r));
}

exports.mark_to_road = mark_to_road;

function mark_to_road (map, p, b = 0.1, roads) {
    for (const road_id of map.roads_id) {
        const road = map.roads[road_id];

        if (roads && !roads.includes(road.id)) continue;

        if (!road.startPos || !road.endPos) continue;

        const start = map.marks[road.startPos];
        const end = map.marks[road.endPos];

        if (distance(p, start) > 20 && distance(p, end) > 20) {
            continue;
        }

        if (!road.dataPath) {
            const rect = road_rect(
                start.x, start.y,
                end.x, end.y,
                0.4, b);

            if (rayCasting(p, rect)) return road;
        }
    }

    for (const road_id of map.roads_id) {
        const road = map.roads[road_id];

        if (roads && !roads.includes(road.id)) continue;

        if (!road.startPos || !road.endPos) continue;

        const start = map.marks[road.startPos];
        const end = map.marks[road.endPos];

        if (distance(p, start) > 20 && distance(p, end) > 20) {
            continue;
        }

        if (road.dataPath) {
            if (!road._dataPath) {
                road._dataPath = JSON.parse(road.dataPath);
            }

            for (const pose of road._dataPath) {
                if (distance(p, pose) < 0.2 + b) {
                    return road;
                }
            }
        }
    }
}
exports.mark_to_roads = mark_to_roads;

function mark_to_roads (map, p, b = 0.1, roads) {
    const result = [];

    for (const road_id of map.roads_id) {
        const road = map.roads[road_id];

        if (roads && !roads.includes(road.id)) continue;
        if (!road.startPos || !road.endPos) continue;

        const start = map.marks[road.startPos];
        const end = map.marks[road.endPos];

        if (distance(p, start) > 20 && distance(p, end) > 20) {
            continue;
        }

        if (!road.dataPath) {
            const rect = road_rect(
                start.x, start.y,
                end.x, end.y,
                0.2, 0);

            if (rayCasting(p, rect)) {
                result.push(road);
            }
        } else {
            if (!road._dataPath) {
                road._dataPath = JSON.parse(road.dataPath);
            }

            for (let i = 0; i < road._dataPath.length; i++) {
                if (i === 0) continue;

                if (distance(p, road._dataPath[i]) + distance(p, road._dataPath[i - 1]) < 0.4) {
                    result.push(road);
                }
            }
        }
    }
    if (result.length) return result;

    for (const road_id of map.roads_id) {
        const road = map.roads[road_id];

        if (roads && !roads.includes(road.id)) continue;
        if (!road.startPos || !road.endPos) continue;
        if (result.includes(road.id)) continue;

        const start = map.marks[road.startPos];
        const end = map.marks[road.endPos];

        if (distance(p, start) > 20 && distance(p, end) > 20) {
            continue;
        }

        if (road.dataPath) {
            if (!road._dataPath) {
                road._dataPath = JSON.parse(road.dataPath);
            }

            for (const pose of road._dataPath) {
                if (distance(p, pose) < 0.2 + b) {
                    result.push(road);
                    break;
                }
            }
        } else {
            const rect = road_rect(
                start.x, start.y,
                end.x, end.y,
                0.4, b);

            if (rayCasting(p, rect)) {
                result.push(road);
            }
        }
    }

    return result;
}

exports.random_num = random_num;

function random_num (minNum, maxNum) {
    return parseInt(Math.random() * (maxNum - minNum + 1) + minNum, 10);
}

exports.random_choice = random_choice;

function random_choice (arr) {
    return arr[random_num(0, arr.length - 1)];
}

exports.select_start_end_pos = select_start_end_pos;
function select_start_end_pos (map, p1, p2) {
    const starts = mark_to_roads(map, p1, 0.5);
    const ends = mark_to_roads(map, p2, 0.2);

    const results = [];

    for (const start of starts) {
        for (const end of ends) {
            results.push({
                start, end, length: road_plan_length(map, start.id, end.id)
            });
        }
    }

    results.sort((a, b) => a.length - b.length);
    if (!results.length) return null;

    const start = results[0].start;
    const end = results[0].end;

    return { start, end };
}

exports.get_road_plan_pose = get_road_plan_pose;
function get_road_plan_pose (map, p1, p2) {
    const rest = select_start_end_pos(map, p1, p2);
    if (!rest) return;

    const { start, end } = rest;

    // 尝试规划路径
    let road_plans = [];
    try {
        road_plans = get_by_road_id(map, start.id, end.id);
    } catch (e) {
        return null;
    }

    return get_pose(map, road_plans, start, p1, p2);
}

exports.get_pose = get_pose;

function get_pose (map, road_plans, start, p1, p2) {
    const pose = [
        {
            id: start.id,
            type: start.type,
            x: p1.x,
            y: p1.y,
            z: p1.z || 0,
            w: p1.w || 0
        }
    ];

    for (let i = 0; i < road_plans.length; i++) {
        const road = map.roads[road_plans[i]];
        let startPos = map.marks[road.startPos];
        let endPos = map.marks[road.endPos];

        // 翻转起终点
        let need_reverse = false;
        const next_road = map.roads[road_plans[i + 1]];
        const last_road = map.roads[road_plans[i - 1]];

        if (road_plans.length > 1 && ((i === 0 && (road.startPos === next_road.startPos || road.startPos === next_road.endPos)) ||
            (i !== 0 && (road.endPos === last_road.startPos || road.endPos === last_road.endPos)))) {
            need_reverse = true;
        }

        if (need_reverse) {
            const p = startPos;
            startPos = endPos;
            endPos = p;
        }

        // 加入弯道坐标角度
        if (road.type !== 0 && road.dataPath) {
            const dataPath = JSON.parse(road.dataPath);

            pose.push({
                id: road.id,
                type: 1,
                x: endPos.x,
                y: endPos.y,
                dataPath
            });
        }

        // 加入直道结束点坐标角度
        if (i === road_plans.length - 1) {
            pose.push({
                id: road.id,
                type: 0,
                x: p2.x,
                y: p2.y,
                z: p2.z,
                w: p2.w,
                start: startPos.id,
                end: endPos.id
            });
        } else if (road.id === start.id) {
            pose.push({
                id: road.id,
                type: 0,
                x: endPos.x,
                y: endPos.y
            });
        } else {
            pose.push({
                id: road.id,
                type: 0,
                x: endPos.x,
                y: endPos.y,
                start: startPos.id,
                end: endPos.id
            });
        }
    }

    return { road_plans, pose };
}

function next_pose (dist_x, dist_y, pose, max_len) {
    let distance = 0;

    for (let i = 0; i < pose.length; i++) {
        const d = exports.distance({ x: dist_x, y: dist_y }, pose[i]);

        if (pose[i].dataPath && pose[i].dataPath.length) {
            for (const p of pose[i].dataPath) {
                const d = exports.distance({ x: dist_x, y: dist_y }, p);
                if (distance + d > max_len) break;

                dist_x = p.x;
                dist_y = p.y;
                distance += d;
            }
        }
        else if (distance + d > max_len) {
            const h = max_len - distance;
            const a = Math.atan2(pose[i].y - dist_y, pose[i].x - dist_x);

            dist_x = dist_x + h * Math.sin(-a + Math.PI / 2);
            dist_y = dist_y + h * Math.cos(-a + Math.PI / 2);
            break;
        } else if (distance + d < max_len) {
            dist_x = pose[i].x;
            dist_y = pose[i].y;
            distance += d;
        }

        if (distance > max_len) {
            break;
        }
    }

    return { x: dist_x, y: dist_y };
}

function angle_diff (a1, a2) {
    if (Math.abs(a1 - a2) > Math.PI) a2 += 2 * Math.PI * (a2 < 0 ? 1 : -1);
    let angle = (a1 - a2) * 2;
    if (Math.abs(angle) < 0.001) angle = 0;
    return angle;
}

exports.pose_to_angle = pose_to_angle;
function pose_to_angle (p1, p2, back_mode = false) {
    // if (p1.x===p2.x && p1.y===p2.y) return 0;

    // 目标角度计算
    let a1 = Math.atan2(p2.y - p1.y, p2.x - p1.x);

    // 后退时颠倒目标角度
    if (back_mode) a1 -= Math.PI;

    // 设置角度到正负PI之间
    if (a1 < -Math.PI) a1 = (Math.PI + a1) + Math.PI;
    if (a1 > Math.PI) a1 = (a1 - Math.PI * 2);

    return a1;
}

exports.move_to_pose = move_to_pose;

function move_to_pose (robot, pose, opts) {
    const {
        MinPoseDistance,
        MaxEndDistance,
        MaxEndSpeed,
        MaxTurnSpeed,
        MaxSpeed,
        MaxAngle,
        back_mode
    } = opts;

    if (!pose || !pose.length) return false;

    // 目标直线速度和角速度
    let linear = 0; let angle = 0;

    // 删除距离不足的点位
    for (let i = 0; i < pose.length - 1; i++) {
        const d = exports.distance(robot, pose[i]);

        if (d > 2) {
            break;
        } else if (d < MinPoseDistance) {
            for (let z = i; z >= 0; z--) {
                pose[z] = null;
            }
        }
    }
    pose = pose.filter(i => i);

    // 删除距离不足的弯道
    if (pose[0].type === 1) {
        for (let i = 0; i < pose[0].dataPath.length; i++) {
            const d = exports.distance(robot, pose[0].dataPath[i]);

            if (d > 3) {
                break;
            } else if (d < MinPoseDistance) {
                for (let z = i; z >= 0; z--) {
                    pose[0].dataPath[z] = null;
                }
            }
        }

        pose[0].dataPath = pose[0].dataPath.filter(i => i);
    }

    if (!pose.length) return false;

    // 寻找下个移动坐标
    const p = next_pose(robot.x, robot.y, pose, 0.5);
    // 车辆计算和下一个坐标的角度
    let a1 = pose_to_angle(robot, p, back_mode);

    // 当前车辆角度计算
    let { z, w } = robot;
    const a2 = Math.atan2(2 * z * w, w * w - z * z);

    // 计算角度差
    angle = angle_diff(a1, a2);
    angle = angle > MaxAngle ? MaxAngle : angle;

    // 是否需要转弯
    const p3 = next_pose(robot.x, robot.y, pose, 5);
    const a3 = pose_to_angle(robot, p3, back_mode);
    const is_turn = Math.max(Math.abs(angle_diff(a3, a2)), Math.abs(angle)) > Math.PI / 180 * 30;

    // 判断初始速度
    linear = is_turn ? MaxTurnSpeed : MaxSpeed;

    // 大弯道强制减速
    if (Math.abs(angle_diff(a3, a2)) > Math.PI / 2 || Math.abs(angle) > Math.PI / 2) {
        linear = Math.min(back_mode ? 0.1 : 0.3, linear);
    }

    if (Math.abs(angle_diff(a3, a2)) > Math.PI) {
        angle = angle_diff(a1, a2);
        angle = Math.abs(angle) > MaxAngle ? (MaxAngle * (angle > 0 ? 1 : -1)) : angle;
    }

    // 末端模式
    const last_pose = pose[pose.length - 1];
    const d = exports.distance(robot, last_pose);

    if (d < MaxEndDistance) {
        // 改变末端直线速度
        linear = Math.min(MaxEndSpeed, linear);
        if (d < 0.2) linear = Math.min(0.03, linear);

        // 改变末端角速度
        if (d < 0.5 && !back_mode) {
            z = last_pose.z;
            w = last_pose.w;
            a1 = Math.atan2(2 * z * w, w * w - z * z);
            angle = Math.min(Math.PI / 4, angle_diff(a1, a2));
        }

        const min_distance = back_mode ? 0.3 : 0.1;
        if (d < min_distance || (d < 0.5 && d > last_pose.end_d)) last_pose.linear_end = true;
        if (Math.abs(angle) < 0.01) last_pose.angle_end = true;

        if (last_pose.linear_end) linear = 0;
        if (last_pose.angle_end) angle = 0;

        // 完成导航移动
        if (last_pose.linear_end && last_pose.angle_end) {
            return null;
        }

        // 记录最后一次末端距离
        last_pose.end_d = d;
    }

    // 后退模式为负速度
    if (back_mode) linear = -linear;

    return { linear, angle, pose };
}

exports.random_position = random_position;
function random_position (environment, excludes = []) {
    const positions = environment.map._positions || [];

    if (!positions.length) {
        for (const id of environment.map.marks_id) {
            const m1 = environment.map.marks[id];
            if (!m1.name || m1.name === '发车点') continue;

            for (const id1 of environment.map.marks_id) {
                const m2 = environment.map.marks[id1];
                if (m1 === m2 || !m2.name) continue;

                if (m1.name !== m2.name.replace('-前置点', '').replace('前置点', '')) continue;
                if (excludes.includes(m1.name) || distance(m1, m2) < 5) continue;

                positions.push(m1.name);
            }
        }
    }

    environment.map._positions = positions;
    return positions[random_num(0, positions.length - 1)];
}

exports.random_mark = random_mark;
function random_mark (environment) {
    const marks = environment.map._marks || [];

    if (!marks.length) {
        for (const id of environment.map.marks_id) {
            const m1 = environment.map.marks[id];

            if (!m1.name) {
                marks.push(m1);
            }
        }
    }

    environment.map._marks = marks;
    return marks[random_num(0, marks.length - 1)];
}

// 获取一定的角度和长度内的道路
exports.get_k_road = function get_k_road (map, road_id, start_id, d, max_k) {
    const last_road = map.roads[road_id];
    const last_start = map.marks[start_id];
    const last_end = map.marks[last_road.startPos === start_id ? last_road.endPos : last_road.startPos];
    const last_k = Math.atan2((last_start.y - last_end.y), (last_end.x - last_start.x)) * (180 / Math.PI);

    d -= last_road.length;
    if (d <= 0) return;

    let roads = [];
    for (const road_id of Object.keys(map.roads)) {
        const r = map.roads[road_id];
        if (r.id === last_road.id || (r.startPos !== last_end.id && r.endPos !== last_end.id)) continue;

        const start = map.marks[r.startPos === last_end.id ? r.startPos : r.endPos];
        const end = map.marks[r.startPos !== last_end.id ? r.startPos : r.endPos];
        const k = Math.atan2((start.y - end.y), (end.x - start.x)) * (180 / Math.PI);

        if (Math.abs(k - last_k) < max_k) {
            roads.push({ id: start.id, road_id: r.id, k });
        }
    }

    roads = roads.sort((a, b) => a.k - b.k);
    if (!roads.length) return;

    let results = [roads[0]];

    const next_roads = get_k_road(map, roads[0].road_id, roads[0].id, d, max_k);
    if (next_roads && next_roads.length) {
        results = results.concat(...next_roads);
    }

    return results;
};

exports.sleep = util.promisify(setTimeout);
