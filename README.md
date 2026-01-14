# The Labyrinth (3D 滚球迷宫) 🌀

基于 Three.js 和 MediaPipe 的现代 Web 3D 迷宫游戏。不仅支持键盘和手机陀螺仪控制，还支持**AI 手势识别**控制！

**现已针对阿里云 ESA 部署进行优化！**

[项目图片](public/PixPin_2026-01-14_22-00-42.png)

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Three.js](https://img.shields.io/badge/Three.js-0.181.2-green.svg)
![MediaPipe](https://img.shields.io/badge/MediaPipe-0.10.22--rc.20250304-orange.svg)

## 🎮 游戏玩法

目标很简单：通过控制迷宫盘的倾斜角度，利用重力引导钢球避开陷阱（黑洞），最终到达 **绿色终点区域**。

### 🕹️ 三种控制方式

本游戏会自动检测设备环境并提供最佳控制方案：

#### 1. 👋 AI 手势控制 (桌面/笔记本推荐)
利用摄像头捕捉手部动作，无需接触键盘即可控制！
- **开启方式**: 允许浏览器访问摄像头权限。
- **操作逻辑**: 手掌在屏幕中移动相当于虚拟摇杆。
  - **手向上移** -> 迷宫前倾 (球向前滚)
  - **手向下移** -> 迷宫后倾 (球向后滚)
  - **手向左移** -> 迷宫左倾 (球向左滚)
  - **手向右移** -> 迷宫右倾 (球向右滚)
- **视觉反馈**: 屏幕上会显示粉色的手势轨迹。

#### 2. 📱 移动端体感 (手机/平板)
利用设备陀螺仪，体验真实的物理倾斜感。
- **操作逻辑**: 像拿着真实迷宫盘一样倾斜你的手机。
  - **手机前倾/后倾** -> 控制迷宫 Pitch
  - **手机左倾/右倾** -> 控制迷宫 Roll

#### 3. ⌨️ 键盘控制 (备用方案)
- `W` / `↑`: 向前倾斜
- `S` / `↓`: 向后倾斜
- `A` / `←`: 向左倾斜
- `D` / `→`: 向右倾斜
- `空格键`: 暂停/继续游戏

## 🛠️ 技术栈

本项目展示了现代 Web 前端技术的综合应用：

- **渲染引擎**: [Three.js](https://threejs.org/) - 构建高性能 3D 场景、光照与材质。
- **AI 视觉**: [MediaPipe](https://developers.google.com/mediapipe) - Google 的机器学习框架，实现毫秒级手部关键点追踪。
- **物理模拟**: 自研轻量级物理引擎 (基于向量运算)，模拟重力在斜面上的分力、摩擦力与弹性碰撞。
- **构建工具**: [Vite](https://vitejs.dev/) - 极速开发体验。

## � 项目结构

```
src/
├── components/
│   ├── LabyrinthScene.js    # 核心游戏场景 (3D渲染, 物理计算, 迷宫生成)
│   ├── ModernHandTracker.js # 基于 MediaPipe 的手势识别封装
│   ├── TrailRenderer.js     # 手势轨迹的 2D Canvas 渲染
│   └── ScoreSystem.js       # 计时与计分系统
├── utils/
│   └── AudioManager.js      # 音效管理
└── index.js                 # 游戏入口与主循环
```

## 🚀 快速开始

1. **安装依赖**
   ```bash
   npm install
   ```

2. **启动开发服务器**
   ```bash
   npm run dev
   ```
   打开浏览器访问显示的本地地址 (通常是 `http://localhost:5173`)。

3. **构建生产版本**
   ```bash
   npm run build
   ```

## 📝 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。
## 🔗 相关项目

- [gesture-control](../gesture-control) - 本项目基于的经过验证的架构
- [MediaPipe](https://ai.google.dev/edge/mediapipe) - 手势追踪技术
- [Three.js](https://threejs.org/) - 3D 图形库
---

### 声明
“本项目由阿里云ESA提供加速、计算和保护”
![Aliyun ESA Pages](/public/aliyun.png)