environment.init({
    map_id: 'map-FSSX-20221201-101024',
    rcs_http_server: 'http://127.0.0.1',
    rcs_robot_server: 'ws://127.0.0.1:3000',
    mqtt_broker: 'mqtt://10.10.12.56:1883',
    rcs_token: 'QisQ57dsTWX7rfsYSR2Mem2PPbQXe5cG5NApWpbJHbhXfERmWQDRPJti4a2HkfPTHx72HTXyjtC6bPmkkJmx7tsZsrCjxnHcG2stdJHj46hxfnzYBDHtba24E6Q3CRf8',
    customer_id: 'ARK'
});

environment.on('ready', async () => {
    // await environment.new_rect('test',1,1, 84.382,-96.40,0.0134045,-0.99991)

    const robot1 = await environment.robot('F1-Test-01');
    robot1.location.set(71.475,-96.400,0,1);
    robot1.task.pda_push('A026');

    const robot2 = await environment.robot('F1-Test-02');
    robot2.location.set(76.793,-96.410,0.0139662,0.999902);
    robot2.move.to(83.174,-96.400,0.0134045,-0.99991);

    const robot3 = await environment.robot('F1-Test-03');
    robot3.location.set(84.382,-96.40,0.0134045,-0.99991);
});
