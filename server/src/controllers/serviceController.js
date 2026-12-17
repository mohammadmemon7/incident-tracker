const Service = require("../models/Service");
const Incident = require("../models/Incident");
const Deployment = require("../models/Deployment");
const AppError = require("../utils/AppError");
const { parsePagination } = require("../utils/pagination");

async function createService(req, res) {
  const service = await Service.create(req.body);
  res.status(201).json(service);
}

async function listServices(req, res) {
  const { page, limit, skip } = parsePagination(req.query);

  const [data, total] = await Promise.all([
    Service.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
    Service.countDocuments(),
  ]);

  res.json({
    data,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
}

async function getServiceById(req, res) {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError("Service not found.", 404);
  }
  res.json(service);
}

async function updateService(req, res) {
  const service = await Service.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!service) {
    throw new AppError("Service not found.", 404);
  }
  res.json(service);
}

async function deleteService(req, res) {
  const { id } = req.params;

  const [hasIncidents, hasDeployments] = await Promise.all([
    Incident.exists({ service: id }),
    Deployment.exists({ service: id }),
  ]);

  if (hasIncidents || hasDeployments) {
    throw new AppError(
      "Cannot delete service while it still has associated incidents or deployments.",
      409
    );
  }

  const service = await Service.findByIdAndDelete(id);
  if (!service) {
    throw new AppError("Service not found.", 404);
  }

  res.json({ message: "Service deleted." });
}

module.exports = {
  createService,
  listServices,
  getServiceById,
  updateService,
  deleteService,
};
