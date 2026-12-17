const mongoose = require("mongoose");

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Service name is required."],
      trim: true,
      unique: true,
      minlength: [2, "Service name must be at least 2 characters."],
      maxlength: [60, "Service name must be at most 60 characters."],
    },
    description: {
      type: String,
      maxlength: [300, "Description must be at most 300 characters."],
    },
    owner: {
      type: String,
      required: [true, "Service owner is required."],
      trim: true,
    },
    environment: {
      type: String,
      enum: {
        values: ["development", "staging", "production"],
        message: "Environment must be development, staging, or production.",
      },
      default: "production",
    },
    status: {
      type: String,
      enum: {
        values: ["operational", "degraded", "down"],
        message: "Status must be operational, degraded, or down.",
      },
      default: "operational",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Service", serviceSchema);
