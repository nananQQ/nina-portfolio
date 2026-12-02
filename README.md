# Nina’s Wonderland

**[打开在线作品集 / Visit the portfolio](https://nananqq.github.io/nina-portfolio/)**

齐楠（Nina Qi）的中英文个人作品集。在三维小岛右上角切换中英文，可继续查看当前展区。

## 本地运行

需要 Node.js 20.19 或更高版本。

```bash
npm ci
npm test
npm run dev
```

中文内容在 `src/portfolio.json`，英文内容在 `src/portfolio.en.json`，项目图片在 `public/assets/`。直接打开 `/?lang=en` 可进入英文小岛。

## GitHub Pages

执行 `npm run build`，将 `dist/` 中的文件同步到 `docs/`，保留空白的 `docs/.nojekyll`，再提交源码和构建产物。发布源为 `main` 分支的 `/docs`。
