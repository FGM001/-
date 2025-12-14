const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Earning = sequelize.define('Earning', {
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
    comment: '用户ID'
  },
  earningType: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '收益类型（如adView、musicPlay、promotion）'
  },
  musicId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'musics',
      key: 'id'
    },
    comment: '音乐ID（如适用）'
  },
  adId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'ads',
      key: 'id'
    },
    comment: '广告ID（如适用）'
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
    comment: '收益金额（单位：元）'
  },
  description: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '收益描述'
  },
  status: {
    type: DataTypes.ENUM('pending', 'confirmed', 'paid', 'cancelled'),
    allowNull: false,
    defaultValue: 'pending',
    comment: '收益状态'
  },
  transactionId: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: '交易ID（如适用）'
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
  tableName: 'earnings',
  indexes: [
    { name: 'idx_user_id', fields: ['userId'] },
    { name: 'idx_earning_type', fields: ['earningType'] },
    { name: 'idx_status', fields: ['status'] },
    { name: 'idx_created_at', fields: ['createdAt'] }
  ]
});

module.exports = Earning;
