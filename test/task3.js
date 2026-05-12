environment.init({
    map_id: 'map-hzky2-20200416-223040',
    rcs_http_server: 'http://127.0.0.1',
    rcs_robot_server: 'ws://127.0.0.1:3000',
    mqtt_broker: 'mqtt://10.10.12.56:1883',
    rcs_token: 'rCzMwhPGS7K3WTfEPDDbM5dn8FNZ2mmfFDBpNKYQ8STM2He2JZFt3JQ3PSH5NkSREPt6dzGNwbeGxfs2ExWfp4PD5c2BCMN6dnF7azHWk3R2HTjehQkrsWNC4ix2d3dn',
    customer_id: 'TEST'
});

environment.on('ready', async () => {
    const robot1 = await environment.robot('F1-Test-01');
    await robot1.location.set(48.873, 19.600, 0.707107, -0.707107);

    const robot4 = await environment.robot('F1-Test-02');
    await robot4.location.set(48.873, 16.187, 0.707107, -0.707107);
    // robot4.move.to(27.553, 5.033, 1, 6.12323e-17);
});
