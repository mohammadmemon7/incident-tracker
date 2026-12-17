const express = require("express");
const validateObjectId = require("../middleware/validateObjectId");
const {
  createDeployment,
  listDeployments,
  getDeploymentById,
} = require("../controllers/deploymentController");

const router = express.Router();

router.post("/", createDeployment);
router.get("/", listDeployments);
router.get("/:id", validateObjectId(), getDeploymentById);

module.exports = router;
