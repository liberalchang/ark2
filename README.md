# 木蚁仿真软件调试方法
## 一、安装
 - 在Coding的代码仓库中复制git路径
 - 在本地电脑执行代码克隆指令
 - 进入仿真程序根目录下
 - 使用npm、cnpm等工具下载依赖
## 二、启动
 - 在仿真程序根目录下的`test`文件夹下创建测试程序,如`task.js`
 - 在当前路径下，打开终端，输入`node lib test/task.js`启动测试程序。
## 三、配置说明
 - 测试程序中需包含两个基本单元，`environment.init` 和`environment.on('ready',function(){})`
 - `environment.init` 为初始化配置
 ```
 environment.init({
    map_id: 'map-FSSX-20221201-101024', // 所连接服务器的地图名称，服务器中必须存在该地图，必填
    rcs_http_server: 'http://127.0.0.1', // 连接服务器的ip地址，必填
    rcs_robot_server: 'ws://127.0.0.1:3000', //服务器，必填websocket的IP和端口
    mqtt_broker: 'mqtt://10.10.12.56:1883', //谛听地址，选填
    rcs_token: 'j8W2eyRXYj5AC4QXf6p5NcJMAZczd2syHeypsBzGZJSjrJQnM5kp8pGswjYeRE6MmAtiGMhzneYkJ7zedrT227CCGdKWAeGw2bkpsB2QARdxyi3eEmex642ydiny8fW7', // 服务器用户token，用于验证权限，必填
    customer_id: 'TEST' // 服务器线程名称，选填
});
 ```
 - `environment.on('ready',function(){})`  为需要执行的程序

```
environment.on('ready', async () => {
    const robot1 = await environment.robot('F1-MY-01'); //初始化AGV
    robot1.location.set(53.404, -63.210, 1, 6.12323e-17); //设置AGV初始定位点

    robot1.move.to(-29.632, -30.925, 0.999958, 0.00918251); //执行移动任务
});
```
## 常用方法

### 初始化AGV
- 参数为AGV在调度中显示的名称
```
const robot = await environment.robot('F1-MY-01');
```
### 设置初始定位
- location.set 设置AGV初始定位
- 参数为地图中的点位坐标(x,y,a,w)，可通过上位机获取
```
robot.location.set(53.404, -63.210, 1, 6.12323e-17);
```
### 发送单点移动
- move.to 设置单点移动
- 参数为车辆需要移动到的点位坐标，可通过上位机获取
```
robot.move.to(-29.632, -30.925, 0.999958, 0.00918251);
```
### 自动上报故障
- error_auto.set : 设置自动上报故障参数
- 上报频率默认为1HZ(每秒一次)
```
robot.error_auto.set('JA001'); //参数String类型
```
### 平板上报故障
- error_pad.set : 设置平板上报故障参数
- 上报频率默认为1HZ(每秒一次)
- 具体参数
1. code: 故障码 String 必填
2. level：故障等级 Number 默认为1 选填
3. time: 故障发送时间 Sting 选填
4. name: 上报人名称 String 选填
```
robot.error_pad.set({ code: 'JA001', name: '张三' });
```
