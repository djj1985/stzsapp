# 桌面端运行说明

## 本地运行

```bash
npm install
npm run desktop
```

## 说明

- 桌面端基于 Electron
- 直接加载本地 `index.html`
- 与网页端共用同一套题库解析逻辑 `js/quiz-parser.js`
- 本地存储继续使用浏览器 `localStorage`
