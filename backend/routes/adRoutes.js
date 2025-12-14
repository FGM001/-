const express = require('express');
const Ad = require('../models/Ad');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

// 获取广告列表
router.get('/list', async (req, res) => {
  try {
    const { type, platform, status, placementId } = req.query;
    
    const where = {
      status: status || 'active',
      startTime: { [Op.or]: [{ [Op.is]: null }, { [Op.lte]: new Date() }] },
      endTime: { [Op.or]: [{ [Op.is]: null }, { [Op.gte]: new Date() }] }
    };
    
    if (type) where.type = type;
    if (platform && platform !== 'all') where.platform = platform;
    if (placementId) where.placementId = placementId;
    
    const ads = await Ad.findAll({
      where,
      order: [['createdAt', 'DESC']]
    });
    
    res.json({
      success: true,
      data: ads
    });
  } catch (error) {
    console.error('获取广告列表失败:', error);
    res.status(500).json({ success: false, message: '获取失败，请稍后重试' });
  }
});

// 获取单个广告
router.get('/detail/:id', async (req, res) => {
  try {
    const ad = await Ad.findByPk(req.params.id);
    if (!ad) {
      return res.status(404).json({ success: false, message: '广告不存在' });
    }
    
    res.json({
      success: true,
      data: ad
    });
  } catch (error) {
    console.error('获取广告详情失败:', error);
    res.status(500).json({ success: false, message: '获取失败，请稍后重试' });
  }
});

// 创建广告
router.post('/create', authenticateToken, async (req, res) => {
  try {
    const { title, description, type, adUrl, clickUrl, placementId, duration, rewardType, rewardValue, platform, startTime, endTime } = req.body;
    
    const ad = await Ad.create({
      title,
      description,
      type,
      adUrl,
      clickUrl,
      placementId,
      duration,
      rewardType,
      rewardValue,
      platform,
      startTime: startTime ? new Date(startTime) : null,
      endTime: endTime ? new Date(endTime) : null
    });
    
    res.status(201).json({
      success: true,
      message: '广告创建成功',
      data: ad
    });
  } catch (error) {
    console.error('创建广告失败:', error);
    res.status(500).json({ success: false, message: '创建失败，请稍后重试' });
  }
});

// 更新广告
router.put('/update/:id', authenticateToken, async (req, res) => {
  try {
    const { title, description, type, adUrl, clickUrl, placementId, duration, rewardType, rewardValue, platform, status, startTime, endTime } = req.body;
    const ad = await Ad.findByPk(req.params.id);
    
    if (!ad) {
      return res.status(404).json({ success: false, message: '广告不存在' });
    }
    
    // 更新广告信息
    if (title) ad.title = title;
    if (description) ad.description = description;
    if (type) ad.type = type;
    if (adUrl) ad.adUrl = adUrl;
    if (clickUrl) ad.clickUrl = clickUrl;
    if (placementId) ad.placementId = placementId;
    if (duration) ad.duration = duration;
    if (rewardType) ad.rewardType = rewardType;
    if (rewardValue) ad.rewardValue = rewardValue;
    if (platform) ad.platform = platform;
    if (status) ad.status = status;
    if (startTime) ad.startTime = new Date(startTime);
    if (endTime) ad.endTime = new Date(endTime);
    
    await ad.save();
    
    res.json({
      success: true,
      message: '广告更新成功',
      data: ad
    });
  } catch (error) {
    console.error('更新广告失败:', error);
    res.status(500).json({ success: false, message: '更新失败，请稍后重试' });
  }
});

// 删除广告
router.delete('/delete/:id', authenticateToken, async (req, res) => {
  try {
    const ad = await Ad.findByPk(req.params.id);
    
    if (!ad) {
      return res.status(404).json({ success: false, message: '广告不存在' });
    }
    
    await ad.destroy();
    
    res.json({
      success: true,
      message: '广告删除成功'
    });
  } catch (error) {
    console.error('删除广告失败:', error);
    res.status(500).json({ success: false, message: '删除失败，请稍后重试' });
  }
});

// 记录广告点击
router.post('/click/:id', async (req, res) => {
  try {
    const ad = await Ad.findByPk(req.params.id);
    
    if (!ad) {
      return res.status(404).json({ success: false, message: '广告不存在' });
    }
    
    // 更新点击次数
    ad.clickCount += 1;
    await ad.save();
    
    res.json({
      success: true,
      message: '广告点击记录成功',
      data: { clickUrl: ad.clickUrl }
    });
  } catch (error) {
    console.error('记录广告点击失败:', error);
    res.status(500).json({ success: false, message: '记录失败，请稍后重试' });
  }
});

// 记录广告观看
router.post('/view/:id', async (req, res) => {
  try {
    const ad = await Ad.findByPk(req.params.id);
    
    if (!ad) {
      return res.status(404).json({ success: false, message: '广告不存在' });
    }
    
    // 更新观看次数
    ad.viewCount += 1;
    await ad.save();
    
    res.json({
      success: true,
      message: '广告观看记录成功'
    });
  } catch (error) {
    console.error('记录广告观看失败:', error);
    res.status(500).json({ success: false, message: '记录失败，请稍后重试' });
  }
});

// 记录广告奖励
router.post('/reward/:id', authenticateToken, async (req, res) => {
  try {
    const ad = await Ad.findByPk(req.params.id);
    
    if (!ad) {
      return res.status(404).json({ success: false, message: '广告不存在' });
    }
    
    if (!ad.rewardType || !ad.rewardValue) {
      return res.status(400).json({ success: false, message: '该广告没有奖励设置' });
    }
    
    // 更新奖励次数
    ad.rewardCount += 1;
    await ad.save();
    
    res.json({
      success: true,
      message: '广告奖励记录成功',
      data: {
        rewardType: ad.rewardType,
        rewardValue: ad.rewardValue
      }
    });
  } catch (error) {
    console.error('记录广告奖励失败:', error);
    res.status(500).json({ success: false, message: '记录失败，请稍后重试' });
  }
});

module.exports = router;
