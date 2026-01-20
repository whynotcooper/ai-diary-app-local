# AI Diary - 本地部署指南

这是 AI Diary 应用的完整本地部署指南。所有服务都在您的本地电脑上运行。

## 📋 前置要求

### 系统要求
- **操作系统**: Windows 10+, macOS 10.15+, Linux
- **内存**: 至少 4GB RAM
- **磁盘空间**: 至少 5GB

### 需要安装的软件
1. **Node.js** (v18+) - https://nodejs.org/
2. **MySQL** (v8.0+) - https://dev.mysql.com/downloads/mysql/
3. **Git** - https://git-scm.com/

## 🚀 快速开始（5 步）

### 1️⃣ 克隆项目

```bash
git clone https://github.com/whynotcooper/ai-diary-app-local.git
cd ai-diary-app-local
```

### 2️⃣ 配置环境变量

复制示例配置文件：

```bash
cp .env.local.example .env.local
```

编辑 `.env.local`，填入您的配置：

```env
# 数据库
DATABASE_URL=mysql://root:your_password@localhost:3306/ai_diary

# 微信登录（已预填）
WECHAT_APP_ID=wx5414db3948795aa4
WECHAT_APP_SECRET=1741cb08a6265319701a3a4f1ac7d07a

# DeepSeek API（已预填）
DEEPSEEK_API_KEY=sk-b4db3b38f5c04629abbf4e277ed41dbe
```

### 3️⃣ 安装依赖

```bash
npm install -g pnpm
pnpm install
```

### 4️⃣ 初始化数据库

```bash
# 创建数据库
mysql -u root -p
# 输入密码后，执行：
# CREATE DATABASE ai_diary;
# EXIT;

# 运行迁移
pnpm db:push
```

### 5️⃣ 启动应用

```bash
pnpm dev
```

打开浏览器访问：**http://localhost:3000**

## 📂 详细配置说明

### 数据库配置

#### Windows 用户

1. 下载 MySQL 安装程序：https://dev.mysql.com/downloads/mysql/
2. 安装时记住 root 密码
3. 验证安装：
   ```bash
   mysql -u root -p
   ```

#### macOS 用户

```bash
# 使用 Homebrew
brew install mysql
brew services start mysql

# 设置 root 密码
mysql -u root
ALTER USER 'root'@'localhost' IDENTIFIED BY 'your_password';
EXIT;
```

#### Linux 用户

```bash
sudo apt-get install mysql-server
sudo service mysql start
```

### 创建数据库

```bash
mysql -u root -p
```

输入密码后：

```sql
CREATE DATABASE ai_diary;
SHOW DATABASES;
EXIT;
```

### 微信登录配置

微信登录已预配置，但本地开发有限制：

1. **本地测试**：使用 ngrok 进行内网穿透
   ```bash
   # 安装 ngrok
   npm install -g ngrok
   
   # 启动穿透
   ngrok http 3000
   ```

2. **获取公网 URL**：例如 `https://abc123.ngrok.io`

3. **在微信开放平台配置**：
   - 授权回调域名：`abc123.ngrok.io`

### DeepSeek API 配置

API 密钥已预配置。如需更换：

1. 访问：https://platform.deepseek.com/
2. 获取新的 API Key
3. 更新 `.env.local` 中的 `DEEPSEEK_API_KEY`

## 📁 项目结构

```
ai-diary-app-local/
├── client/                 # 前端代码
│   ├── src/
│   │   ├── pages/         # 页面组件
│   │   ├── components/    # UI 组件
│   │   └── App.tsx        # 主应用
│   └── index.html
├── server/                # 后端代码
│   ├── routers.ts         # API 路由
│   ├── db.ts              # 数据库操作
│   ├── storage.ts         # 文件存储（本地）
│   ├── wechat-oauth.ts    # 微信登录
│   ├── deepseek-llm.ts    # AI 功能
│   └── _core/             # 核心功能
├── drizzle/               # 数据库配置
├── uploads/               # 文件存储目录
├── .env.local             # 环境变量（本地）
├── .env.local.example     # 环境变量模板
└── package.json
```

## 🛠️ 常用命令

```bash
# 启动开发服务器
pnpm dev

# 构建生产版本
pnpm build

# 启动生产服务器
pnpm start

# 运行测试
pnpm test

# 数据库迁移
pnpm db:push

# 代码格式化
pnpm format
```

## 🔧 开发工作流

### 修改前端代码

1. 编辑 `client/src/` 下的文件
2. 保存后自动热更新
3. 刷新浏览器查看效果

### 修改后端 API

1. 编辑 `server/routers.ts`
2. 服务器自动重启
3. 前端自动重新连接

### 修改数据库

1. 编辑 `drizzle/schema.ts`
2. 运行 `pnpm db:push`
3. 数据库表自动更新

## 🐛 常见问题

### Q: 启动时报错 "port 3000 already in use"

A: 端口被占用，改用其他端口：
```bash
PORT=3001 pnpm dev
```

### Q: 数据库连接失败

A: 检查以下几点：
1. MySQL 是否正在运行
2. `.env.local` 中的 `DATABASE_URL` 是否正确
3. 密码是否正确
4. 数据库 `ai_diary` 是否已创建

### Q: 微信登录不工作

A: 本地开发需要使用 ngrok 进行内网穿透：
```bash
ngrok http 3000
```

然后在微信开放平台配置返回的公网 URL。

### Q: 文件上传失败

A: 检查 `uploads/` 目录权限：
```bash
# Linux/macOS
chmod -R 755 uploads

# Windows 用户通常无需操作
```

### Q: 依赖安装失败

A: 清除缓存后重新安装：
```bash
pnpm install --force
```

### Q: 热更新不工作

A: 重启开发服务器：
```bash
# 停止当前服务（Ctrl+C）
# 重新启动
pnpm dev
```

## 📊 功能清单

- [x] 用户认证（微信登录）
- [x] 目标管理（创建、查看、更新）
- [x] AI 目标分析
- [x] AI 计划拆解
- [x] 每日打卡
- [x] 图片上传（本地存储）
- [x] AI 反思分析
- [x] 社区发帖
- [x] 评论和点赞
- [x] 用户个人中心

## 🚀 生产部署

当应用开发完成后，可以部署到生产环境：

### 构建应用

```bash
pnpm build
```

### 启动生产服务器

```bash
pnpm start
```

### 使用 PM2 管理进程

```bash
npm install -g pm2

# 启动应用
pm2 start dist/index.js --name "ai-diary"

# 查看日志
pm2 logs ai-diary

# 重启应用
pm2 restart ai-diary
```

## 📚 更多资源

- [Express 文档](https://expressjs.com/)
- [React 文档](https://react.dev/)
- [Drizzle ORM 文档](https://orm.drizzle.team/)
- [DeepSeek API 文档](https://platform.deepseek.com/docs)
- [微信开放平台](https://open.weixin.qq.com/)

## 💬 获取帮助

如遇问题，请：

1. 检查 `.env.local` 配置是否正确
2. 查看控制台错误日志
3. 确保所有依赖都已安装
4. 尝试清除缓存并重新启动

## 📝 许可证

MIT

---

**祝您使用愉快！如有问题，欢迎提出 Issue。**
