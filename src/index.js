import { LabyrinthScene } from './components/LabyrinthScene.js';
import { ScoreSystem } from './components/ScoreSystem.js';
import { AudioManager } from './utils/AudioManager.js';
import { SystemInfo } from './utils/SystemInfo.js';
import { getOptimalPerformanceConfig, applyPerformanceConfig } from './config/performance.js';
import { ModernHandTracker } from './components/ModernHandTracker.js';
import { TrailRenderer } from './components/TrailRenderer.js';

/**
 * 3D 滚球迷宫游戏主类
 * (The Labyrinth)
 */
class LabyrinthGame {
    constructor() {
        // 应用性能配置
        const perfConfig = getOptimalPerformanceConfig();
        applyPerformanceConfig(perfConfig);
        
        // DOM 元素
        this.canvasElement = document.getElementById('game-canvas');
        this.gameContainer = document.getElementById('game-container');
        this.videoElement = document.getElementById('video-input');
        this.handCanvasElement = document.getElementById('hand-canvas');
        
        // 界面元素
        this.startScreen = document.getElementById('start-screen');
        this.pauseScreen = document.getElementById('pause-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.startButton = document.getElementById('start-button');
        this.restartButton = document.getElementById('restart-button');
        
        // 信息显示
        this.scoreValueEl = document.getElementById('score-value');
        this.timeRemainingEl = document.getElementById('time-remaining');
        this.finalScoreValueEl = document.getElementById('final-score-value');
        this.countdownEl = document.getElementById('countdown');
        this.musicToggleBtn = document.getElementById('music-toggle');

        // 核心组件
        this.gameScene = null;
        this.scoreSystem = null;
        this.audioManager = null;
        this.systemInfo = null;
        this.handTracker = null;
        this.trailRenderer = null;

        // 手势数据
        this.handTrailPoints = [];

        // 游戏状态
        this.gameState = 'idle'; // idle, playing, paused, gameover

        // 初始化
        this.init();
    }

    /**
     * 初始化游戏
     */
    async init() {
        // 初始化系统信息
        this.systemInfo = new SystemInfo();
        this.systemInfo.updateCameraStatus('Initializing Camera...');

        // 初始化音效管理器
        this.audioManager = new AudioManager();

        // 初始化计分系统 (用于计时)
        this.scoreSystem = new ScoreSystem();
        this.scoreSystem.onTimeChange = (time) => {
            this.updateTimeDisplay(time);
        };
        
        // 初始化游戏场景
        this.gameScene = new LabyrinthScene(this.canvasElement, {
            onFall: () => this.handleBallFall(),
            onReachGoal: () => this.handleLevelComplete()
        });

        // 初始化手势追踪和渲染
        this.trailRenderer = new TrailRenderer(this.handCanvasElement);
        this.handTracker = new ModernHandTracker();
        
        // 尝试初始化摄像头
        try {
            const cameraSuccess = await this.handTracker.initialize(this.videoElement);
            if (cameraSuccess) {
                this.systemInfo.updateCameraStatus('Camera Active - Hand Control Ready');
                this.startHandTrackingLoop();
            } else {
                this.systemInfo.updateCameraStatus('Camera Failed - Use Tilt/Keys');
            }
        } catch (e) {
            console.error('Camera init failed:', e);
            this.systemInfo.updateCameraStatus('Camera Error');
        }

        // 设置事件监听
        this.setupEventListeners();
        
        // 显示开始屏幕
        this.showStartScreen();
        
        console.log('🌀 Labyrinth Game Initialized');
    }

    /**
     * 启动手势追踪循环
     */
    startHandTrackingLoop() {
        const loop = () => {
            if (this.gameState !== 'gameover') {
                this.updateHandTracking();
            }
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }

    /**
     * 更新手势追踪逻辑
     */
    updateHandTracking() {
        if (!this.handTracker.isInitialized) return;
        
        const now = performance.now();
        // 获取手势识别结果
        const results = this.handTracker.detectHands(now);
        
        if (results && results.landmarks && results.landmarks.length > 0) {
            const hand = results.landmarks[0]; // 取第一只手
            const indexTip = hand[8]; // 食指尖
            
            // 镜像翻转 X 坐标 (适应 CSS 的 scaleX(-1))
            const x = 1 - indexTip.x;
            const y = indexTip.y;
            
            // 记录轨迹点
            const canvasX = x * this.trailRenderer.width;
            const canvasY = y * this.trailRenderer.height;
            
            this.handTrailPoints.push({ x: canvasX, y: canvasY });
            if (this.handTrailPoints.length > 20) this.handTrailPoints.shift();
            
            // 绘制轨迹 (使用粉色 'left' 样式或者绿色 'right' 样式，这里随便选一个)
            this.trailRenderer.drawTrails({ left: this.handTrailPoints }); 
            
            // 计算控制倾斜 (虚拟摇杆模式)
            // 中心点 (0.5, 0.5)
            // 灵敏度调整: 1.5倍灵敏度，意味着不需要移到最边缘也能达到最大倾斜
            const sensitivity = 1.5; 
            const maxTilt = this.gameScene.options.maxTiltDeg * (Math.PI / 180);
            
            // X < 0.5 (左) -> Roll < 0 (左倾)
            let tiltX = (x - 0.5) * 2 * sensitivity;
            tiltX = Math.max(-1, Math.min(1, tiltX)); // 限制在 -1 到 1
            const targetRoll = tiltX * maxTilt;
            
            // Y < 0.5 (上) -> Pitch < 0 (前倾)
            let tiltY = (y - 0.5) * 2 * sensitivity;
            tiltY = Math.max(-1, Math.min(1, tiltY)); // 限制在 -1 到 1
            const targetPitch = tiltY * maxTilt;
            
            // 应用到游戏场景
            this.gameScene.setExternalTilt(targetPitch, targetRoll);
            this.systemInfo.updateCameraStatus('Tracking: Hand Active');
            
        } else {
            // 没检测到手
            if (this.handTrailPoints.length > 0) {
                this.handTrailPoints = [];
                this.trailRenderer.clear();
                this.gameScene.setExternalTilt(null, null); // 释放控制权
            }
            this.systemInfo.updateCameraStatus('Tracking: No Hand');
        }
    }

    /**
     * 设置事件监听
     */
    setupEventListeners() {
        // 开始按钮
        if (this.startButton) {
            this.startButton.addEventListener('click', () => {
                this.startGame();
            });
        }

        // 重新开始按钮
        if (this.restartButton) {
            this.restartButton.addEventListener('click', () => {
                this.restartGame();
            });
        }

        // 键盘事件 (空格暂停)
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                this.togglePause();
            }
        });
        
        // 音乐开关
        if (this.musicToggleBtn) {
            this.musicToggleBtn.addEventListener('click', () => {
                this.audioManager.toggleMusic();
                // 简单切换图标
                this.musicToggleBtn.textContent = this.musicToggleBtn.textContent === '🔊' ? '🔇' : '🔊';
            });
        }
        
        // 窗口大小改变时调整 Canvas
        window.addEventListener('resize', () => {
            if (this.trailRenderer) this.trailRenderer.resize();
        });
    }

    /**
     * 开始游戏
     */
    startGame() {
        this.gameState = 'playing';
        this.startScreen.classList.add('hidden');
        this.gameOverScreen.classList.add('hidden');
        this.pauseScreen.classList.add('hidden');
        
        this.gameScene.resetBall();
        this.gameScene.isPaused = false;
        
        // 重置计时
        this.scoreSystem.reset();
        
        // 请求全屏或锁定方向（如果是在移动端）
        if (this.isMobile()) {
            this.requestDeviceOrientationPermission();
        }
    }
    
    /**
     * 重新开始
     */
    restartGame() {
        this.startGame();
    }

    /**
     * 暂停/继续
     */
    togglePause() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            this.pauseScreen.classList.remove('hidden');
            this.gameScene.isPaused = true;
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            this.pauseScreen.classList.add('hidden');
            this.gameScene.isPaused = false;
        }
    }

    /**
     * 小球掉进陷阱
     */
    handleBallFall() {
        this.audioManager.playBombExplosion(); 
        console.log('Ball fell!');
        // 可以在这里重置球的位置，而不是直接 Game Over，或者扣分
        // 目前简单处理：重置球
        setTimeout(() => {
            this.gameScene.resetBall();
        }, 1000);
    }

    /**
     * 到达终点
     */
    handleLevelComplete() {
        this.gameState = 'gameover';
        this.gameScene.isPaused = true;
        
        // 借用 finalScore 显示用时
        if (this.finalScoreValueEl) {
            this.finalScoreValueEl.textContent = `Time: ${this.scoreSystem.gameTime.toFixed(1)}s`;
        }
        
        this.gameOverScreen.classList.remove('hidden');
        this.audioManager.playLevelUp();
    }

    /**
     * 更新时间显示
     */
    updateTimeDisplay(time) {
        if (this.timeRemainingEl) {
            this.timeRemainingEl.textContent = time.toFixed(1) + 's';
        }
        // 更新计分系统中的逻辑，这里简单地手动推进时间
        if (this.gameState === 'playing') {
            this.scoreSystem.gameTime += 0.016; // 假设 60fps
        }
    }

    /**
     * 请求设备方向权限 (iOS 13+)
     */
    requestDeviceOrientationPermission() {
        if (typeof DeviceOrientationEvent !== 'undefined' && 
            typeof DeviceOrientationEvent.requestPermission === 'function') {
            DeviceOrientationEvent.requestPermission()
                .then(response => {
                    if (response === 'granted') {
                        console.log('DeviceOrientation permission granted');
                    }
                })
                .catch(console.error);
        }
    }

    /**
     * 辅助方法
     */
    showStartScreen() {
        this.startScreen.classList.remove('hidden');
    }

    isMobile() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }
}

// 启动游戏
window.addEventListener('DOMContentLoaded', () => {
    window.game = new LabyrinthGame();
});
