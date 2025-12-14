const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Music = require('../models/Music');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

// 确保上传目录存在
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// 配置multer文件上传
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|mp3|wav|flac|aac/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('不支持的文件类型'));
    }
  }
});



// 上传音乐
router.post('/upload', authenticateToken, upload.fields([
  { name: 'audio', maxCount: 1 },
  { name: 'cover', maxCount: 1 }
]), async (req, res) => {
  try {
    const { title, singer, category, lyric, allowPromotion, promotionRatio } = req.body;
    const audioFile = req.files['audio']?.[0];
    const coverFile = req.files['cover']?.[0];
    
    if (!audioFile || !title || !singer) {
      return res.status(400).json({ success: false, message: '音频文件、标题和歌手为必填项' });
    }
    
    const audioUrl = `/uploads/${audioFile.filename}`;
    const coverUrl = coverFile ? `/uploads/${coverFile.filename}` : '/default-cover.png';
    
    const music = await Music.create({
      userId: req.user.id,
      title,
      singer,
      category,
      audioUrl,
      coverUrl,
      lyric,
      allowPromotion: allowPromotion === 'true',
      promotionRatio: promotionRatio ? parseInt(promotionRatio) : 30
    });
    
    res.status(201).json({
      success: true,
      message: '音乐上传成功',
      data: music
    });
  } catch (error) {
    console.error('音乐上传失败:', error);
    res.status(500).json({ success: false, message: '上传失败，请稍后重试' });
  }
});

// 获取音乐列表
router.get('/list', async (req, res) => {
  try {
    const { page = 1, limit = 20, category, singer, status } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const where = {
      status: status || 'approved',
      isPublic: true
    };
    
    if (category) where.category = category;
    if (singer) where.singer = singer;
    
    const { count, rows } = await Music.findAndCountAll({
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
    console.error('获取音乐列表失败:', error);
    res.status(500).json({ success: false, message: '获取失败，请稍后重试' });
  }
});

// 获取音乐详情
router.get('/detail/:id', async (req, res) => {
  try {
    const music = await Music.findByPk(req.params.id);
    if (!music) {
      return res.status(404).json({ success: false, message: '音乐不存在' });
    }
    
    // 更新播放次数
    music.playCount += 1;
    await music.save();
    
    res.json({
      success: true,
      data: music
    });
  } catch (error) {
    console.error('获取音乐详情失败:', error);
    res.status(500).json({ success: false, message: '获取失败，请稍后重试' });
  }
});

// 获取用户上传的音乐
router.get('/my', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const where = {
      userId: req.user.id
    };
    
    if (status) where.status = status;
    
    const { count, rows } = await Music.findAndCountAll({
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
    console.error('获取用户音乐失败:', error);
    res.status(500).json({ success: false, message: '获取失败，请稍后重试' });
  }
});

// 更新音乐信息
router.put('/update/:id', authenticateToken, upload.fields([
  { name: 'audio', maxCount: 1 },
  { name: 'cover', maxCount: 1 }
]), async (req, res) => {
  try {
    const { title, singer, category, lyric, allowPromotion, promotionRatio } = req.body;
    const music = await Music.findByPk(req.params.id);
    
    if (!music) {
      return res.status(404).json({ success: false, message: '音乐不存在' });
    }
    
    if (music.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: '无权操作此音乐' });
    }
    
    // 更新音乐信息
    if (title) music.title = title;
    if (singer) music.singer = singer;
    if (category) music.category = category;
    if (lyric) music.lyric = lyric;
    if (allowPromotion !== undefined) music.allowPromotion = allowPromotion === 'true';
    if (promotionRatio) music.promotionRatio = parseInt(promotionRatio);
    
    // 更新音频文件
    const audioFile = req.files['audio']?.[0];
    if (audioFile) {
      music.audioUrl = `/uploads/${audioFile.filename}`;
    }
    
    // 更新封面文件
    const coverFile = req.files['cover']?.[0];
    if (coverFile) {
      music.coverUrl = `/uploads/${coverFile.filename}`;
    }
    
    await music.save();
    
    res.json({
      success: true,
      message: '音乐信息更新成功',
      data: music
    });
  } catch (error) {
    console.error('更新音乐信息失败:', error);
    res.status(500).json({ success: false, message: '更新失败，请稍后重试' });
  }
});

// 删除音乐
router.delete('/delete/:id', authenticateToken, async (req, res) => {
  try {
    const music = await Music.findByPk(req.params.id);
    
    if (!music) {
      return res.status(404).json({ success: false, message: '音乐不存在' });
    }
    
    // 管理员可以删除任意音乐，普通用户只能删除自己的音乐
    if (!req.user.isAdmin && music.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: '无权操作此音乐' });
    }
    
    await music.destroy();
    
    res.json({
      success: true,
      message: '音乐删除成功'
    });
  } catch (error) {
    console.error('删除音乐失败:', error);
    res.status(500).json({ success: false, message: '删除失败，请稍后重试' });
  }
});

// 管理员：获取待审核音乐列表
router.get('/admin/pending', authenticateToken, async (req, res) => {
  try {
    // 验证是否为管理员
    if (!req.user.isAdmin) {
      return res.status(403).json({ success: false, message: '无权访问此资源' });
    }
    
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const { count, rows } = await Music.findAndCountAll({
      where: {
        status: 'pending'
      },
      order: [['createdAt', 'ASC']],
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
    console.error('获取待审核音乐失败:', error);
    res.status(500).json({ success: false, message: '获取失败，请稍后重试' });
  }
});

// 管理员：审核通过音乐
router.put('/admin/approve/:id', authenticateToken, async (req, res) => {
  try {
    // 验证是否为管理员
    if (!req.user.isAdmin) {
      return res.status(403).json({ success: false, message: '无权访问此资源' });
    }
    
    const music = await Music.findByPk(req.params.id);
    
    if (!music) {
      return res.status(404).json({ success: false, message: '音乐不存在' });
    }
    
    music.status = 'approved';
    await music.save();
    
    res.json({
      success: true,
      message: '音乐审核通过',
      data: music
    });
  } catch (error) {
    console.error('审核通过音乐失败:', error);
    res.status(500).json({ success: false, message: '审核失败，请稍后重试' });
  }
});

// 管理员：拒绝音乐审核
router.put('/admin/reject/:id', authenticateToken, async (req, res) => {
  try {
    // 验证是否为管理员
    if (!req.user.isAdmin) {
      return res.status(403).json({ success: false, message: '无权访问此资源' });
    }
    
    const music = await Music.findByPk(req.params.id);
    
    if (!music) {
      return res.status(404).json({ success: false, message: '音乐不存在' });
    }
    
    music.status = 'rejected';
    await music.save();
    
    res.json({
      success: true,
      message: '音乐审核拒绝',
      data: music
    });
  } catch (error) {
    console.error('拒绝音乐审核失败:', error);
    res.status(500).json({ success: false, message: '审核失败，请稍后重试' });
  }
});

// 管理员：获取所有音乐列表
router.get('/admin/all', authenticateToken, async (req, res) => {
  try {
    // 验证是否为管理员
    if (!req.user.isAdmin) {
      return res.status(403).json({ success: false, message: '无权访问此资源' });
    }
    
    const { page = 1, limit = 20, status, keyword } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const where = {};
    
    if (status) {
      where.status = status;
    }
    
    if (keyword) {
      where[Music.Op.or] = [
        { title: { [Music.Op.like]: `%${keyword}%` } },
        { singer: { [Music.Op.like]: `%${keyword}%` } }
      ];
    }
    
    const { count, rows } = await Music.findAndCountAll({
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
    console.error('获取所有音乐失败:', error);
    res.status(500).json({ success: false, message: '获取失败，请稍后重试' });
  }
});

// 搜索音乐
router.get('/search', async (req, res) => {
  try {
    const { keyword, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    if (!keyword) {
      return res.status(400).json({ success: false, message: '搜索关键词不能为空' });
    }
    
    const { count, rows } = await Music.findAndCountAll({
      where: {
        status: 'approved',
        isPublic: true,
        [Music.Op.or]: [
          { title: { [Music.Op.like]: `%${keyword}%` } },
          { singer: { [Music.Op.like]: `%${keyword}%` } }
        ]
      },
      order: [['playCount', 'DESC']],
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
    console.error('搜索音乐失败:', error);
    res.status(500).json({ success: false, message: '搜索失败，请稍后重试' });
  }
});

module.exports = router;
