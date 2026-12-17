const mongoose = require("mongoose");
const Incident = require("../models/Incident");
const Service = require("../models/Service");
const AppError = require("../utils/AppError");
const { parsePagination } = require("../utils/pagination");

const ALLOWED_STATUSES = Incident.schema.path("status").enumValues;
const ALLOWED_SEVERITIES = Incident.schema.path("severity").enumValues;

async function ensureServiceExists(serviceId) {
  if (!mongoose.isValidObjectId(serviceId)) {
    throw new AppError("Invalid service ID.", 400);
  }
  const exists = await Service.exists({ _id: serviceId });
  if (!exists) {
    throw new AppError("Referenced service not found.", 404);
  }
}

async function createIncident(req, res) {
  const { resolvedAt, ...payload } = req.body;

  if (payload.service !== undefined) {
    await ensureServiceExists(payload.service);
  }

  const incident = await Incident.create(payload);
  await incident.populate("service", "name");

  res.status(201).json(incident);
}

async function listIncidents(req, res) {
  const { status, severity, service } = req.query;
  const filter = {};

  if (status !== undefined) {
    if (!ALLOWED_STATUSES.includes(status)) {
      throw new AppError(
        `Invalid status filter. Must be one of: ${ALLOWED_STATUSES.join(", ")}.`,
        400
      );
    }
    filter.status = status;
  }

  if (severity !== undefined) {
    if (!ALLOWED_SEVERITIES.includes(severity)) {
      throw new AppError(
        `Invalid severity filter. Must be one of: ${ALLOWED_SEVERITIES.join(", ")}.`,
        400
      );
    }
    filter.severity = severity;
  }

  if (service !== undefined) {
    if (!mongoose.isValidObjectId(service)) {
      throw new AppError("Invalid service filter.", 400);
    }
    filter.service = service;
  }

  const { page, limit, skip } = parsePagination(req.query);

  const [data, total] = await Promise.all([
    Incident.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("service", "name"),
    Incident.countDocuments(filter),
  ]);

  res.json({
    data,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
}

async function getIncidentStats(req, res) {
  const [facet] = await Incident.aggregate([
    {
      $facet: {
        byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
        bySeverity: [{ $group: { _id: "$severity", count: { $sum: 1 } } }],
      },
    },
  ]);

  const byStatus = Object.fromEntries(ALLOWED_STATUSES.map((s) => [s, 0]));
  for (const row of facet.byStatus) {
    if (row._id in byStatus) {
      byStatus[row._id] = row.count;
    }
  }

  const bySeverity = Object.fromEntries(ALLOWED_SEVERITIES.map((s) => [s, 0]));
  for (const row of facet.bySeverity) {
    if (row._id in bySeverity) {
      bySeverity[row._id] = row.count;
    }
  }

  res.json({ byStatus, bySeverity });
}

async function getIncidentById(req, res) {
  const incident = await Incident.findById(req.params.id).populate(
    "service",
    "name"
  );
  if (!incident) {
    throw new AppError("Incident not found.", 404);
  }
  res.json(incident);
}

async function updateIncident(req, res) {
  const { resolvedAt, ...payload } = req.body;

  if (payload.service !== undefined) {
    await ensureServiceExists(payload.service);
  }

  const incident = await Incident.findByIdAndUpdate(req.params.id, payload, {
    new: true,
    runValidators: true,
  }).populate("service", "name");

  if (!incident) {
    throw new AppError("Incident not found.", 404);
  }
  res.json(incident);
}

async function updateIncidentStatus(req, res) {
  if (!req.body || req.body.status === undefined) {
    throw new AppError("Status is required.", 400);
  }

  const incident = await Incident.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { new: true, runValidators: true }
  ).populate("service", "name");

  if (!incident) {
    throw new AppError("Incident not found.", 404);
  }
  res.json(incident);
}

async function deleteIncident(req, res) {
  const incident = await Incident.findByIdAndDelete(req.params.id);
  if (!incident) {
    throw new AppError("Incident not found.", 404);
  }
  res.json({ message: "Incident deleted." });
}

module.exports = {
  createIncident,
  listIncidents,
  getIncidentStats,
  getIncidentById,
  updateIncident,
  updateIncidentStatus,
  deleteIncident,
};
