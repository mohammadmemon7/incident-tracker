const mongoose = require("mongoose");
const AppError = require("../utils/AppError");

function validateObjectId(paramName = "id") {
  return (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params[paramName])) {
      return next(new AppError(`Invalid ${paramName} parameter.`, 400));
    }
    return next();
  };
}

module.exports = validateObjectId;
