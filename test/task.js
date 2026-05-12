environment.init({
    map_id: 'map-hefei',
    rcs_http_server: 'http://10.10.18.133',
    rcs_robot_server: 'ws://10.10.18.133:3000',
    mqtt_broker: 'mqtt://10.10.12.56:1883',
    rcs_token: 'HBfEctEK5ArXxrRy4rjESQAe7CZXwankjJfhX6aBwtiGcjTH2x5F3xmyDDDThmSECRpfmY4YWcSjM5bYw5FNTs5hPizZtTsnyp8KcyntSxmwr8Dkih5J5reK68TeP7Qe',
    customer_id: 'ARK'
});

environment.on('ready', async () => {
    const robot1 = await environment.robot('test-01');
    await robot1.location.set(-126.144, -22.450, 0.999971, -0.00757511);
    await robot1.task.pda_push('大桥');
});
