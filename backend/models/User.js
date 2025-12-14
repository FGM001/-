const { DataTypes, Op } = require('sequelize');
const bcrypt = require('bcryptjs');
const { sequelize } = require('../config/database');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
    allowNull: false
  },
  username: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    validate: {
      len: [2, 50]
    }
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true,
    unique: true,
    validate: {
      isMobilePhone: 'zh-CN'
    }
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: true,
    unique: true,
    validate: {
      isEmail: true
    }
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: {
      len: [6, 255]
    }
  },
  avatar: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: '/default-avatar.png'
  },
  nickname: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  gender: {
    type: DataTypes.ENUM('male', 'female', 'unknown'),
    allowNull: true,
    defaultValue: 'unknown'
  },
  birthday: {
    type: DataTypes.DATE,
    allowNull: true
  },
  trialExpiry: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: '试听时长过期时间'
  },
  isVip: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  vipExpiry: {
    type: DataTypes.DATE,
    allowNull: true
  },
  isAdmin: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    comment: '是否为管理员'
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive', 'banned'),
    allowNull: false,
    defaultValue: 'active'
  },
  // 第三方登录相关字段
  openid: {
    type: DataTypes.STRING(100),
    allowNull: true,
    unique: true,
    comment: '微信/QQ等第三方平台的用户ID'
  },
  unionid: {
    type: DataTypes.STRING(100),
    allowNull: true,
    unique: true,
    comment: '微信开放平台的unionid，用于同一用户在不同应用间的关联'
  },
  loginType: {
    type: DataTypes.ENUM('password', 'wechat', 'qq', 'phone'),
    allowNull: false,
    defaultValue: 'password',
    comment: '登录方式'
  },
  socialPlatform: {
    type: DataTypes.ENUM('wechat', 'qq', 'unknown'),
    allowNull: true,
    defaultValue: 'unknown',
    comment: '第三方登录平台'
  },
  socialAvatar: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '第三方平台的头像URL'
  },
  createdAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  updatedAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    onUpdate: DataTypes.NOW
  }
},
  tableName: 'users',
  indexes: [
    { name: 'idx_username', fields: ['username'] },
    { name: 'idx_phone', fields: ['phone'] },
    { name: 'idx_email', fields: ['email'] },
    { name: 'idx_openid', fields: ['openid'] },
    { name: 'idx_unionid', fields: ['unionid'] },
    { name: 'idx_login_type', fields: ['loginType'] },
    { name: 'idx_social_platform', fields: ['socialPlatform'] }
  ]
});

// 密码加密钩子
User.beforeCreate(async (user) => {
  if (user.password) {
    user.password = await bcrypt.hash(user.password, 12);
  }
});

User.beforeUpdate(async (user) => {
  if (user.changed('password') && user.password) {
    user.password = await bcrypt.hash(user.password, 12);
  }
});

// 密码验证方法
User.prototype.comparePassword = async function (password) {
  return await bcrypt.compare(password, this.password);
};

// 生成JWT方法
User.prototype.generateToken = function () {
  const jwt = require('jsonwebtoken');
  return jwt.sign(
    { id: this.id, username: this.username, isAdmin: this.isAdmin },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );
};

// 添加Op到User模型，方便路由使用
User.Op = Op;

module.exports = User;