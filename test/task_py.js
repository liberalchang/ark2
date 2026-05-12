require('../lib');

environment.init({
    map_id: 'map-HZKY-20200413-010656',
    rcs_http_server: 'http://127.0.0.1',
    rcs_robot_server: 'ws://127.0.0.1:3000',
    rcs_token: 'fCbyNx5Bwe7kbpSKyjxBT4eM8fG5EFkdEdFXbnGD2xbXAaBBAAMcGHpMm5dRR5HrEMbC47dspwThtaGAzfeQ4hiFaQGCHtAr75jTnkTKCaid5RjNEXBHz2KAZYSdfa5j',
    customer_id: 'MYTEST',
});


environment.on('ready', () => {
    let robot1 = environment.new_robot('F1-RJ-01');
    let robot2 = environment.new_robot('F1-RJ-02');
    robot1.location.set(-0.538,48.794,0.000,1.000);
    robot2.location.set(-0.525,42.778,0.000,1.000);
    robot1.task.pda_push('长春');
    robot2.task.pda_push('长春');

});
