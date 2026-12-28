const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { authenticate, optionalAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/security.middleware');
const gemini = require('../services/gemini.service');
const assistant = require('../services/assistant.service');
const {
  processAgentChat,
  TOOL_DEFINITIONS,
  KNOWLEDGE_BASE,
} = require('../services/aiAgent.service');

// Batas sendiri (selalu aktif) supaya kuota Gemini tidak habis karena tombol ditekan berulang.
const pesanTerlaluSering = { success: false, message: 'Terlalu sering. Tunggu satu menit lalu coba lagi.' };
const geminiLimit = rateLimit({ windowMs: 60 * 1000, max: 5, message: pesanTerlaluSering });
const chatLimit = rateLimit({ windowMs: 60 * 1000, max: 8, message: pesanTerlaluSering });

// Pesan galat Gemini sudah ditulis untuk pengguna; sisanya cukup dicatat di server.
const gagal = (res, error, cadangan) => {
  if (error instanceof gemini.GeminiError) {
    // 404 dari Gemini bukan "route tidak ditemukan" bagi aplikasi.
    return res.status(error.status === 404 ? 502 : error.status).json({ success: false, message: error.message });
  }
  console.error('Gemini Error:', error);
  return res.status(500).json({ success: false, message: cadangan });
};

// ── POST /api/ai/event-description — Draf deskripsi acara dengan Gemini (khusus organizer) ──
router.post('/event-description', authenticate, requireRole('organizer'), geminiLimit, async (req, res) => {
  const ambil = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
  const data = {
    namaEvent: ambil(req.body.namaEvent, 200),
    kategori: ambil(req.body.kategori, 40),
    lokasi: ambil(req.body.lokasi, 255),
    tanggal: ambil(req.body.tanggal, 40),
    catatan: ambil(req.body.catatan, 1000),
  };
  if (!data.namaEvent) {
    return res.status(422).json({ success: false, message: 'Isi nama event dulu.' });
  }

  try {
    const deskripsi = await gemini.writeEventDescription(data);
    return res.json({ success: true, data: { deskripsi } });
  } catch (error) {
    return gagal(res, error, 'Gagal membuat deskripsi.');
  }
});

// ── POST /api/ai/assistant — Chat asisten pengunjung (boleh tanpa login) ──
router.post('/assistant', chatLimit, async (req, res) => {
  const pesan = typeof req.body.pesan === 'string' ? req.body.pesan.trim().slice(0, 500) : '';
  if (!pesan) return res.status(422).json({ success: false, message: 'Tulis pertanyaanmu dulu.' });
  try {
    const jawaban = await assistant.jawab(pesan, req.body.history);
    return res.json({ success: true, data: { jawaban } });
  } catch (error) {
    return gagal(res, error, 'Asisten sedang bermasalah.');
  }
});

// ── POST /api/ai/chat — Chat with AI Agent with Role-Based Intelligence & Generative UI ──
router.post('/chat', optionalAuth, async (req, res) => {
  const { message, history = [], activePage = '' } = req.body;

  if (!message || typeof message !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Pesan (message) diperlukan.',
    });
  }

  try {
    const result = await processAgentChat({
      message,
      history,
      user: req.user,
      activePage,
    });

    return res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('AI Chat Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memproses percakapan AI.',
      error: error.message,
    });
  }
});

// ── GET /api/ai/tools — Get Tool Calling Schemas (JSON Schema Specification) ──
router.get('/tools', (req, res) => {
  return res.json({
    success: true,
    data: TOOL_DEFINITIONS,
  });
});

// ── GET /api/ai/knowledge — Get RAG Knowledge Base Topics ──
router.get('/knowledge', (req, res) => {
  return res.json({
    success: true,
    data: KNOWLEDGE_BASE.map(({ id, category, title, summary }) => ({
      id,
      category,
      title,
      summary,
    })),
  });
});

module.exports = router;
