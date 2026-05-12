// require('../lib');
environment.init({
    map_id: 'map-FSSX-20221201-101024',
    // rcs_http_server: 'http://192.168.9.240',
    // rcs_robot_server: 'ws://192.168.9.240:3000',
    rcs_http_server: 'http://127.0.0.1',
    rcs_robot_server: 'ws://127.0.0.1:3000',
    mqtt_broker: 'mqtt://10.10.12.56:1883',
    // rcs_token: 'Gxay7TFafHy2MdQjWQKh6iZGQRa3KdWi8fj6wSeTNjECmyRQxMJ7dJhPxzJP7AzmnNidk5GDP2aaFeGzGPkiFECsnrMCmwrGxPtJx72bGAc6mZH2MAmk6t4RfG7ZWhkk',
    rcs_token: 'j8W2eyRXYj5AC4QXf6p5NcJMAZczd2syHeypsBzGZJSjrJQnM5kp8pGswjYeRE6MmAtiGMhzneYkJ7zedrT227CCGdKWAeGw2bkpsB2QARdxyi3eEmex642ydiny8fW7',
    customer_id: 'TEST'
});

environment.on('ready', async () => {
    const robot1 = await environment.robot('F1-MY-01');
    robot1.location.set(53.404, -63.210, 1, 6.12323e-17);

    const robot2 = await environment.robot('F1-MY-02');
    robot2.location.set(53.464, -61.964, 0.999918, -0.0128174);

    const robot3 = await environment.robot('F1-MY-03');
    robot3.location.set(53.524, -59.396, 1, 6.12323e-17);

    const robot4 = await environment.robot('F1-MY-04');
    robot4.location.set(53.460, -58.012, 1, 6.12323e-17);

    const robot5 = await environment.robot('F1-MY-05');
    robot5.location.set(51.025, -42.226, 1, 3.47002e-14);

    const robot6 = await environment.robot('F1-MY-06');
    robot6.location.set(50.950, -41.050, 0.999333, 0.0365122);

    const robot7 = await environment.robot('F1-MY-07');
    robot7.location.set(51.437, -38.363, 0.999364, 0.0356462);

    const robot8 = await environment.robot('F1-MY-08');
    robot8.location.set(51.363, -37.166, 0.999481, -0.0322078);

    // robot1.move.to(-14.426, -40.050, 0.732393, -0.680882);
    // robot2.move.to(-9.616, -23.328, 0.682471, 0.730913);
    // robot3.move.to(-29.632, -30.925, 0.999958, 0.00918251);
});
