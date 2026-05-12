environment.init({
    map_id: 'map-russia-kuweiguanli',
    rcs_http_server: 'http://10.10.12.10',
    rcs_robot_server: 'ws://10.10.12.10:3000',
    mqtt_broker: 'mqtt://10.10.12.56:1883',
    rcs_token: 'j8W2eyRXYj5AC4QXf6p5NcJMAZczd2syHeypsBzGZJSjrJQnM5kp8pGswjYeRE6MmAtiGMhzneYkJ7zedrT227CCGdKWAeGw2bkpsB2QARdxyi3eEmex642ydiny8fW7',
    customer_id: 'ARK2',
    random_disconnect: {
        min: 20,
        max: 120
    }
});
environment.on('ready', async () => {
    const robot1 = await environment.robot('PDA-Test-01');
    // robot1.location.set(-110.618, -22.479, 0.999938, -0.0111091);
    // robot1.move.to(-107.596, -19.941, 0.000610515, -1);

    robot1.location.set(3.978,34.840,0.709444,0.704761);
    // const robot2 = await environment.robot('F1-Test-02')
    // robot2.location.set(0.181,33.823,0.000,1.000);
    // robot1.task.pda_push([675937,601201], '返回点');
    // robot2.task.pda_push([675937,601201], '返回点');
    // robot1.move.to(28.750, -15.850, 0.000639045, -1);
});
