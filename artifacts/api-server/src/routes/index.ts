import { Router, type IRouter } from "express";
import healthRouter from "./health";
import voiceAgentsRouter from "./voice-agents";
import knowledgeRouter from "./knowledge";

const router: IRouter = Router();

router.use(healthRouter);
router.use(voiceAgentsRouter);
router.use(knowledgeRouter);

export default router;
