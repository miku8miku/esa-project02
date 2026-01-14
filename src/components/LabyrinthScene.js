import * as THREE from 'three';

export class LabyrinthScene {
    constructor(canvas, options = {}) {
        this.canvas = canvas;
        this.options = {
            boardWidth: 10,
            boardHeight: 14,
            ballRadius: 0.35,
            gravity: 9.8,
            tiltStrength: 0.8,
            damping: 0.96,
            maxTiltDeg: 20,
            onFall: null,
            onReachGoal: null,
            ...options
        };

        this.scene = new THREE.Scene();
        const width = this.canvas.clientWidth;
        const height = this.canvas.clientHeight;
        this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
        this.camera.position.set(0, 8, 12);
        this.camera.lookAt(0, 0, 0);

        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(window.devicePixelRatio);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
        this.scene.add(ambientLight);
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.9);
        directionalLight.position.set(5, 10, 5);
        this.scene.add(directionalLight);

        this.clock = new THREE.Clock();

        this.boardGroup = new THREE.Group();
        this.scene.add(this.boardGroup);

        this.boardWidth = this.options.boardWidth;
        this.boardHeight = this.options.boardHeight;
        this.ballRadius = this.options.ballRadius;

        this.walls = [];
        this.holes = [];
        this.goalArea = null;

        this.createBoard();
        this.createBall();
        this.setupLevel();

        this.pitch = 0;
        this.roll = 0;
        this.targetPitch = 0;
        this.targetRoll = 0;

        this.isPaused = false;
        this.isFinished = false;
        this.ballState = 'moving';

        this.keys = {};

        this.handleResize = () => this.onWindowResize();
        window.addEventListener('resize', this.handleResize);

        this.handleOrientation = (e) => this.onDeviceOrientation(e);
        window.addEventListener('deviceorientation', this.handleOrientation);

        this.handleKeyDown = (e) => this.onKeyDown(e);
        this.handleKeyUp = (e) => this.onKeyUp(e);
        window.addEventListener('keydown', this.handleKeyDown);
        window.addEventListener('keyup', this.handleKeyUp);

        // 外部控制输入 (覆盖 DeviceOrientation)
        this.externalPitch = null;
        this.externalRoll = null;

        this.animate();
    }

    /**
     * 设置外部控制的倾斜角度 (弧度)
     * 用于手势或虚拟摇杆控制
     * 传入 null 则取消外部控制，恢复 DeviceOrientation
     */
    setExternalTilt(pitch, roll) {
        this.externalPitch = pitch;
        this.externalRoll = roll;
    }

    createBoard() {
        const boardGeometry = new THREE.PlaneGeometry(this.boardWidth, this.boardHeight);
        const boardMaterial = new THREE.MeshPhongMaterial({ color: 0xdeb887 });
        const boardMesh = new THREE.Mesh(boardGeometry, boardMaterial);
        boardMesh.rotation.x = -Math.PI / 2;
        this.boardGroup.add(boardMesh);

        const wallMaterial = new THREE.MeshPhongMaterial({ color: 0x8b5a2b });
        const wallHeight = 0.6;
        const wallThickness = 0.4;

        const outerWalls = [
            {
                width: this.boardWidth,
                depth: wallThickness,
                x: 0,
                y: wallHeight / 2,
                z: this.boardHeight / 2 - wallThickness / 2
            },
            {
                width: this.boardWidth,
                depth: wallThickness,
                x: 0,
                y: wallHeight / 2,
                z: -this.boardHeight / 2 + wallThickness / 2
            },
            {
                width: wallThickness,
                depth: this.boardHeight,
                x: -this.boardWidth / 2 + wallThickness / 2,
                y: wallHeight / 2,
                z: 0
            },
            {
                width: wallThickness,
                depth: this.boardHeight,
                x: this.boardWidth / 2 - wallThickness / 2,
                y: wallHeight / 2,
                z: 0
            }
        ];

        outerWalls.forEach((params) => {
            const geometry = new THREE.BoxGeometry(params.width, wallHeight, params.depth);
            const mesh = new THREE.Mesh(geometry, wallMaterial);
            mesh.position.set(params.x, params.y, params.z);
            this.boardGroup.add(mesh);
            this.walls.push({
                x: params.x,
                z: params.z,
                halfX: params.width / 2,
                halfZ: params.depth / 2
            });
        });
    }

    createBall() {
        const geometry = new THREE.SphereGeometry(this.ballRadius, 32, 32);
        const material = new THREE.MeshPhongMaterial({ color: 0x0088ff });
        this.ballMesh = new THREE.Mesh(geometry, material);
        const startZ = -this.boardHeight / 2 + 1.2;
        this.ballMesh.position.set(0, this.ballRadius + 0.1, startZ);
        this.boardGroup.add(this.ballMesh);

        this.ballPos = new THREE.Vector2(this.ballMesh.position.x, this.ballMesh.position.z);
        this.ballVel = new THREE.Vector2(0, 0);
    }

    setupLevel() {
        const wallMaterial = new THREE.MeshPhongMaterial({ color: 0x8b5a2b });
        const wallHeight = 0.6;
        const levelWalls = [
            { x: 0, z: -2, width: 6, depth: 0.4 },
            { x: 0, z: 2, width: 6, depth: 0.4 },
            { x: -2.5, z: 0, width: 0.4, depth: 4 },
            { x: 2.5, z: 0, width: 0.4, depth: 4 },
            { x: -1.5, z: 5, width: 4, depth: 0.4 },
            { x: 1.5, z: 7, width: 4, depth: 0.4 }
        ];

        levelWalls.forEach((w) => {
            const geometry = new THREE.BoxGeometry(w.width, wallHeight, w.depth);
            const mesh = new THREE.Mesh(geometry, wallMaterial);
            mesh.position.set(w.x, wallHeight / 2, w.z);
            this.boardGroup.add(mesh);
            this.walls.push({
                x: w.x,
                z: w.z,
                halfX: w.width / 2,
                halfZ: w.depth / 2
            });
        });

        const holeMaterial = new THREE.MeshPhongMaterial({ color: 0x333333 });
        const holeRadius = 0.55;
        const holePositions = [
            { x: -3, z: -3 },
            { x: 3, z: -1 },
            { x: -2.5, z: 3 },
            { x: 2.5, z: 4.5 },
            { x: 0, z: 6.5 }
        ];

        holePositions.forEach((p) => {
            const geometry = new THREE.CylinderGeometry(holeRadius, holeRadius, 0.2, 32);
            const mesh = new THREE.Mesh(geometry, holeMaterial);
            mesh.rotation.x = -Math.PI / 2;
            mesh.position.set(p.x, -0.05, p.z);
            this.boardGroup.add(mesh);
            this.holes.push({
                x: p.x,
                z: p.z,
                radius: holeRadius
            });
        });

        const goalRadius = 0.7;
        const goalGeometry = new THREE.CylinderGeometry(goalRadius, goalRadius, 0.2, 32);
        const goalMaterial = new THREE.MeshPhongMaterial({ color: 0x00aa00 });
        const goalZ = this.boardHeight / 2 - 1.2;
        const goalX = 0;
        const goalMesh = new THREE.Mesh(goalGeometry, goalMaterial);
        goalMesh.rotation.x = -Math.PI / 2;
        goalMesh.position.set(goalX, -0.05, goalZ);
        this.boardGroup.add(goalMesh);
        this.goalArea = {
            x: goalX,
            z: goalZ,
            radius: goalRadius + this.ballRadius * 0.4
        };
    }

    onWindowResize() {
        const width = this.canvas.clientWidth;
        const height = this.canvas.clientHeight;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    onDeviceOrientation(event) {
        if (event.beta == null || event.gamma == null) {
            return;
        }
        const maxTilt = this.options.maxTiltDeg;
        const beta = THREE.MathUtils.clamp(event.beta, -maxTilt, maxTilt);
        const gamma = THREE.MathUtils.clamp(event.gamma, -maxTilt, maxTilt);
        this.targetPitch = THREE.MathUtils.degToRad(beta);
        this.targetRoll = THREE.MathUtils.degToRad(-gamma);
    }

    onKeyDown(event) {
        this.keys[event.code] = true;
    }

    onKeyUp(event) {
        this.keys[event.code] = false;
    }

    updateTiltFromKeyboard(deltaTime) {
        const step = THREE.MathUtils.degToRad(this.options.maxTiltDeg) * 0.5;
        if (this.keys['ArrowUp'] || this.keys['KeyW']) {
            this.targetPitch -= step * deltaTime;
        }
        if (this.keys['ArrowDown'] || this.keys['KeyS']) {
            this.targetPitch += step * deltaTime;
        }
        if (this.keys['ArrowLeft'] || this.keys['KeyA']) {
            this.targetRoll += step * deltaTime;
        }
        if (this.keys['ArrowRight'] || this.keys['KeyD']) {
            this.targetRoll -= step * deltaTime;
        }
        const maxRad = THREE.MathUtils.degToRad(this.options.maxTiltDeg);
        this.targetPitch = THREE.MathUtils.clamp(this.targetPitch, -maxRad, maxRad);
        this.targetRoll = THREE.MathUtils.clamp(this.targetRoll, -maxRad, maxRad);
    }

    updateTilt(deltaTime) {
        // 如果有外部输入（手势），优先使用
        if (this.externalPitch !== null && this.externalRoll !== null) {
            this.targetPitch = this.externalPitch;
            this.targetRoll = this.externalRoll;
        } else {
            // 否则混合键盘和 DeviceOrientation
            this.updateTiltFromKeyboard(deltaTime);
        }

        const smoothing = 8;
        this.pitch += (this.targetPitch - this.pitch) * Math.min(1, smoothing * deltaTime);
        this.roll += (this.targetRoll - this.roll) * Math.min(1, smoothing * deltaTime);
        
        this.boardGroup.rotation.x = this.pitch;
        this.boardGroup.rotation.z = this.roll;
    }

    updateBall(deltaTime) {
        if (this.ballState === 'falling') {
            this.ballMesh.position.y -= 3 * deltaTime;
            if (this.ballMesh.position.y < -2) {
                if (typeof this.options.onFall === 'function') {
                    this.options.onFall();
                }
                this.resetBall();
            }
            return;
        }
        if (this.ballState === 'finished') {
            return;
        }

        const g = this.options.gravity;
        const strength = this.options.tiltStrength;
        const ax = g * Math.sin(this.roll) * strength;
        const az = g * Math.sin(this.pitch) * strength;

        this.ballVel.x += ax * deltaTime;
        this.ballVel.y += az * deltaTime;

        const damping = this.options.damping;
        const dampingFactor = Math.pow(damping, deltaTime * 60);
        this.ballVel.multiplyScalar(dampingFactor);

        const nextPos = this.ballPos.clone().addScaledVector(this.ballVel, deltaTime);

        const halfW = this.boardWidth / 2 - this.ballRadius;
        const halfH = this.boardHeight / 2 - this.ballRadius;

        if (nextPos.x < -halfW) {
            nextPos.x = -halfW;
            if (this.ballVel.x < 0) this.ballVel.x *= -0.4;
        } else if (nextPos.x > halfW) {
            nextPos.x = halfW;
            if (this.ballVel.x > 0) this.ballVel.x *= -0.4;
        }

        if (nextPos.y < -halfH) {
            nextPos.y = -halfH;
            if (this.ballVel.y < 0) this.ballVel.y *= -0.4;
        } else if (nextPos.y > halfH) {
            nextPos.y = halfH;
            if (this.ballVel.y > 0) this.ballVel.y *= -0.4;
        }

        this.resolveWallCollisions(nextPos);

        this.ballPos.copy(nextPos);
        this.ballMesh.position.x = this.ballPos.x;
        this.ballMesh.position.z = this.ballPos.y;

        this.checkHoleCollision();
        this.checkGoal();
    }

    resolveWallCollisions(nextPos) {
        const radius = this.ballRadius;
        this.walls.forEach((w) => {
            const minX = w.x - w.halfX;
            const maxX = w.x + w.halfX;
            const minZ = w.z - w.halfZ;
            const maxZ = w.z + w.halfZ;

            const closestX = THREE.MathUtils.clamp(nextPos.x, minX, maxX);
            const closestZ = THREE.MathUtils.clamp(nextPos.y, minZ, maxZ);

            const dx = nextPos.x - closestX;
            const dz = nextPos.y - closestZ;
            const distSq = dx * dx + dz * dz;
            const radiusSq = radius * radius;

            if (distSq < radiusSq && distSq > 0) {
                const dist = Math.sqrt(distSq);
                const nx = dx / dist;
                const nz = dz / dist;
                const penetration = radius - dist;
                nextPos.x += nx * penetration;
                nextPos.y += nz * penetration;
                const vn = this.ballVel.x * nx + this.ballVel.y * nz;
                if (vn < 0) {
                    const bounce = 0.5;
                    this.ballVel.x -= (1 + bounce) * vn * nx;
                    this.ballVel.y -= (1 + bounce) * vn * nz;
                }
            }
        });
    }

    checkHoleCollision() {
        if (this.ballState !== 'moving') return;
        const radius = this.ballRadius;
        for (let i = 0; i < this.holes.length; i++) {
            const h = this.holes[i];
            const dx = this.ballPos.x - h.x;
            const dz = this.ballPos.y - h.z;
            const dist = Math.sqrt(dx * dx + dz * dz);
            if (dist < h.radius - radius * 0.4) {
                this.ballState = 'falling';
                this.ballVel.set(0, 0);
                return;
            }
        }
    }

    checkGoal() {
        if (!this.goalArea || this.ballState !== 'moving') return;
        const g = this.goalArea;
        const dx = this.ballPos.x - g.x;
        const dz = this.ballPos.y - g.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < g.radius) {
            this.ballState = 'finished';
            this.isFinished = true;
            if (typeof this.options.onReachGoal === 'function') {
                this.options.onReachGoal();
            }
        }
    }

    resetBall() {
        const startZ = -this.boardHeight / 2 + 1.2;
        this.ballPos.set(0, startZ);
        this.ballVel.set(0, 0);
        this.ballMesh.position.set(0, this.ballRadius + 0.1, startZ);
        this.ballState = 'moving';
        this.isFinished = false;
    }

    setPaused(paused) {
        this.isPaused = paused;
        if (paused) {
            this.clock.stop();
        } else {
            this.clock.start();
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        const deltaTime = this.clock.getDelta();
        if (!this.isPaused) {
            this.updateTilt(deltaTime);
            this.updateBall(deltaTime);
        }
        this.renderer.render(this.scene, this.camera);
    }

    dispose() {
        window.removeEventListener('resize', this.handleResize);
        window.removeEventListener('deviceorientation', this.handleOrientation);
        window.removeEventListener('keydown', this.handleKeyDown);
        window.removeEventListener('keyup', this.handleKeyUp);
        this.renderer.dispose();
    }
}

