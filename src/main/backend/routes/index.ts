import express from 'express';
import messageRoutes from './messageRoutes';
import replyRoutes from './replyRoutes';
import transferRoutes from './transferRoutes';
import replaceRoutes from './replaceRoutes';
import pluginRoutes from './pluginRoutes';
import baseRoutes from './baseRoutes';
import strategyRoutes from './strategyRoutes';
import knowledgeRoutes from './knowledgeRoutes';
import wikiRoutes from './wikiRoutes';

const router = express.Router();

router.use('/message', messageRoutes);
router.use('/reply', replyRoutes);
router.use('/transfer', transferRoutes);
router.use('/replace', replaceRoutes);
router.use('/plugin', pluginRoutes);
router.use('/base', baseRoutes);
router.use('/strategy', strategyRoutes);
router.use('/kb', knowledgeRoutes);
router.use('/wiki', wikiRoutes);

export default router;
