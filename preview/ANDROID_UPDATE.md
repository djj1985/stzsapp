# 安卓端更新说明

## 修复内容 (2026-05-17)

### 1. 修复上传题库 Bug
- ✅ 添加存储权限请求 (READ/WRITE_EXTERNAL_STORAGE)
- ✅ 实现文件选择器回调处理
- ✅ 支持将上传的题库文件保存到应用目录
- ✅ 添加 `AndroidApp` JS 接口供网页调用

### 2. 同步错题/收藏夹隔离修复
- ✅ 使用 `quiz_mistakes_{bankId}` 隔离存储
- ✅ 使用 `quiz_favorites_{bankId}` 隔离存储
- ✅ 所有跳转链接传递 `bank` 参数
- ✅ 与网页端保持一致的数据隔离逻辑

### 3. 在线热更新功能
- ✅ 启动时自动检查远程 `version.txt`
- ✅ 发现新版本自动下载 HTML/JS/CSS 文件
- ✅ 更新完成后自动重启 WebView
- ✅ 静默失败，不影响离线使用

## 新版本 APK 下载

**https://8080-3ded273871bd0e30.monkeycode-ai.online/quiz-app-fixed.apk**

- 大小：19MB
- 版本：1.0.1 (20260517-fix-upload-bug)
- 更新内容：修复上传题库 Bug + 热更新功能

## 热更新包下载

已安装用户会自动下载更新包：

**https://8080-3ded273871bd0e30.monkeycode-ai.online/www-update.zip**

- 大小：8.7MB
- 包含：所有 HTML/JS/CSS 文件
- 更新方式：应用启动时自动检测并下载

## 更新流程

### 方案 A: 重新安装 APK（推荐）
1. 下载 `quiz-app-fixed.apk`
2. 卸载旧版本（可选，保留数据）
3. 安装新版本
4. 打开应用，自动下载最新资源

### 方案 B: 自动热更新（现有用户）
1. 打开现有版本应用
2. 应用启动时自动检查 `version.txt`
3. 发现新版本自动下载 `www-update.zip`
4. 解压到 `filesDir/quiz_app_data`
5. 重启 WebView 加载新版本

## 技术实现

### 权限请求
```kotlin
ActivityCompat.requestPermissions(
    this,
    arrayOf(
        Manifest.permission.READ_EXTERNAL_STORAGE,
        Manifest.permission.WRITE_EXTERNAL_STORAGE
    ),
    STORAGE_PERMISSION_CODE
)
```

### 文件选择处理
```kotlin
webView.webChromeClient = object : WebChromeClient() {
    override fun onShowFileChooser(...) {
        // 打开文件选择器
        // 回调 filePathCallback
    }
}
```

### 热更新检查
```kotlin
private fun checkForUpdates() {
    val remoteVersion = download("$REMOTE_BASE_URL/version.txt")
    val localVersion = readLocalVersion()
    if (remoteVersion != localVersion) {
        downloadUpdate(remoteVersion)
    }
}
```

### 数据存储
- 动态资源：`filesDir/quiz_app_data/`
- 版本号：`filesDir/version.txt`
- localStorage: 继续使用 WebView 内置

## 版本历史

| 版本 | 日期 | 说明 |
|------|------|------|
| 1.0.1 | 2026-05-17 | 修复上传题库 Bug，添加热更新 |
| 1.0.0 | 2026-05-17 | 初始版本 |

## 注意事项

1. **首次启动**：需要授予存储权限以上传题库
2. **离线使用**：即使不更新也能正常使用本地资源
3. **数据保留**：localStorage 数据不受更新影响
4. **网络要求**：热更新需要网络连接

## 开发说明

### 构建新 APK
```bash
cd /workspace/android-app
export ANDROID_HOME=/root/android-sdk
gradle assembleDebug
```

输出：`app/build/outputs/apk/debug/app-debug.apk`

### 更新资源文件
```bash
# 复制最新 HTML/JS/CSS
cp /workspace/preview/*.html android-app/app/src/main/assets/www/
cp /workspace/preview/js/*.js android-app/app/src/main/assets/www/js/
cp /workspace/preview/css/*.css android-app/app/src/main/assets/www/css/

# 重新打包
cd android-app/app/src/main/assets/www
zip -r ../../../../www-update.zip .
```

### 更新版本号
```bash
echo "YYYYMMDD-description" > /workspace/version.txt
```
