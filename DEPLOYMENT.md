# 🚀 Aliyun ESA Deployment Guide

This guide explains how to deploy the **Labyrinth (3D 滚球迷宫)** game to Aliyun ESA (Edge Side Acceleration).

## 🔍 Architecture Overview

This project uses a modern web stack optimized for edge deployment:
- **Frontend**: Vanilla JS + Three.js (No heavy framework overhead)
- **AI**: Client-side MediaPipe (Runs in browser, no backend API needed)
- **Assets**: Minimal static assets, optimized for fast loading

## 📋 Pre-Deployment Checklist

### 1. Update Dependencies
```bash
# Ensure you have the dependencies installed
npm install
```

### 2. Build for Production
```bash
# Clean build
# Windows:
rd /s /q dist
# Linux/Mac:
# rm -rf dist/

npm run build
```

### 3. Test Locally
```bash
# Test production build
npm run preview
```

## 🌐 Aliyun ESA Configuration

### 1. ESA Configuration File
Ensure `esa.jsonc` is properly configured in the root directory:
```json
{
    "build": {
        "command": "npm run build"
    },
    "assets": {
        "directory": "dist"
    },
    "routes": [
        {
            "src": ".*",
            "dest": "/index.html"
        }
    ]
}
```

### 2. HTTPS Requirements
**Critical**: The **Hand Gesture Control** feature requires Camera access, which is only allowed over **HTTPS** in production environments.

- ✅ **Correct**: `https://your-domain.com`
- ❌ **Wrong**: `http://your-domain.com`

Ensure your Aliyun ESA domain has an SSL certificate configured.

## 🚀 Deployment Steps

### Step 1: Build the Project
```bash
npm install
npm run build
```
This will generate the `dist/` directory containing the optimized game.

### Step 2: Upload to Aliyun ESA
1. **Login** to Aliyun ESA Console
2. **Create/Select** your application
3. **Upload** the contents of the `dist/` folder
4. **Configure** the root directory if necessary

### Step 3: Verify Features
After deployment, check the following:
1. **Loading**: Does the 3D scene load quickly?
2. **Camera**: Does the browser prompt for camera permission? (Requires HTTPS)
3. **Controls**:
   - Desktop: Does hand tracking work? Do WASD keys work?
   - Mobile: Does device tilting work? (Note: iOS 13+ requires permission click)

## 🔧 Troubleshooting

- **Camera not working**: Check if you are using HTTPS. Check browser console for permission errors.
- **Slow loading**: Check Network tab. The `wasm` files for MediaPipe and Three.js textures should be cached.
