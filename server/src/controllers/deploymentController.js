const mongoose = require("mongoose");
const Deployment = require("../models/Deployment");
const Service = require("../models/Service");
const AppError = require("../utils/AppError");
const { parsePagination } = require("../utils/pagination");

async function createDeployment(req, res) {
  const { service } = req.body;

  if (service !== undefined) {
    if (!mongoose.isValidObjectId(service)) {
      throw new AppError("Invalid service ID.", 400);
    }
    const exists = await Service.exists({ _id: service });
    if (!exists) {
      throw new AppError("Referenced service not found.", 404);
    }
  }

  const deployment = await Deployment.create(req.body);
  await deployment.populate("service", "name");

  res.status(201).json(deployment);
}

async function listDeployments(req, res) {
  const { service } = req.query;
  const filter = {};

  if (service !== undefined) {
    if (!mongoose.isValidObjectId(service)) {
      throw new AppError("Invalid service filter.", 400);
    }
    filter.service = service;
  }

  const { page, limit, skip } = parsePagination(req.query);

  const [data, total] = await Promise.all([
    Deployment.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("service", "name"),
    Deployment.countDocuments(filter),
  ]);

  res.json({
    data,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
}

async function getDeploymentById(req, res) {
  const deployment = await Deployment.findById(req.params.id).populate(
    "service",
    "name"
  );
  if (!deployment) {
    throw new AppError("Deployment not found.", 404);
  }
  res.json(deployment);
}

async function deleteDeployment(req, res) {
  const deployment = await Deployment.findByIdAndDelete(req.params.id);
  if (!deployment) {
    throw new AppError("Deployment not found.", 404);
  }
  res.json({ message: "Deployment deleted." });
}

module.exports = {
  createDeployment,
  listDeployments,
  getDeploymentById,
  deleteDeployment,
};
