// require('../lib');
environment.init({
    map_id: 'map-hcyj-3',
    // rcs_http_server: 'http://192.168.110.241',
    // rcs_robot_server: 'ws://192.168.110.241:3000',
    rcs_http_server: 'http://127.0.0.1',
    rcs_robot_server: 'ws://127.0.0.1:3000',
    mqtt_broker: 'mqtt://10.10.12.56:1883',
    // rcs_token: 'JK482jnfs33MkNDspnRX6kxcs44bdjeh6xmcH5n63wJw85pwXRhmi8BGeR5iHTNJ8WbNG2aWhG2Khnbx6yzjepbAD3DRkGNxXnWszrjN8iW7eYYF5nHAXWA5bt2k5CzA',
    rcs_token: 'j8W2eyRXYj5AC4QXf6p5NcJMAZczd2syHeypsBzGZJSjrJQnM5kp8pGswjYeRE6MmAtiGMhzneYkJ7zedrT227CCGdKWAeGw2bkpsB2QARdxyi3eEmex642ydiny8fW7',
    customer_id: 'TEST'
});

environment.on('ready', async () => {
    const robot1 = await environment.robot('F1-MY-03');
    robot1.location.set(-1.135, -71.017, 0.0217478, -0.999763);
    robot1.error_auto.set('JA001');
    // robot1.error_pad.set({ code: 'JA001', name: '张三' });
    // const robot2 = await environment.robot('F1-MY-04');
    // robot2.location.set(2.353, -71.110, 0.00484605, 0.999988);

    // const robot2 = await environment.robot('F1-Test-02');
    // robot2.location.set(-17.952, -33.216, 0, 1);

    // const robot3 = await environment.robot('F1-Test-03');
    // robot3.location.set(-13.711, -33.290, 0.00904866, -0.999959);

    // robot1.move.to(-14.426, -40.050, 0.732393, -0.680882);
    // robot2.move.to(-9.616, -23.328, 0.682471, 0.730913);
    // robot3.move.to(-29.632, -30.925, 0.999958, 0.00918251);
});
