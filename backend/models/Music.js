const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Music = sequelize.define('Music', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
    allowNull: false
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: '上传者ID'
  },
  title: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      len: [1, 100]
    }
  },
  singer: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      len: [1, 100]
    }
  },
  category: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: '音乐分类'
  },
  audioUrl: {
    type: DataTypes.STRING(255),
    allowNull: false,
    comment: '音频文件URL'
  },
  coverUrl: {
    type: DataTypes.STRING(255),
    allowNull: false,
    defaultValue: '/default-cover.png',
    comment: '封面图片URL'
  },
  lyric: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '歌词'
  },
  duration: {
    type: DataTypes.FLOAT,
    allowNull: true,
    comment: '音乐时长（秒）'
  },
  playCount: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    comment: '播放次数'
  },
  downloadCount: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    comment: '下载次数'
  },
  isPublic: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    comment: '是否公开'
  },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected'),
    allowNull: false,
    defaultValue: 'pending',
    comment: '审核状态'
  },
  allowPromotion: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    comment: '允许推广获取收益'
  },
  promotionRatio: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 30,
    comment: '推广分成比例（%）'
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
  tableName: 'musics',
  indexes: [
    { name: 'idx_user_id', fields: ['userId'] },
    { name: 'idx_title', fields: ['title'] },
    { name: 'idx_singer', fields: ['singer'] },
    { name: 'idx_category', fields: ['category'] },
    { name: 'idx_status', fields: ['status'] }
  ]
});

module.exports = Music;
