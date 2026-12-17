import { Router } from "express";
import {
  forgotPassword,
  login,
  logout,
  me,
  refresh,
  register,
  resendVerification,
  resetPassword,
  verifyEmail,
} from "../controllers/authController.js";
import auth from "../middleware/auth.js";
import {
  validateEmail,
  validateEmailToken,
  validateLogin,
  validateRegister,
  validateResetPassword,
} from "../middleware/validate.js";

const router = Router();
router.post("/register", validateRegister, register);
router.post("/login", validateLogin, login);
router.post("/verify-email", validateEmailToken, verifyEmail);
router.post("/resend-verification", validateEmail, resendVerification);
router.post("/forgot-password", validateEmail, forgotPassword);
router.post("/reset-password", validateResetPassword, resetPassword);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/me", auth, me);

export default router;