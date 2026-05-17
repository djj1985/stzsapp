# 简约刷题 APK 构建指南

## 项目结构
```
android-app/
├── app/
│   ├── src/main/
│   │   ├── java/com/quiz/app/
│   │   │   └── MainActivity.kt
│   │   ├── assets/www/        # HTML 文件目录
│   │   ├── res/               # 资源文件
│   │   └── AndroidManifest.xml
│   └── build.gradle
├── build.gradle
├── settings.gradle
└── gradle.properties
```

## 构建方法

### 方法 1：使用 Android Studio（推荐）

1. **打开项目**
   - 启动 Android Studio
   - File → Open → 选择 `android-app` 目录

2. **等待 Gradle 同步**
   - 首次打开会自动下载依赖，可能需要几分钟

3. **构建 APK**
   - Build → Build Bundle(s) / APK(s) → Build APK(s)
   - 等待构建完成

4. **获取 APK**
   - APK 位置：`app/build/outputs/apk/debug/app-debug.apk`

### 方法 2：使用命令行

```bash
# 进入项目目录
cd android-app

# Linux/Mac
./gradlew assembleDebug

# Windows
gradlew.bat assembleDebug

# APK 输出位置
# app/build/outputs/apk/debug/app-debug.apk
```

## 安装 APK

```bash
# 连接设备后执行
adb install app/build/outputs/apk/debug/app-debug.apk
```

## 功能说明

- 基于 WebView 的混合应用
- 支持所有 HTML5 功能
- JavaScript 已启用
- LocalStorage 已启用
- 支持文件访问
- 支持网络请求（包括 HTTP）

## 自定义

### 修改应用名称
编辑 `app/src/main/res/values/strings.xml`

### 修改应用图标
替换 `app/src/main/res/mipmap-*/ic_launcher*.png`

### 修改包名
1. 修改 `app/build.gradle` 中的 `applicationId`
2. 修改 `app/src/main/AndroidManifest.xml` 中的 `package`
3. 移动 `MainActivity.kt` 到对应包目录

## 发布正式版

```bash
# 构建 Release 版本
./gradlew assembleRelease

# APK 位置
# app/build/outputs/apk/release/app-release.apk
```

## 技术支持

- Android Studio: https://developer.android.com/studio
- Gradle 构建: https://developer.android.com/studio/build
- WebView 文档: https://developer.android.com/guide/webapps/webview
