const express = require('express');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const { authenticateToken, generateToken } = require('../middleware/auth');
const router = express.Router();

/**
 * 验证管理员权限中间件
 */
const authenticateAdmin = (req, res, next) => {
  // 首先验证普通用户身份
  authenticateToken(req, res, () => {
    // 然后验证是否为管理员
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({
        success: false,
        message: '您没有管理员权限'
      });
    }
    next();
  });
};

/**
 * 管理员登录
 */
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // 查找用户
    const user = await User.findOne({
      where: { 
        [User.Op.or]: [{ username }, { email: username }, { phone: username }]
      }
    });
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: '用户名或密码错误'
      });
    }
    
    // 验证密码
    const isPasswordValid = await bcrypt.compare(password, user.password);
    
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: '用户名或密码错误'
      });
    }
    
    // 验证是否为管理员
    if (!user.isAdmin) {
      return res.status(403).json({
        success: false,
        message: '您没有管理员权限'
      });
    }
    
    // 生成JWT令牌，包含管理员标识
    const token = generateToken({
      id: user.id,
      username: user.username,
      isAdmin: user.isAdmin
    });
    
    res.json({
      success: true,
      message: '管理员登录成功',
      data: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        isAdmin: user.isAdmin
      },
      token
    });
  } catch (error) {
    console.error('管理员登录失败:', error);
    res.status(500).json({
      success: false,
      message: '登录失败，请稍后重试'
    });
  }
});

/**
 * 获取管理员信息
 */
router.get('/info', authenticateAdmin, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'username', 'email', 'phone', 'isAdmin', 'createdAt']
    });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: '管理员不存在'
      });
    }
    
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('获取管理员信息失败:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    });
  }
});

/**
 * 获取用户列表（管理员专用）
 */
router.get('/users', authenticateAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, keyword = '', status = '' } = req.query;
    
    // 构建查询条件
    const where = {};
    if (keyword) {
      where[User.Op.or] = [
        { username: { [User.Op.like]: `%${keyword}%` } },
        { email: { [User.Op.like]: `%${keyword}%` } },
        { phone: { [User.Op.like]: `%${keyword}%` } }
      ];
    }
    if (status) {
      where.status = status;
    }
    
    // 查询用户列表
    const users = await User.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
      attributes: ['id', 'username', 'email', 'phone', 'isAdmin', 'isVip', 'status', 'createdAt'],
      order: [['createdAt', 'DESC']]
    });
    
    res.json({
      success: true,
      data: {
        list: users.rows,
        total: users.count,
        totalPages: Math.ceil(users.count / parseInt(limit)),
        currentPage: parseInt(page),
        pageSize: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('获取用户列表失败:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    });
  }
});

/**
 * 更新用户角色（管理员专用）
 */
router.put('/users/:id/role', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { isAdmin } = req.body;
    
    // 查找用户
    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }
    
    // 更新用户角色
    await user.update({ isAdmin });
    
    res.json({
      success: true,
      message: '用户角色更新成功',
      data: user
    });
  } catch (error) {
    console.error('更新用户角色失败:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    });
  }
});

module.exports = router;