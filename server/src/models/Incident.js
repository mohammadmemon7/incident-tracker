const mongoose = require("mongoose");

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Incident title is required."],
      trim: true,
      minlength: [3, "Incident title must be at least 3 characters."],
      maxlength: [120, "Incident title must be at most 120 characters."],
    },
    description: {
      type: String,
      maxlength: [1000, "Description must be at most 1000 characters."],
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: [true, "Service is required."],
    },
    severity: {
      type: String,
      required: [true, "Severity is required."],
      enum: {
        values: ["low", "medium", "high", "critical"],
        message: "Severity must be low, medium, high, or critical.",
      },
    },
    status: {
      type: String,
      enum: {
        values: ["open", "investigating", "resolved"],
        message: "Status must be open, investigating, or resolved.",
      },
      default: "open",
    },
    reportedBy: {
      type: String,
      required: [true, "Reporter is required."],
      trim: true,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

incidentSchema.index({ status: 1, severity: 1 });
incidentSchema.index({ service: 1 });

function resolveTimestampForStatus(status) {
  return status === "resolved" ? new Date() : null;
}

incidentSchema.pre("save", function () {
  if (!this.isModified("status")) {
    return;
  }

  this.resolvedAt = resolveTimestampForStatus(this.status);
});

incidentSchema.pre("findOneAndUpdate", function () {
  const update = this.getUpdate();
  if (!update || Array.isArray(update)) {
    return;
  }

  const nextStatus = update.$set?.status ?? update.status;
  if (nextStatus === undefined) {
    return;
  }

  // Keep resolvedAt derived from status rather than caller-supplied values.
  delete update.resolvedAt;
  if (update.$unset && "resolvedAt" in update.$unset) {
    delete update.$unset.resolvedAt;
  }

  this.set({ resolvedAt: resolveTimestampForStatus(nextStatus) });
});

module.exports = mongoose.model("Incident", incidentSchema);
