const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();
const BANNER_DIR = path.join(__dirname, '../../uploads/banners');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

/** Jenis gambar dibaca dari isi berkasnya, bukan dari nama atau header kiriman. */
const imageType = (b) => {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
};

router.post('/banner', authenticate, authorize('organizer'), (req, res) => {
  upload.single('banner')(req, res, async (error) => {
    if (error) {
      const tooBig = error.code === 'LIMIT_FILE_SIZE';
      return res.status(400).json({ success: false, message: tooBig ? 'Ukuran gambar maksimal 5 MB.' : 'Gambar gagal diterima.' });
    }
    const ext = req.file && imageType(req.file.buffer);
    if (!ext) return res.status(400).json({ success: false, message: 'Pilih gambar JPG, PNG, atau WEBP.' });
    try {
      await fs.promises.mkdir(BANNER_DIR, { recursive: true });
      const name = `${uuidv4()}.${ext}`;
      await fs.promises.writeFile(path.join(BANNER_DIR, name), req.file.buffer);
      return res.status(201).json({
        success: true,
        data: { url: `${req.protocol}://${req.get('host')}/uploads/banners/${name}` },
      });
    } catch (writeError) {
      console.error('UploadBanner error:', writeError);
      return res.status(500).json({ success: false, message: 'Gambar gagal disimpan.' });
    }
  });
});

module.exports = router;
