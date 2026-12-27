# 算法可视化 · algo-visualizer

零依赖、零构建的排序与寻路算法可视化。原生 JavaScript（ES Modules）+ Canvas + 少量 CSS，
用任意静态服务器打开 `index.html` 即可运行，可以直接部署到 GitHub Pages。

| 排序模式 | 寻路模式 |
| --- | --- |
| ![排序模式](docs/sorting.png) | ![寻路模式](docs/pathfinding.png) |

## 功能

### 排序

- 6 种算法：冒泡、选择、插入、快速、归并、堆排序。
- 柱状图动画：正在比较的元素高亮为橙色，正在交换 / 写入的元素高亮为红色，
  已就位的元素变绿，快速排序的枢轴为紫色。
- 可调数组规模（10–200）与动画速度（1–100）。
- 按钮：随机生成、开始 / 暂停、单步、重置。
- 实时统计：比较次数、交换 / 写入次数、耗时、步骤进度。
- 右侧卡片显示当前算法的简介与时间 / 空间复杂度、稳定性。

### 寻路

- 4 种算法：BFS、DFS、A*、Dijkstra。
- 可调行列的网格（5–40 行 × 5–60 列）。
- 鼠标 / 手指拖拽画墙或擦除；绿色起点与红色终点都可以拖动。
- 动画展示访问顺序（蓝色为待访问、紫色为已访问）与最终路径（黄色）。
- 统计：访问节点数、路径长度、耗时、状态、墙数、网格尺寸。
- 支持随机迷宫（递归分割，保证连通）与随机障碍。

### 交互

- 深色 / 浅色主题切换，选择保存在 `localStorage`。
- 窗口缩放自适应（`ResizeObserver` + 设备像素比）。
- 触摸设备可用：画布使用 Pointer Events，并禁用默认手势。

## 运行方式

本项目使用 ES Modules，**不能直接双击 `index.html`**（浏览器会拒绝 `file://` 下的模块请求），
需要通过任意静态服务器访问：

```bash
# 方式一：自带的零依赖服务器（Node.js >= 18）
npm start            # http://127.0.0.1:5173/
node tools/serve.mjs 8080   # 换端口

# 方式二：任何静态服务器都可以
python -m http.server 5173
npx serve .
```

项目没有 `dependencies`，不需要 `npm install`。

## 快捷键

| 按键 | 作用 |
| --- | --- |
| `空格` | 开始 / 暂停（播放结束后变为"重新开始"） |
| `R` | 重置（排序回到原始数组；寻路清空搜索结果，墙保留） |
| `N` | 换随机数据（排序重新生成数组；寻路重新生成随机迷宫） |
| `1` | 切换到排序模式 |
| `2` | 切换到寻路模式 |

焦点在 `<select>` 或文本输入框里时不会拦截按键，避免影响下拉框。

## 目录结构

```
algo-visualizer/
├── index.html                 # 页面骨架与控件
├── styles/main.css            # 主题变量与响应式布局
├── src/
│   ├── main.js                # 入口：装配主题、模式切换、快捷键
│   ├── algorithms/            # 纯函数：只产出步骤序列，不依赖 DOM
│   │   ├── sorting.js         # 6 种排序 + 回放 / 统计 / 校验
│   │   └── pathfinding.js     # 4 种寻路 + 网格工具 + 迷宫生成
│   ├── render/                # 只负责画 Canvas
│   │   ├── palette.js
│   │   ├── sortingRenderer.js
│   │   └── pathfindingRenderer.js
│   └── ui/                    # 控件与状态
│       ├── player.js          # 通用步骤播放器（节奏、暂停、单步）
│       ├── sortingController.js
│       ├── pathfindingController.js
│       ├── shortcuts.js       # 快捷键映射（纯函数）
│       ├── theme.js           # 主题切换 + localStorage
│       └── info.js            # 算法说明卡片
├── test/                      # node --test 单元测试
│   ├── sorting.test.js
│   ├── pathfinding.test.js
│   └── shortcuts.test.js
├── tools/serve.mjs            # 零依赖静态服务器（仅本地预览用）
├── docs/                      # 截图
├── .github/workflows/ci.yml   # Node 20 / 22 跑 npm test
├── package.json
├── LICENSE
└── .gitignore
```

### 为什么把"步骤生成"和"渲染"分开

算法模块是纯函数：`generateSteps(algorithmId, array)` 只返回
`{ type: 'compare' | 'swap' | 'write' | 'sorted' | 'pivot' | 'range', ... }` 这样的步骤序列，
`findPath(algorithmId, grid, start, goal)` 只返回
`{ type: 'frontier' | 'visit' | 'path', cell }` 这样的步骤序列。
它们不碰 DOM，也不需要 Canvas，因此可以直接用 `node --test` 验证：
把步骤回放到数组上必须得到有序数组，路径必须合法、不穿墙、A* 与 BFS 的路径长度必须一致。
渲染层只做一件事：把当前状态画出来。

## 测试

```bash
npm test          # 等价于 node --test
```

共 37 个用例，覆盖：

- 排序：6 种算法在 0–200 规模随机数组上的正确性、步骤序列合法性（索引不越界、类型已知）、
  不修改入参、确定性、结束时全部标记为已排序、各算法的计数特征。
- 寻路：空网格最短路径、有墙网格上 A* / Dijkstra 与 BFS 路径长度一致、不可达时返回未找到、
  起点终点在墙上或越界、起点等于终点、DFS 路径合法、迷宫连通且可复现。
- 快捷键映射。

## 部署到 GitHub Pages

1. 把本目录推送到 GitHub 仓库（`main` 分支）。
2. 打开仓库 **Settings → Pages**。
3. **Build and deployment** 的 **Source** 选择 **Deploy from a branch**。
4. **Branch** 选择 `main`、目录选择 `/ (root)`，点击 **Save**。
5. 等待一两分钟后访问 `https://<你的用户名>.github.io/<仓库名>/`。

项目全部使用相对路径，没有 CDN、外部字体或外部脚本，因此不需要任何构建步骤。
如果仓库是用户主页仓库（`<用户名>.github.io`），则直接访问 `https://<你的用户名>.github.io/`。

## 已知限制

- 寻路只支持四方向移动、每步代价为 1 的网格；Dijkstra 在这里与 BFS 结果相同，
  差别只在搜索顺序（它演示的是带优先队列的写法）。
- 递归分割迷宫会保护起点 / 终点以及每条墙缺口两侧的格子，因此墙上可能多出几个小缺口。
- 排序动画的"耗时"是动画回放的实际耗时，不是算法本身的执行时间。
- 键盘快捷键在焦点位于 `<select>` 时不生效。

## 许可证

[MIT](LICENSE) © 2026 wwwqqs37
