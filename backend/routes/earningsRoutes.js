const { Op } = require('sequelize');
const Earning = require('../models/Earning');
const Music = require('../models/Music');
const Ad = require('../models/Ad');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

// 获取用户收益列表
router.get('/list', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 20, type } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const where = {
      userId: req.user.id
    };
    
    if (type) where.earningType = type;
    
    const { count, rows } = await Earning.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset
    });
    
    res.json({
      success: true,
      data: {
        list: rows,
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取收益列表失败:', error);
    res.status(500).json({ success: false, message: '获取失败，请稍后重试' });
  }
});

// 获取收益统计
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const where = {
      userId: req.user.id
    };
    
    if (startDate) where.createdAt = { [Op.gte]: new Date(startDate) };
    if (endDate) {
      where.createdAt = {
        ...where.createdAt,
        [Op.lte]: new Date(endDate)
      };
    }
    
    // 总收益
    const totalEarnings = await Earning.sum('amount', {
      where
    });
    
    // 按类型统计
    const earningsByType = await Earning.findAll({
      attributes: ['earningType', [sequelize.fn('SUM', sequelize.col('amount')), 'total']],
      where,
      group: ['earningType']
    });
    
    // 按日期统计
    const earningsByDate = await Earning.findAll({
      attributes: [
        [sequelize.fn('DATE', sequelize.col('createdAt')), 'date'],
        [sequelize.fn('SUM', sequelize.col('amount')), 'total']
      ],
      where,
      group: [sequelize.fn('DATE', sequelize.col('createdAt'))],
      order: [[sequelize.fn('DATE', sequelize.col('createdAt')), 'DESC']]
    });
    
    res.json({
      success: true,
      data: {
        totalEarnings: totalEarnings || 0,
        earningsByType,
        earningsByDate
      }
    });
  } catch (error) {
    console.error('获取收益统计失败:', error);
    res.status(500).json({ success: false, message: '获取失败，请稍后重试' });
  }
});

// 记录播放收益
router.post('/record-play', authenticateToken, async (req, res) => {
  try {
    const { musicId } = req.body;
    
    // 验证音乐是否存在
    const music = await Music.findByPk(musicId);
    if (!music) {
      return res.status(404).json({ success: false, message: '音乐不存在' });
    }
    
    // 记录播放收益（示例：每次播放获得0.01元收益）
    await Earning.create({
      userId: req.user.id,
      earningType: 'musicPlay',
      musicId,
      amount: 0.01,
      description: `播放歌曲《${music.title}》获得收益`
    });
    
    res.json({ success: true, message: '播放收益记录成功' });
  } catch (error) {
    console.error('记录播放收益失败:', error);
    res.status(500).json({ success: false, message: '记录失败，请稍后重试' });
  }
});

module.exports = router;
