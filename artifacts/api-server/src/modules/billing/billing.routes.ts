import { Router, type IRouter } from "express";
import {
  getBillingPlans,
  postBillingPlan,
  patchBillingPlan,
  getFeePlans,
  postFeePlan,
  getInvoices,
  getStudentInvoices,
  postInvoice,
  getParentBillingSummary,
  patchInvoice,
  getInvoiceLineItems,
} from "./billing.handlers";

const router: IRouter = Router();

router.get("/billing-plans", getBillingPlans);
router.post("/billing-plans", postBillingPlan);
router.patch("/billing-plans/:id", patchBillingPlan);

router.get("/fee-plans", getFeePlans);
router.post("/fee-plans", postFeePlan);

router.get("/invoices", getInvoices);
router.get("/students/:id/invoices", getStudentInvoices);
router.post("/invoices", postInvoice);
router.patch("/invoices/:id", patchInvoice);
router.get("/invoices/:id/line-items", getInvoiceLineItems);

router.get("/parents/:parentId/billing-summary", getParentBillingSummary);

export default router;
