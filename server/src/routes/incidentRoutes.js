const express = require("express");
const validateObjectId = require("../middleware/validateObjectId");
const {
  createIncident,
  listIncidents,
  getIncidentStats,
  getIncidentById,
  updateIncident,
  updateIncidentStatus,
  deleteIncident,
} = require("../controllers/incidentController");

const router = express.Router();

router.get("/stats", getIncidentStats);
router.post("/", createIncident);
router.get("/", listIncidents);
router.get("/:id", validateObjectId(), getIncidentById);
router.put("/:id", validateObjectId(), updateIncident);
router.patch("/:id/status", validateObjectId(), updateIncidentStatus);
router.delete("/:id", validateObjectId(), deleteIncident);

module.exports = router;
