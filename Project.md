# 车辆仿真项目架构文档

## 项目概述
这是一个基于Node.js的车辆仿真系统，主要用于模拟AGV(Automated Guided Vehicle)机器人的运行环境。该系统支持虚拟机器人和真实机器人的仿真，并提供了完整的API接口用于控制和监控。

## 项目结构

```
ark2/
├── ark-data/                 # 数据存储目录
│   ├── config               # 配置数据
│   ├── positions            # 位置数据
│   ├── returns              # 返回数据
│   └── robots               # 机器人数据
├── environment/             # 环境相关配置
│   └── maps.js              # 地图获取模块
├── lib/                     # 核心功能模块
│   ├── environment/         # 环境管理
│   │   ├── environment.js   # 环境主类
│   │   ├── index.js         # 环境入口
│   │   └── maps.js          # 地图处理
│   ├── http_api/            # HTTP API服务
│   │   ├── auto_pda.js      # PDA自动处理
│   │   ├── index.js         # API主服务
│   │   └── store.js         # 数据存储
│   ├── real_robot/          # 真实机器人仿真
│   │   ├── index.js         # 入口
│   │   ├── robot.js         # 机器人实现
│   │   └── ros_mqtt.js      # MQTT通信
│   ├── topic_msgs/          # 通信协议定义
│   │   ├── geometry_msgs.proto
│   │   ├── mooe_msgs.proto
│   │   ├── msgs.json
│   │   ├── msgs.proto
│   │   └── std_msgs.proto
│   ├── utils/               # 工具函数
│   │   ├── dijkstra.js      # 最短路径算法
│   │   ├── log.js           # 日志工具
│   │   ├── udp.js           # UDP通信
│   │   └── ws.js            # WebSocket通信
│   ├── virtual_robot/       # 虚拟机器人仿真
│   │   ├── index.js         # 入口
│   │   ├── robot.js         # 机器人实现
│   │   ├── ros_back.js      # 后退模块
│   │   ├── ros_charge.js    # 充电模块
│   │   ├── ros_clientport.js # 客户端端口
│   │   ├── ros_cross.js     # 交叉口管理
│   │   ├── ros_emergent.js  # 紧急处理
│   │   ├── ros_error_auto.js # 自动错误上报
│   │   ├── ros_error_pad.js # PAD错误上报
│   │   ├── ros_location.js  # 定位模块
│   │   ├── ros_mb.js        # 硬件层模拟
│   │   ├── ros_module.js    # ROS模块
│   │   ├── ros_mqtt.js      # MQTT通信
│   │   └── ros_obstacle.js  # 障碍物检测
│   └── index.js             # 应用主入口
├── config.js                # 主配置文件
├── environment/maps.js      # 地图获取
└── package.json             # 项目配置
```

## 核心模块详解

### 1. 配置模块 (config.js)
包含系统运行的所有配置参数：

- `map_id`: 地图ID，默认值'map-hcyj-1'
- `rcs_http_server`: RCS HTTP服务器地址
- `rcs_robot_server`: RCS机器人WebSocket服务器地址  
- `rcs_token`: 认证令牌
- `mqtt_broker`: MQTT消息代理地址
- `customer_id`: 客户编码
- `back_distance`: 随机后退距离范围
- `speed_interval`: 速度更新频率
- `open_cross`: 是否开启交通管制
- `log_level`: 日志级别
- `cpu_num`: 使用的CPU核心数
- `robotSeries`: 机器人系列
- `robotVersion`: 机器人版本
- `http_port`: HTTP API端口

### 2. 环境管理模块 (lib/environment/environment.js)

环境类继承自events.EventEmitter，主要功能包括：

- 机器人管理 (robots对象)
- 物体管理 (object对象)
- 机器人状态管理 (robot_status)
- 碰撞检测 (collision方法)
- 地图加载与初始化

**关键方法：**
- `init(config)`: 初始化环境
- `robot(id)`: 添加虚拟机器人
- `real_robot(id)`: 添加真实机器人
- `new_rect(id, width, height, x, y, z, w)`: 添加矩形物体
- `collision(id, area, test)`: 碰撞检测
- `close()`: 关闭环境

### 3. 虚拟机器人模块 (lib/virtual_robot/robot.js)

虚拟机器人是整个系统的核心实体，包含以下功能模块：

**定位模块 (RosLocation)**
- 实现机器人定位功能
- 提供坐标系变换

**移动模块 (RosMove)**
- 实现路径规划和导航
- 控制机器人移动

**交管模块 (RosCross)**
- 管理多个机器人交叉通行
- 防止碰撞

**避障模块 (RosObstacle)**
- 检测并避开动态和静态障碍物

**任务模块 (RosTask)**
- 处理和执行任务链

**充电模块 (RosCharge)**
- 管理机器人充电过程

**MQTT模块 (RosMqtt)**
- 与外部系统的MQTT通信

**错误处理模块**
- RosErrorAuto: 自动上报故障
- RosErrorPad: PAD上报故障

### 4. 真实机器人模块 (lib/real_robot/robot.js)

继承自虚拟机器人，专为真实机器人仿真设计，包含额外的监控功能：

- `_task_battery()`: 电池状态监控
- `_task_monitor_info()`: 监控信息上报
- `_task_obstacle_array()`: 障碍物数组更新

### 5. HTTP API模块 (lib/http_api/index.js)

提供RESTful API接口，包括：

**环境控制接口:**
- `/environment/init`: 初始化环境
- `/environment/close`: 关闭环境
- `/environment`: 查询环境状态

**机器人管理接口:**
- `/robots`: 查询所有机器人状态
- `/robot/set`: 设置机器人
- `/robot/close`: 关闭机器人
- `/robot/init`: 初始化机器人

**配置管理接口:**
- `/config`: 获取配置
- `/config/set`: 设置配置
- `/save`: 保存系统状态
- `/load`: 加载系统状态

**PDA接口:**
- `/pda`: PDA相关操作
- `/pda/positions/set`: 设置位置
- `/pda/returns/set`: 设置返回点

## 架构特点

### 1. 集群模式 (Cluster)
使用Node.js的cluster模块，根据配置中的`cpu_num`启动多进程，提高系统性能。

### 2. 事件驱动架构
系统各组件通过事件进行通信，松耦合设计便于扩展和维护。

### 3. 模块化设计
将不同功能分解为独立模块，如定位、移动、避障等，便于按需加载和替换。

### 4. 虚拟与真实机器人统一接口
真实机器人和虚拟机器人使用相同的接口，但有针对不同场景的特定行为。

### 5. 分布式通信
支持WebSocket、MQTT等多种通信协议，可与外部系统集成。

## 重要变量说明及引用方式

### 1. 全局变量
- `global.config`: 全局配置对象，可通过`config.propertyName`访问
- `global.log`: 日志对象，通过`log.info/debug/error()`输出日志
- `global.utils`: 工具函数库，通过`utils.functionName()`调用

### 2. 环境对象 (environment)
- `environment.robots`: 存储所有机器人的对象，键为机器人ID
- `environment.robot_status`: 机器人状态存储
- `environment.map`: 当前加载的地图数据
- `environment.status`: 环境运行状态

**引用方式:**
```javascript
// 在任何地方访问全局配置
console.log(config.rcs_http_server);

// 访问日志对象
log.info('机器人移动成功');

// 访问环境对象
const robot = environment.robots['robot-id'];
const status = environment.get_robot_status('robot-id');
```

### 3. 机器人对象 (robot)
- `robot.id`: 机器人唯一标识符
- `robot.x, robot.y, robot.z, robot.w`: 机器人位置和姿态
- `robot.area`: 机器人占用区域，用于碰撞检测
- `robot.head_area`: 机器人头部区域

**引用方式:**
```javascript
// 获取机器人信息
const robotInfo = robot.info(); // {id, x, y, z, w}

// 访问机器人模块
robot.move.moveTo(x, y); // 使用移动模块
robot.location.getCurrentPosition(); // 使用定位模块

// 获取机器人区域
const area = robot.get_area(x, y, z, w);
```

### 4. 通信相关对象
- `robot.ws`: WebSocket连接对象
- `robot.mqtt`: MQTT连接对象
- `robot.clientport`: 客户端通信端口

### 5. 地图和环境数据
- `environment.map`: 包含地图的详细信息，如道路、标记点等
- `environment.object`: 环境中所有物体的集合
- `environment.collision()`: 碰撞检测方法

## 依赖库说明

- `koa`: Web框架，用于HTTP API服务
- `mqtt`: MQTT协议客户端，用于消息通信
- `ws`: WebSocket库，用于实时双向通信
- `protobufjs`: Protocol Buffers实现，用于数据序列化
- `deepmerge`: 对象深度合并工具
- `node-fetch`: HTTP请求库

## 使用示例

### 1. 初始化环境
```javascript
await environment.init(config);
```

### 2. 添加虚拟机器人
```javascript
await environment.robot('robot-001');
```

### 3. 添加真实机器人
```javascript
await environment.real_robot('real-robot-001');
```

### 4. 检查碰撞
```javascript
const collisionObject = environment.collision(robotId, area);
```

### 5. 设置机器人状态
```javascript
environment.set_robot_status(robotId, { x: 10, y: 20 });
```