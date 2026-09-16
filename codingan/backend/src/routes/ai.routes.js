const express = require('express');
const router = express.Router();
const { optionalAuth } = require('../middlewares/auth.middleware');
const {
  processAgentChat,
  TOOL_DEFINITIONS,
  KNOWLEDGE_BASE,
} = require('../services/aiAgent.service');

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
