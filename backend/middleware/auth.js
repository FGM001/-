const jwt = require('jsonwebtoken');

/**
 * 验证JWT令牌中间件
 * @param {Object} req - 请求对象
 * @param {Object} res - 响应对象
 * @param {Function} next - 下一个中间件
 */
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ success: false, message: '未授权' });
  }
  
  const token = authHeader.split(' ')[1];
  
  // 验证JWT令牌，不使用默认密钥，确保使用环境变量配置
  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET 环境变量未配置');
    return res.status(500).json({ success: false, message: '服务器内部错误' });
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: '令牌无效或已过期' });
  }
};

/**
 * 生成JWT令牌
 * @param {Object} payload - 令牌负载
 * @returns {string} JWT令牌
 */
const generateToken = (payload) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET 环境变量未配置');
  }
  
  return jwt.sign(
    payload,
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

module.exports = {
  authenticateToken,
  generateToken
};
