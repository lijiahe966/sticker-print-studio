# Sticker Print Studio（贴纸印刷批量出图工具）

> 面向贴纸 / POD（按需打印）卖家的免费、私密、纯浏览器批量出图工具。
> 精确成品尺寸、出血与安全线、DPI 不足提醒、文件命名模板与 ZIP 打包导出——**图片完全不上传**。

[![CI](https://github.com/lijiahe966/sticker-print-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/lijiahe966/sticker-print-studio/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

**[▶ 打开在线工具](https://lijiahe966.github.io/sticker-print-studio/)** · [English](./README.md)

![界面截图](./docs/screenshot.png)

---

## 为什么做这个

给贴纸商品做印刷文件时，往往要在设计软件里重复同样的操作：按不同模切尺寸缩放、
加出血、检查分辨率、改文件名、再一张张导出。而多数在线"批量改图"工具还要求把
原稿上传到对方服务器。

Sticker Print Studio 把这些步骤全部放到你的浏览器本地完成：

- **批量队列**：一次拖入多张 PNG / JPG / WebP，用同一套参数统一处理。
- **印刷画布**：成品尺寸、每边出血、安全边距，支持 150 / 300 / 600 DPI。
- **适配模式**：`contain`（完整图案放进成品区）、`cover`（铺满出血并裁切溢出）、`stretch`（拉伸填满）。
- **实时辅助线**：预览出血线、裁切线、安全线；辅助线不会被画进导出文件。
- **DPI 提醒**：根据原图像素和成品尺寸估算有效 PPI，分辨率不足时给出警告。
- **背景处理**：模切贴纸可保留透明背景，也可填充纯色；导出 JPG 时自动补底。
- **命名模板**：支持 `{name}`、`{w}`、`{h}`、`{dpi}`、`{format}`、`{index}`、`{date}`，重名自动编号。
- **一键 ZIP**：内置零依赖 ZIP 打包，批量导出为一个压缩包。
- **记住设置**：上次使用的参数保存在本地 `localStorage`。

无需注册、无水印、无服务端图像处理。

## 快速开始

### 在线使用

最新版本通过 GitHub Pages 发布：

<https://lijiahe966.github.io/sticker-print-studio/>

### 本地运行

项目是纯静态站点，**没有构建步骤，也没有运行时依赖**。

```bash
# 进入项目目录
python3 -m http.server 8080
# 浏览器打开 http://localhost:8080
```

macOS 也可以双击 `start.command` 启动。

> 直接用 `file://` 双击打开 `index.html` 时，部分浏览器会因 ES 模块的安全策略
> 拦截加载；用上面的本地 HTTP 服务打开即可。

## 使用步骤

1. 拖入图片，或点击 **Try a generated sample** 生成一张示例图。
2. 选择尺寸预设，或手动填写成品尺寸、出血和安全边距。
3. 选择适配方式、背景和导出格式。
4. 对照预览辅助线和 DPI 提示确认效果。
5. 导出当前图片，或点击 **Export all as ZIP** 批量导出。

文件名按模板生成，例如：

```
{name}_{w}x{h}_{dpi}dpi  →  cat_3x3_300dpi.png
```

## 尺寸预设

内置常见模切贴纸尺寸（1–4 英寸）和常见纸张尺寸（US Letter、A4、A3）。
这些只是通用起点，可在 [`src/lib/presets.js`](./src/lib/presets.js) 中查看或补充。

> ⚠️ **印刷免责声明**：内置预设**并非**任何印厂或平台的官方规格。正式付费印刷前，
> 请务必与印厂或平台模板核对成品尺寸、出血、安全边距、色彩模式与分辨率。

## 运行测试

核心几何、命名与 ZIP 逻辑均为纯模块，并带有单元测试：

```bash
npm test
# 或 node --test
```

## 路线图

- [ ] 带裁切线的 PDF/X 导出
- [ ] PNG 导出时写入 DPI 元数据（pHYs）
- [ ] 更多电商平台 / 印厂尺寸预设
- [ ] 界面国际化（中文 / Español / Deutsch）
- [ ] 可监听文件夹的本地 CLI 批量模式
- [ ] 大批次 Web Worker 处理

欢迎在 [Issues](https://github.com/lijiahe966/sticker-print-studio/issues) 提出需求。

## 许可证

[MIT](./LICENSE) © Jiahe Li
