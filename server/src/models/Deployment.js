const mongoose = require("mongoose");

const deploymentSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: [true, "Service is required."],
    },
    version: {
      type: String,
      required: [true, "Deployment version is required."],
      trim: true,
    },
    environment: {
      type: String,
      required: [true, "Environment is required."],
      enum: {
        values: ["development", "staging", "production"],
        message: "Environment must be development, staging, or production.",
      },
    },
    status: {
      type: String,
      enum: {
        values: ["pending", "success", "failed", "rolled_back"],
        message: "Status must be pending, success, failed, or rolled_back.",
      },
      default: "pending",
    },
    deployedBy: {
      type: String,
      required: [true, "Deployer is required."],
      trim: true,
    },
    notes: {
      type: String,
      maxlength: [500, "Notes must be at most 500 characters."],
    },
  },
  { timestamps: true }
);

deploymentSchema.index({ service: 1, createdAt: -1 });

module.exports = mongoose.model("Deployment", deploymentSchema);
