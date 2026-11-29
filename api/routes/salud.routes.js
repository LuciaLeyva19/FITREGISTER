import { Router } from "express";
import { salud } from "../controllers/salud.controller.js";

const router = Router();

router.get("/", salud);

export default router;
