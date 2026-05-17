import { Router } from "express";

import { login, logout, me, refresh, signup } from "../controllers/auth.js";
import { requireAuth } from "../middleware/requireAuth.js";

export const authRouter = Router();

authRouter.post("/signup", signup);
authRouter.post("/login", login);
authRouter.get("/refresh", refresh);
authRouter.get("/me", requireAuth, me);
authRouter.post("/logout", logout);
