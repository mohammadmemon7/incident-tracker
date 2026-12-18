const express = require("express");
const validateObjectId = require("../middleware/validateObjectId");
const {
  createDeployment,
  listDeployments,
  getDeploymentById,
  deleteDeployment,
} = require("../controllers/deploymentController");

const router = express.Router();

router.post("/", createDeployment);
router.get("/", listDeployments);
router.get("/:id", validateObjectId(), getDeploymentById);
router.delete("/:id", validateObjectId(), deleteDeployment);

module.exports = router;
