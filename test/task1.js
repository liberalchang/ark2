environment.init({
    map_id: 'map-hefei',
    rcs_http_server: 'http://127.0.0.1',
    rcs_robot_server: 'ws://127.0.0.1:3000',
    mqtt_broker: 'mqtt://10.10.12.56:1883',
    rcs_token: 'rCzMwhPGS7K3WTfEPDDbM5dn8FNZ2mmfFDBpNKYQ8STM2He2JZFt3JQ3PSH5NkSREPt6dzGNwbeGxfs2ExWfp4PD5c2BCMN6dnF7azHWk3R2HTjehQkrsWNC4ix2d3dn',
    customer_id: 'ARK'
});

environment.on('ready', async () => {
    const robot1 = await environment.robot('F1-Test-01');
    // robot1.location.set(-110.618, -22.479, 0.999938, -0.0111091);
    // robot1.move.to(-107.596, -19.941, 0.000610515, -1);

    robot1.location.set(9.560, -14.344, -0.708391, 0.70582);
    robot1.move.to(28.750, -15.850, 0.000639045, -1);
});
