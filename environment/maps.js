const fetch = require('node-fetch').default;

async function get_map(config) {
    let {rcs_http_server, rcs_token, map_id} = config;

    for (let i = 0; i < 100; i++) {
        try {
            let res = await fetch(rcs_http_server + '/v1/maps', {
                method: 'POST',
                body: JSON.stringify({id: map_id, token: rcs_token}),
            });

            let msg = await res.json();
            if (!msg.data || !msg.data.length) throw new Error("maps.get_map(): 获取地图失败 " + msg.error);

            let map;

            for (let _map of msg.data) {
                if (_map.id === config.map_id) {
                    map = _map;
                }
            }

            if (!map) throw new Error("maps.get_map(): 地图不存在 " + config.map_id);

            // marks
            map.marks_id = [];

            res = await fetch(config.rcs_http_server + '/v1/lane_marks', {
                method: 'POST',
                body: JSON.stringify({map_id: map_id, token: rcs_token}),
            });
            msg = await res.json();
            map.marks = {};

            for (let mark of msg.data || []) {
                map.marks[mark.id] = mark;
                map.marks_id.push(mark.id);
            }

            // roads
            res = await fetch(config.rcs_http_server + '/v1/roads', {
                method: 'POST',
                body: JSON.stringify({token: config.rcs_token}),
            });
            msg = await res.json();

            map.roads = {};
            map.roads_id = [];

            for (let roads of msg.data) {
                if (roads.map_id === map.id) {
                    for (let r of roads.lanes) {
                        if (r.map_id !== map.id) continue;
                        map.roads_id.push(r.id);
                        map.roads[r.id] = r;
                    }
                    break;
                }
            }

            log.info('map:', map.id);

            exports.cache = map;
            return map;
        } catch (e) {
            log.error(e);
            await utils.sleep(1000);
        }
    }

}

exports.get_map = get_map;
