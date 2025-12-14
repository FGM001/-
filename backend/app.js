const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');
const path = require('path');
const { sequelize, testConnection, syncModels } = require('./config/database');

// 加载环境变量
dotenv.config();

// 创建Express应用
const app = express();

// 配置中间件
app.use(helmet());

// 配置CORS，支持多环境和多域名
const corsOptions = {
  credentials: true,
  optionsSuccessStatus: 200
};

// 从环境变量获取允许的域名，支持多个域名用逗号分隔
const allowedOrigins = process.env.CORS_ALLOWED_ORIGINS 
  ? process.env.CORS_ALLOWED_ORIGINS.split(',') 
  : ['http://localhost:3000', 'http://127.0.0.1:3000'];

// 动态配置CORS中间件
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  next();
});
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 配置静态文件服务
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/static', express.static(path.join(__dirname, 'static')));

// 配置速率限制
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 100, // 每个IP最多100个请求
  message: {
    success: false,
    message: '请求过于频繁，请稍后再试'
  }
});
app.use('/api', limiter);

// 测试数据库连接
async function startServer() {
  try {
    await testConnection();
    await syncModels();
    
    // 加载路由
    const userRoutes = require('./routes/userRoutes');
    const musicRoutes = require('./routes/musicRoutes');
    const adRoutes = require('./routes/adRoutes');
    const earningsRoutes = require('./routes/earningsRoutes');
    const adminRoutes = require('./routes/adminRoutes');
    
    // 注册路由
    app.use('/api/users', userRoutes);
    app.use('/api/music', musicRoutes);
    app.use('/api/ad', adRoutes);
    app.use('/api/earnings', earningsRoutes);
    app.use('/api/admin', adminRoutes);
    
    // 健康检查路由
    app.get('/api/health', (req, res) => {
      res.json({
        success: true,
        message: '服务运行正常',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
      });
    });
    
    // 404处理
    app.use('*', (req, res) => {
      res.status(404).json({
        success: false,
        message: '接口不存在'
      });
    });
    
    // 错误处理中间件
    app.use((err, req, res, next) => {
      console.error(err.stack);
      res.status(500).json({
        success: false,
        message: process.env.NODE_ENV === 'development' ? err.message : '服务器内部错误'
      });
    });
    
    // 启动服务器
    const PORT = process.env.PORT || 8000;
    const HOST = process.env.HOST || '0.0.0.0';
    
    app.listen(PORT, HOST, () => {
      console.log(`服务器运行在 http://${HOST}:${PORT}`);
      console.log(`API文档地址: http://${HOST}:${PORT}/api/health`);
    });
  } catch (error) {
    console.error('启动服务器失败:', error);
    process.exit(1);
  }
}

// 启动服务器
startServer();

// 处理未捕获的异常
process.on('uncaughtException', (err) => {
  console.error('未捕获的异常:', err);
  process.exit(1);
});

// 处理未处理的Promise拒绝
process.on('unhandledRejection', (reason, promise) => {
  console.error('未处理的Promise拒绝:', reason);
  process.exit(1);
});