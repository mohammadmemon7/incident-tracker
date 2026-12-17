const express = require("express");
const validateObjectId = require("../middleware/validateObjectId");
const {
  createService,
  listServices,
  getServiceById,
  updateService,
  deleteService,
} = require("../controllers/serviceController");

const router = express.Router();

router.post("/", createService);
router.get("/", listServices);
router.get("/:id", validateObjectId(), getServiceById);
router.put("/:id", validateObjectId(), updateService);
router.delete("/:id", validateObjectId(), deleteService);

module.exports = router;
