import { Router } from "express";
import { extractInvoiceText } from "../controllers/invoice.controller";

const router = Router();

router.post("/extract-text", extractInvoiceText);
export default router;
