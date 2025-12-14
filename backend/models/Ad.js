const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Ad = sequelize.define('Ad', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
    allowNull: false
  },
  title: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      len: [1, 100]
    }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '广告描述'
  },
  type: {
    type: DataTypes.ENUM('banner', 'interstitial', 'video'),
    allowNull: false,
    defaultValue: 'banner',
    comment: '广告类型'
  },
  adUrl: {
    type: DataTypes.STRING(255),
    allowNull: false,
    comment: '广告资源URL（图片或视频）'
  },
  clickUrl: {
    type: DataTypes.STRING(255),
    allowNull: false,
    comment: '广告点击跳转URL'
  },
  placementId: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: '广告位ID'
  },
  duration: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '视频广告时长（秒）'
  },
  rewardType: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: '奖励类型（如trialDuration）'
  },
  rewardValue: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '奖励值（如1800秒）'
  },
  platform: {
    type: DataTypes.ENUM('ios', 'android', 'wechat', 'douyin', 'kuaishou', 'all'),
    allowNull: false,
    defaultValue: 'all',
    comment: '适用平台'
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive', 'expired'),
    allowNull: false,
    defaultValue: 'active',
    comment: '广告状态'
  },
  startTime: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: '广告开始时间'
  },
  endTime: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: '广告结束时间'
  },
  clickCount: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    comment: '点击次数'
  },
  viewCount: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    comment: '曝光次数'
  },
  rewardCount: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    comment: '奖励次数'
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
}, {
  tableName: 'ads',
  indexes: [
    { name: 'idx_type', fields: ['type'] },
    { name: 'idx_platform', fields: ['platform'] },
    { name: 'idx_status', fields: ['status'] },
    { name: 'idx_placement_id', fields: ['placementId'] }
  ]
});

module.exports = Ad;
