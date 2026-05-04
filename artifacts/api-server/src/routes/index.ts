import { Router, type IRouter } from "express";
import healthRouter from "./health";
import voiceAgentsRouter from "./voice-agents";

const router: IRouter = Router();

router.use(healthRouter);
router.use(voiceAgentsRouter);

export default router;
