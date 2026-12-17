import { Router } from "express";
import auth from "../middleware/auth.js";
import { createTask, getTasks, updateTask, deleteTask } from "../controllers/taskController.js";

const router = Router();
router.use(auth); // every route below needs a valid token

router.route("/").get(getTasks).post(createTask);
router.route("/:id").put(updateTask).delete(deleteTask);

export default router;