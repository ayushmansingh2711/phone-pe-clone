import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import usersRouter from "./users.js";
import walletRouter from "./wallet.js";
import paymentsRouter from "./payments.js";
import transactionsRouter from "./transactions.js";
import bankRouter from "./bank.js";
import notificationsRouter from "./notifications.js";
import adminRouter from "./admin.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/users", usersRouter);
router.use("/wallet", walletRouter);
router.use("/payments", paymentsRouter);
router.use("/transactions", transactionsRouter);
router.use("/bank", bankRouter);
router.use("/notifications", notificationsRouter);
router.use("/admin", adminRouter);

export default router;
