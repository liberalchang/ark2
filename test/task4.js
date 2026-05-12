environment.init({
    map_id: 'map-hcyj-3',
    rcs_http_server: 'http://127.0.0.1',
    rcs_robot_server: 'ws://127.0.0.1:3000',
    mqtt_broker: 'mqtt://10.10.12.56:1883',
    rcs_token: 'WSd4WH8BKwfKdmBz6CH3mpCxMXr8Y57F5eb2iTaJHckJ7nk3ceP6sfwifTPXGCYBnXQPsYimEBtbsmfkmPJa6Qb3tzewAjGJA5KmFZEz5yNK4hXmXWHs2kAJSRnKkRSD',
    customer_id: 'ARK'
});

environment.on('ready', async () => {
    const robot1 = await environment.robot('F1-Test-01');
    robot1.location.set(-0.295, -66.060, 0.00912042, 0.999958);
    robot1.move.to(5.077, -61.773, 0.716433, 0.697656);

    const robot2 = await environment.robot('F1-Test-02');
    robot2.location.set(1.509, -69.229, 0.00111287, 0.999999);
    setTimeout(() => { robot2.move.to(-0.295, -66.060, 0.00912042, 0.999958); }, 2000);

    // const robot3 = await environment.robot('F1-Test-03');
    // robot3.location.set(156.42, 51.14, 0.1, 0.99);
    //
    // const robot4 = await environment.robot('F1-Test-04');
    // robot4.location.set(152.57, 50.35, 0.1, 1);
});
