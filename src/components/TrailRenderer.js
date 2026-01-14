/**
 * 简单的手势轨迹渲染器
 * 在 canvas 上绘制手势移动的拖尾效果
 */
export class TrailRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;
        
        // 颜色配置
        this.colors = {
            left: '#FF4081',  // 粉色
            right: '#00E676', // 绿色
            default: '#FFFFFF'
        };
        
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        this.width = this.canvas.clientWidth;
        this.height = this.canvas.clientHeight;
        this.canvas.width = this.width;
        this.canvas.height = this.height;
    }

    clear() {
        this.ctx.clearRect(0, 0, this.width, this.height);
    }

    /**
     * 绘制轨迹
     * @param {Object} trails - 包含 left 和 right 数组的对象
     */
    drawTrails(trails) {
        this.clear();
        
        if (trails.left && trails.left.length > 0) {
            this.drawSingleTrail(trails.left, this.colors.left);
        }
        
        if (trails.right && trails.right.length > 0) {
            this.drawSingleTrail(trails.right, this.colors.right);
        }
    }

    drawSingleTrail(points, color) {
        if (points.length < 2) return;

        this.ctx.beginPath();
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        
        // 绘制连线
        this.ctx.moveTo(points[0].x, points[0].y);
        
        for (let i = 1; i < points.length; i++) {
            // 使用二次贝塞尔曲线使线条更平滑
            const p0 = points[i - 1];
            const p1 = points[i];
            const midX = (p0.x + p1.x) / 2;
            const midY = (p0.y + p1.y) / 2;
            this.ctx.quadraticCurveTo(p0.x, p0.y, midX, midY);
        }
        
        this.ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
        
        // 设置发光效果
        this.ctx.shadowBlur = 15;
        this.ctx.shadowColor = color;
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 6;
        
        this.ctx.stroke();
        
        // 重置阴影，避免影响性能
        this.ctx.shadowBlur = 0;
        
        // 绘制当前的指尖位置（光标）
        const lastPoint = points[points.length - 1];
        this.ctx.beginPath();
        this.ctx.arc(lastPoint.x, lastPoint.y, 8, 0, Math.PI * 2);
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.fill();
    }

    toggleDebugMode() {
        // 预留接口，暂不需要
        return false;
    }
}
