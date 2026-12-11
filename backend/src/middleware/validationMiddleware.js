const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const details = error.details.map(d => ({
        field: d.path.join("."),
        message: d.message
      }));
      const err = new Error("Validation failed");
      err.isJoi = true;
      err.details = details;
      return next(err);
    }

    req.validatedBody = value;
    next();
  };
};

module.exports = { validate };
