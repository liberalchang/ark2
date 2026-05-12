# Smith-TarHeel 自动任务系统

基于 `create_custom_task` 架构，适配 Smith-TarHeel 地图的自动任务系统。

## 架构

### 1.1 Host：车辆管理与HTTP接口

- 文件：`smith_tarheel_host_spawn_init_server.js`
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

- 文件：`smith_tarheel_auto_sender.js`
- 功能：
  - 定时拉取 `GET /robots`
  - 判断车辆是否"无任务/任务已结束"
  - 调用 `POST /robot/task/push` 下发任务
  - 支持重试与退避机制
  - 详细的日志输出

### 1.3 Manual Client：手动操作（调用Host接口）

- 文件：`smith_tarheel_manual_client.js`
- 功能：
  - 通过命令行参数对单个车辆进行操作
  - 支持创建、定位、取消、下发任务、完全重置

## 配置

### 地图
- `map_id: 'map-Smith-TarHeel.mooe'`

### 车辆命名前缀
- 默认前缀：`F1-SmithTarHeel`
- 编号格式：`F1-SmithTarHeel-01`, `F1-SmithTarHeel-02`, ...

### 初始定位点（随机选择，避碰）
```javascript
[
    {
        return_mark: '返回1',
        location: [-104.220, 167.200, 0.710432, 0.703766]
    },
    {
        return_mark: '返回2',
        location: [-101.614, 167.350, 0.710432, 0.703766]
    },
    {
        return_mark: '返回3',
        location: [-98.643, 167.270, 0.710432, 0.703766]
    },
    {
        return_mark: '返回4',
        location: [-96.070, 167.270, 0.710432, 0.703766]
    }
]
```

### 任务目的地规则
- **取货位置**：`A+(1,2,3)+"-"+(1,2)`
  - 示例：`A1-1`, `A2-2`, `A3-1`
- **放货位置**：`B+(1,2,3,4,5,6,7)+"-" +1`
  - 示例：`B1-1`, `B2-1`, `B7-1`

## 使用方法

### 启动 Host（保持运行）
```powershell
node .\lib\ .\Smith-TarHeel\smith_tarheel_host_spawn_init_server.js --num 3 --port 3100
```

### 启动 Auto Sender（保持运行）
```powershell
node .\lib\ .\Smith-TarHeel\smith_tarheel_auto_sender.js --host http://127.0.0.1:3100
```

### 手动操作示例

创建车辆：

```powershell
node .\lib\ .\Smith-TarHeel\smith_tarheel_manual_client.js --host http://127.0.0.1:3100 --id F1-SmithTarHeel-01 --spawn
```

设置定位：

```powershell
node .\lib\ .\Smith-TarHeel\smith_tarheel_manual_client.js --host http://127.0.0.1:3100 --id F1-SmithTarHeel-01 --loc "-104.220,167.200,0.710432,0.703766"
```

取消任务：

```powershell
node .\lib\ .\Smith-TarHeel\smith_tarheel_manual_client.js --host http://127.0.0.1:3100 --id F1-SmithTarHeel-01 --cancel
```

取消任务并设置定位（组合操作）：

```powershell
node .\lib\ .\Smith-TarHeel\smith_tarheel_manual_client.js --host http://127.0.0.1:3100 --id F1-SmithTarHeel-01 --reset-pose "-104.220,167.200,0.710432,0.703766"
```

完全重置车辆到初始状态（取消任务+设置默认位置+清空return_mark+重置init状态）：

```powershell
node .\lib\ .\Smith-TarHeel\smith_tarheel_manual_client.js --host http://127.0.0.1:3100 --id F1-SmithTarHeel-01 --full-reset
```

发送一次任务：

```powershell
node .\lib\ .\Smith-TarHeel\smith_tarheel_manual_client.js --host http://127.0.0.1:3100 --id F1-SmithTarHeel-01 --points "A1-1,B1-1" --return "返回1"
```

如车辆不存在可创建：

```powershell
node .\lib\ .\Smith-TarHeel\smith_tarheel_manual_client.js --host http://127.0.0.1:3100 --id F1-SmithTarHeel-03 --spawn
```

## 注意事项

- Host 启动时会自动生成指定数量的车辆
- Host 会定时检查未初始化的车辆并自动进行初始定位
- Auto Sender 只会对已初始化的车辆发送任务
- Auto Sender 包含重试与退避机制，任务下发失败会自动重试
- 使用 `--full-reset` 可将车辆完全重置到初始状态，Auto Sender 会在重新初始化后自动恢复任务发送



```
# 1) 启动 Host（生成3辆车）
node .\lib\ .\Smith-TarHeel\smith_tarheel_host_spawn_init_server.js --num 3 --port 3100

# 2) 启动 Auto Sender
node .\lib\ .\Smith-TarHeel\smith_tarheel_auto_sender.js --host http://127.0.0.1:3100

# 3) 手动重置某辆车
node .\lib\ .\Smith-TarHeel\smith_tarheel_manual_client.js --host http://127.0.0.1:3100 --id F1-SmithTarHeel-02 --full-reset
```