const express = require('express');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const { authenticateToken, generateToken } = require('../middleware/auth');
const router = express.Router();

// 短信验证码存储（实际项目中应该使用Redis等存储）
const smsCodes = new Map();

// 生成随机验证码
const generateVerificationCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// 模拟发送短信（实际项目中应该调用短信服务API）
const sendSms = async (phone, code) => {
  // 这里只是模拟发送短信，实际项目中应该调用真实的短信服务
  console.log(`向 ${phone} 发送验证码: ${code}`);
  // 实际实现示例：
  // const smsService = require('../services/smsService');
  // await smsService.sendVerificationCode(phone, code);
  return true;
};

// 注册路由
router.post('/register', async (req, res) => {
  try {
    const { username, password, email, phone } = req.body;
    
    // 检查用户是否已存在
    const existingUser = await User.findOne({
      where: { [User.Op.or]: [{ username }, { email }, { phone }] }
    });
    
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: '用户名、邮箱或手机号已被注册'
      });
    }
    
    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // 创建新用户
    const user = await User.create({
      username,
      password: hashedPassword,
      email,
      phone,
      trialExpiry: new Date(Date.now() + 3600000), // 默认1小时试听时长
      isVip: false,
      vipExpiry: null
    });
    
    // 生成JWT令牌
    const token = generateToken({
      id: user.id,
      username: user.username
    });
    
    res.status(201).json({
      success: true,
      message: '注册成功',
      data: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        trialExpiry: user.trialExpiry,
        isVip: user.isVip,
        vipExpiry: user.vipExpiry
      },
      token
    });
  } catch (error) {
    console.error('注册失败:', error);
    res.status(500).json({
      success: false,
      message: '注册失败，请稍后重试'
    });
  }
});

// 发送短信验证码
router.post('/send-sms-code', async (req, res) => {
  try {
    const { phone } = req.body;
    
    // 检查手机号格式
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      return res.status(400).json({
        success: false,
        message: '手机号格式错误'
      });
    }
    
    // 生成验证码
    const code = generateVerificationCode();
    
    // 存储验证码，有效期5分钟
    smsCodes.set(phone, {
      code,
      expiresAt: Date.now() + 5 * 60 * 1000
    });
    
    // 发送短信（模拟）
    await sendSms(phone, code);
    
    res.json({
      success: true,
      message: '验证码发送成功，有效期5分钟'
    });
  } catch (error) {
    console.error('发送验证码失败:', error);
    res.status(500).json({
      success: false,
      message: '发送验证码失败，请稍后重试'
    });
  }
});

// 使用短信验证码登录
router.post('/login-sms', async (req, res) => {
  try {
    const { phone, code } = req.body;
    
    // 检查手机号格式
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      return res.status(400).json({
        success: false,
        message: '手机号格式错误'
      });
    }
    
    // 检查验证码是否存在
    const storedCode = smsCodes.get(phone);
    if (!storedCode) {
      return res.status(400).json({
        success: false,
        message: '验证码不存在，请重新获取'
      });
    }
    
    // 检查验证码是否过期
    if (Date.now() > storedCode.expiresAt) {
      smsCodes.delete(phone);
      return res.status(400).json({
        success: false,
        message: '验证码已过期，请重新获取'
      });
    }
    
    // 检查验证码是否正确
    if (storedCode.code !== code) {
      return res.status(400).json({
        success: false,
        message: '验证码错误'
      });
    }
    
    // 查找用户
    let user = await User.findOne({
      where: { phone }
    });
    
    // 如果用户不存在，自动注册
    if (!user) {
      // 生成随机密码
      const randomPassword = Math.random().toString(36).slice(-8);
      const hashedPassword = await bcrypt.hash(randomPassword, 10);
      
      // 创建新用户
      user = await User.create({
        username: `user_${phone.slice(-6)}`,
        password: hashedPassword,
        phone,
        trialExpiry: new Date(Date.now() + 3600000), // 默认1小时试听时长
        isVip: false,
        vipExpiry: null,
        loginType: 'phone'
      });
    }
    
    // 生成JWT令牌
    const token = generateToken({
      id: user.id,
      username: user.username
    });
    
    // 删除已使用的验证码
    smsCodes.delete(phone);
    
    res.json({
      success: true,
      message: '登录成功',
      data: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        trialExpiry: user.trialExpiry,
        isVip: user.isVip,
        vipExpiry: user.vipExpiry
      },
      token
    });
  } catch (error) {
    console.error('短信登录失败:', error);
    res.status(500).json({
      success: false,
      message: '登录失败，请稍后重试'
    });
  }
});

// 第三方登录（微信/QQ）
router.post('/login-social', async (req, res) => {
  try {
    const { platform, code } = req.body;
    
    // 检查平台类型
    if (!['wechat', 'qq'].includes(platform)) {
      return res.status(400).json({
        success: false,
        message: '不支持的登录平台'
      });
    }
    
    // 检查授权码
    if (!code) {
      return res.status(400).json({
        success: false,
        message: '授权码不能为空'
      });
    }
    
    // 模拟第三方登录，获取用户信息
    // 实际项目中应该调用第三方平台的API获取用户信息
    const socialUserInfo = {
      openid: `mock_${platform}_${Math.random().toString(36).slice(-8)}`,
      unionid: `mock_union_${Math.random().toString(36).slice(-8)}`,
      nickname: `${platform}用户${Math.random().toString(36).slice(-6)}`,
      avatar: `https://example.com/avatar/${platform}.png`,
      gender: Math.random() > 0.5 ? 'male' : 'female',
      country: '中国',
      province: '北京',
      city: '北京'
    };
    
    // 查找用户
    let user = await User.findOne({
      where: { openid: socialUserInfo.openid, socialPlatform: platform }
    });
    
    // 如果用户不存在，自动注册
    if (!user) {
      // 生成随机用户名
      const username = `${platform}_${Math.random().toString(36).slice(-10)}`;
      
      // 创建新用户
      user = await User.create({
        username,
        nickname: socialUserInfo.nickname,
        avatar: socialUserInfo.avatar,
        openid: socialUserInfo.openid,
        unionid: socialUserInfo.unionid,
        gender: socialUserInfo.gender,
        loginType: platform,
        socialPlatform: platform,
        socialAvatar: socialUserInfo.avatar,
        trialExpiry: new Date(Date.now() + 3600000), // 默认1小时试听时长
        isVip: false,
        vipExpiry: null
      });
    } else {
      // 更新用户信息
      await user.update({
        nickname: socialUserInfo.nickname,
        avatar: socialUserInfo.avatar,
        socialAvatar: socialUserInfo.avatar,
        gender: socialUserInfo.gender
      });
    }
    
    // 生成JWT令牌
    const token = generateToken({
      id: user.id,
      username: user.username
    });
    
    res.json({
      success: true,
      message: '登录成功',
      data: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        nickname: user.nickname,
        avatar: user.avatar,
        gender: user.gender,
        trialExpiry: user.trialExpiry,
        isVip: user.isVip,
        vipExpiry: user.vipExpiry
      },
      token
    });
  } catch (error) {
    console.error('第三方登录失败:', error);
    res.status(500).json({
      success: false,
      message: '登录失败，请稍后重试'
    });
  }
});

// 密码登录路由
router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body;
    
    // 查找用户（支持用户名、邮箱、手机号登录）
    const user = await User.findOne({
      where: { 
        [User.Op.or]: [{ username: identifier }, { email: identifier }, { phone: identifier }]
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
    
    // 生成JWT令牌
    const token = generateToken({
      id: user.id,
      username: user.username
    });
    
    res.json({
      success: true,
      message: '登录成功',
      data: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        trialExpiry: user.trialExpiry,
        isVip: user.isVip,
        vipExpiry: user.vipExpiry
      },
      token
    });
  } catch (error) {
    console.error('登录失败:', error);
    res.status(500).json({
      success: false,
      message: '登录失败，请稍后重试'
    });
  }
});

// 获取用户信息
router.get('/info', authenticateToken, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'username', 'email', 'phone', 'trialExpiry', 'isVip', 'vipExpiry', 'createdAt']
    });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }
    
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('获取用户信息失败:', error);
    res.status(401).json({
      success: false,
      message: '令牌无效或已过期'
    });
  }
});

// 更新用户信息
router.put('/update', authenticateToken, async (req, res) => {
  try {
    const { username, email, phone, avatar } = req.body;
    
    // 检查用户是否存在
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }
    
    // 更新用户信息
    await user.update({
      username: username || user.username,
      email: email || user.email,
      phone: phone || user.phone,
      avatar: avatar || user.avatar
    });
    
    res.json({
      success: true,
      message: '用户信息更新成功',
      data: user
    });
  } catch (error) {
    console.error('更新用户信息失败:', error);
    res.status(500).json({
      success: false,
      message: '更新失败，请稍后重试'
    });
  }
});

// 刷新试听时长
router.post('/refresh-trial', authenticateToken, async (req, res) => {
  try {
    const { adId } = req.body;
    
    // 检查用户是否存在
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }
    
    // 增加试听时长（例如观看广告获得30分钟）
    const rewardDuration = 1800; // 30分钟，单位：秒
    const newExpiryTime = new Date(user.trialExpiry ? user.trialExpiry.getTime() + rewardDuration * 1000 : Date.now() + rewardDuration * 1000);
    
    await user.update({
      trialExpiry: newExpiryTime
    });
    
    res.json({
      success: true,
      message: '试听时长已增加',
      data: {
        trialExpiry: user.trialExpiry
      }
    });
  } catch (error) {
    console.error('刷新试听时长失败:', error);
    res.status(500).json({
      success: false,
      message: '操作失败，请稍后重试'
    });
  }
});

module.exports = router;