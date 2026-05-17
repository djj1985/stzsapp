# 在线 APK 构建服务

如果你没有 Android Studio，可以使用以下在线服务构建 APK：

## 推荐服务

### 1. WebViewGold (付费，最简单)
网址：https://webviewgold.com/

**步骤：**
1. 注册账号
2. 创建新项目
3. 上传 `www` 目录中的所有 HTML 文件
4. 配置应用名称、包名、图标
5. 点击构建，下载 APK

**优点：** 简单快速，无需技术知识
**缺点：** 需要付费（约$39）

### 2. Median.co (原 GoNative)
网址：https://median.co/

**步骤：**
1. 免费试用
2. 输入你的网页 URL 或上传 HTML 文件
3. 配置应用设置
4. 下载 APK

**优点：** 专业可靠
**缺点：** 免费版本有限制

### 3. AppsGeyser (免费)
网址：https://appsgeyser.com/

**步骤：**
1. 选择 "Website" 模板
2. 上传 HTML 文件或提供 URL
3. 配置应用信息
4. 下载 APK

**优点：** 完全免费
**缺点：** 可能包含广告

### 4. Thunkable
网址：https://thunkable.com/

**步骤：**
1. 注册账号
2. 使用 WebView 组件
3. 指向你的 HTML 文件
4. 构建 APK

**优点：** 可视化拖拽
**缺点：** 需要学习平台

## 使用本地文件的方法

对于需要上传 HTML 文件的服务：

1. **打包 HTML 文件**
   ```bash
   cd /workspace/android-app
   zip -r www.zip app/src/main/assets/www/
   ```

2. **上传到服务**
   - 上传 `www.zip` 文件

3. **配置应用**
   - 应用名称：简约刷题
   - 包名：com.quiz.app
   - 版本号：1.0.0

## 推荐的配置

```
应用名称：简约刷题
包名：com.quiz.app
版本：1.0.0
最低 Android 版本：Android 5.0 (API 21)
权限：
  - 网络访问 (INTERNET)
  - 存储访问 (READ/WRITE_EXTERNAL_STORAGE)
```

## 注意事项

- 确保启用 JavaScript
- 确保启用 LocalStorage
- 允许 HTTP 明文流量（如果使用本地文件）
- 禁用广告（如果服务支持）

## 测试 APK

构建完成后，在真机上测试：
1. 传输 APK 到手机
2. 允许"未知来源"安装
3. 安装并测试所有功能
4. 确保题库数据能正常保存
