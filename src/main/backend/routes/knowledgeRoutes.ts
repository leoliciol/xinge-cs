import express from 'express';
import asyncHandler from 'express-async-handler';
import { knowledgeService } from '../services/knowledgeService';

const router = express.Router();

router.get(
  '/all',
  asyncHandler(async (req, res) => {
    const [facts, faqs, docs, guards, fallbacks] = await Promise.all([
      knowledgeService.getFacts(),
      knowledgeService.getFaqs(),
      knowledgeService.getDocs(),
      knowledgeService.getGuards(),
      knowledgeService.getFallbacks(),
    ]);
    res.json({ success: true, data: { facts, faqs, docs, guards, fallbacks } });
  }),
);

router.post(
  '/fact/save',
  asyncHandler(async (req, res) => {
    const id = await knowledgeService.saveFact(req.body || {});
    res.json({ success: true, data: { id } });
  }),
);

router.post(
  '/fact/delete',
  asyncHandler(async (req, res) => {
    await knowledgeService.deleteFact(Number(req.body?.id));
    res.json({ success: true });
  }),
);

router.post(
  '/faq/save',
  asyncHandler(async (req, res) => {
    const id = await knowledgeService.saveFaq(req.body || {});
    res.json({ success: true, data: { id } });
  }),
);

router.post(
  '/faq/import',
  asyncHandler(async (req, res) => {
    const count = await knowledgeService.importFaq(String(req.body?.text || ''));
    res.json({ success: true, data: { count } });
  }),
);

router.post(
  '/faq/delete',
  asyncHandler(async (req, res) => {
    await knowledgeService.deleteFaq(Number(req.body?.id));
    res.json({ success: true });
  }),
);

router.post(
  '/doc/save',
  asyncHandler(async (req, res) => {
    const id = await knowledgeService.saveDoc(req.body || {});
    res.json({ success: true, data: { id } });
  }),
);

router.post(
  '/doc/delete',
  asyncHandler(async (req, res) => {
    await knowledgeService.deleteDoc(Number(req.body?.id));
    res.json({ success: true });
  }),
);

router.post(
  '/guard/save',
  asyncHandler(async (req, res) => {
    const id = await knowledgeService.saveGuard(req.body || {});
    res.json({ success: true, data: { id } });
  }),
);

router.post(
  '/guard/delete',
  asyncHandler(async (req, res) => {
    await knowledgeService.deleteGuard(Number(req.body?.id));
    res.json({ success: true });
  }),
);

router.post(
  '/fallback/save',
  asyncHandler(async (req, res) => {
    const text = String(req.body?.text || '').trim();
    await knowledgeService.clearFallbacks();
    if (text) {
      const lines = text
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);
      for (const line of lines) {
        await knowledgeService.saveFallback(line);
      }
    }
    res.json({ success: true });
  }),
);

router.get(
  '/logs',
  asyncHandler(async (req, res) => {
    const logs = await knowledgeService.getLogs(Number(req.query.limit) || 100);
    res.json({ success: true, data: logs });
  }),
);

router.post(
  '/selftest',
  asyncHandler(async (req, res) => {
    const results = await knowledgeService.selftest();
    res.json({ success: true, data: results });
  }),
);

router.post(
  '/guard/check',
  asyncHandler(async (req, res) => {
    const result = await knowledgeService.guardCheck(String(req.body?.text || ''));
    res.json({ success: true, data: result });
  }),
);

router.post(
  '/match',
  asyncHandler(async (req, res) => {
    const question = String(req.body?.question || '');
    const fact = await knowledgeService.matchFact(question);
    const faq = await knowledgeService.matchFaq(question);
    const docs = await knowledgeService.searchDocs(question, 3);
    res.json({ success: true, data: { fact, faq, docs } });
  }),
);

export default router;
