# 🚀 发布到 GitHub & dsh-market 操作指南

本压缩包解压后即为一个完整的、可直接推送的标准 DeepSeek Harness (`dsh.bundle`) 插件仓库。

## 第 1 步：创建 GitHub 公开仓库并推送

1. 在 GitHub 上新建公开仓库：**`https://github.com/Daoguang-Polimi/dsh-ski-pet`**（不要勾选初始化 README / LICENSE，保持空仓库）。
2. 在本地解压后的 `dsh-ski-pet-repo` 目录运行：

```bash
npm test
git init -b main
git add .
git commit -m "feat: initial release of dsh-ski-pet (19 VP9-Alpha animations)"
git remote add origin https://github.com/Daoguang-Polimi/dsh-ski-pet.git
git push -u origin main
```

## 第 2 步：（可选但推荐）发布到 npm

发布到 npm 后，用户在 `dsh-market` 安装时无需额外构建授权：

```bash
npm login
npm publish --access public
```

## 第 3 步：等待 24 小时后向 `awesome-dsh-plugin` 提 PR 上架 `dsh-market`

> `awesome-dsh-plugin` 的 CI 会校验仓库创建时间满 1 天（24 小时），因此建库满 24 小时后再提 PR 即可一次通过。

1. Fork [awesome-dsh-plugin/awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)。
2. 将本仓库中的 `pr-submission/Daoguang-Polimi__dsh-ski-pet.yml` 复制到该 Fork 仓库的：
   `data/plugins/Daoguang-Polimi__dsh-ski-pet.yml`
   （**不要**手动修改 README，合并后会自动生成。）
3. 提交 Pull Request；CI 通过并合并后，`dsh-market`（dshmarket.com 与 DSH 内置插件市场）通常会在 1 天内自动收录显示。
