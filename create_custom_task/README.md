# create_custom_task 使用说明

本目录用于实现“同一批虚拟车进程内控制”的三脚本方案。

核心思想：

- 车辆只能被“创建它的进程”直接控制（`environment.robots` 是内存对象）。
- 因此需要一个 **Host 进程** 持有车辆，并提供 **HTTP 对外接口**。
- 自动任务脚本/手动控制脚本作为 **Client**，通过 HTTP 调用 Host，从而控制同一批车。

---

## 1. 脚本说明

### 1.1 Host：生成车辆 + 默认位置 + 初始定位 + 对外接口

- 文件：`task_host_spawn_init_server.js`
- 功能：
  - 生成指定车辆并放到默认远处点位
  - 自动做一次初始定位（随机预置点位 + 避碰）
  - 提供 HTTP API：
    - `GET /health`
    - `GET /robots`
    - `POST /robot/spawn`
    - `POST /robot/location/set`
    - `POST /robot/reset_pose`
    - `POST /robot/full_reset`
    - `POST /robot/task/cancel`
    - `POST /robot/task/push`

### 1.2 Auto Sender：自动任务发送（调用Host接口）

- 文件：`task_auto_sender.js`
- 功能：
  - 定时拉取 `GET /robots`
  - 判断车辆是否“无任务/任务已结束”
  - 调用 `POST /robot/task/push` 下发任务
  - 内置失败重试：下发后若长时间仍未进入执行态，则指数退避重试

### 1.3 Manual Client：单车手动控制（调用Host接口）

- 文件：`task_manual_client.js`
- 功能：
  - 支持单车：创建、重定位、取消任务、下发单次任务

---

## 2. 启动示例

### 2.1 启动 Host（创建车辆并提供接口）

```powershell
node .\lib\ .\create_custom_task\task_host_spawn_init_server.js --robots F1-DC-01,F1-DC-02 --port 3100
```

可选参数：

- `--robots`：要生成的车辆列表
- `--port`：HTTP端口（默认 3100）
- `--map_id` / `--rcs_http_server` / `--rcs_robot_server` / `--mqtt_broker` / `--rcs_token` / `--customer_id`

### 2.2 启动 Auto Sender（自动发任务）

```powershell
node .\lib\ .\create_custom_task\task_auto_sender.js --host http://127.0.0.1:3100
```

可选参数：

- `--interval`：轮询周期（默认 2000ms）
- `--min_send_ms`：最小发送间隔（默认 5000ms）
- `--pending_timeout_ms`：下发后超时仍未进入执行态则判定失败（默认 10000ms）

### 2.3 手动控制单车（设置位置/取消/发送一次任务）

设置定位：

```powershell
node .\lib\ .\create_custom_task\task_manual_client.js --host http://127.0.0.1:3100 --id F1-DC-01 --loc "-132.418,83.52,0.707107,0.707107"
```

取消任务：

```powershell
node .\lib\ .\create_custom_task\task_manual_client.js --host http://127.0.0.1:3100 --id F1-DC-01 --cancel
```

取消任务并设置定位（组合操作）：

```powershell
node .\lib\ .\create_custom_task\task_manual_client.js --host http://127.0.0.1:3100 --id F1-DC-01 --reset-pose "-132.418,83.52,0.707107,0.707107"
```

完全重置车辆到初始状态（取消任务+设置默认位置+清空return_mark+重置init状态）：

```powershell
node .\lib\ .\create_custom_task\task_manual_client.js --host http://127.0.0.1:3100 --id F1-DC-01 --full-reset
```

发送一次任务：

```powershell
node .\lib\ .\create_custom_task\task_manual_client.js --host http://127.0.0.1:3100 --id F1-DC-01 --points "A-1-1,PDN28-2" --return "返回6前置点"
```

如车辆不存在可创建：

```powershell
node .\lib\ .\create_custom_task\task_manual_client.js --host http://127.0.0.1:3100 --id F1-DC-03 --spawn
```
