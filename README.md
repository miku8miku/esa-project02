# The Labyrinth 🌀

A modern 3D web labyrinth game powered by Three.js and MediaPipe. Supports Keyboard, Mobile Gyroscope, and **AI Hand Gesture Control**!

## 🎮 How to Play

The goal is simple: Guide the steel ball through the maze by tilting the board, avoiding traps (holes), and reaching the **Green Goal Zone**.

### 🕹️ 3 Ways to Control

The game automatically detects your environment and provides the best control method:

#### 1. 👋 AI Hand Gesture Control (Recommended for Desktop/Laptop)
Control the maze without touching the keyboard using your webcam!
- **How to enable**: Allow camera access when prompted.
- **How to control**: Your hand acts as a virtual joystick.
  - **Move Hand Up** -> Tilt Forward (Ball rolls forward)
  - **Move Hand Down** -> Tilt Backward (Ball rolls backward)
  - **Move Hand Left** -> Tilt Left (Ball rolls left)
  - **Move Hand Right** -> Tilt Right (Ball rolls right)
- **Visual Feedback**: A pink trail follows your hand movement on screen.

#### 2. 📱 Mobile Tilt (Phone/Tablet)
Use your device's gyroscope for a realistic physical experience.
- **How to control**: Tilt your phone like a real wooden maze board.
  - **Tilt Forward/Back** -> Controls Pitch
  - **Tilt Left/Right** -> Controls Roll

#### 3. ⌨️ Keyboard Control (Fallback)
- `W` / `Up Arrow`: Tilt Forward
- `S` / `Down Arrow`: Tilt Backward
- `A` / `Left Arrow`: Tilt Left
- `D` / `Right Arrow`: Tilt Right
- `Space`: Pause/Resume Game

## 🛠️ Tech Stack

This project demonstrates a mix of modern web technologies:

- **Rendering**: [Three.js](https://threejs.org/) - High-performance 3D scene, lighting, and materials.
- **AI Vision**: [MediaPipe](https://developers.google.com/mediapipe) - Real-time hand landmark detection.
- **Physics**: Custom lightweight physics engine simulating gravity on inclined planes, friction, and elastic collisions.
- **Build Tool**: [Vite](https://vitejs.dev/) - Fast development experience.

## 📂 Project Structure

```
src/
├── components/
│   ├── LabyrinthScene.js    # Core game scene (3D rendering, physics, maze generation)
│   ├── ModernHandTracker.js # MediaPipe hand tracking wrapper
│   ├── TrailRenderer.js     # 2D Canvas rendering for hand trails
│   └── ScoreSystem.js       # Scoring and timing system
├── utils/
│   └── AudioManager.js      # Sound effects management
└── index.js                 # Game entry point and main loop
```

## 🚀 Quick Start

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start Development Server**
   ```bash
   npm run dev
   ```
   Open your browser and visit the local address (usually `http://localhost:5173`).

3. **Build for Production**
   ```bash
   npm run build
   ```

## 📝 License

MIT License
