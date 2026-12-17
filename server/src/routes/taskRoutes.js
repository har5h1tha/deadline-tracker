import { Router } from "express";
import auth from "../middleware/auth.js";
import { validateTask } from "../middleware/validate.js";
import { createTask, getTasks, updateTask, deleteTask } from "../controllers/taskController.js";

const router = Router();
router.use(auth); 

router.route("/").get(getTasks).post(validateTask(),createTask);
router.route("/:id").put(validateTask(true),updateTask).delete(deleteTask);

export default router;