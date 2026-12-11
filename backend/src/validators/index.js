const Joi = require("joi");

const authValidators = {
  register: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).required(),
    firstName: Joi.string().required(),
    lastName: Joi.string().required(),
    role: Joi.string().valid("field_worker", "coordinator").default("field_worker")
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  refreshToken: Joi.object({
    refreshToken: Joi.string().required()
  })
};

const reportValidators = {
  create: Joi.object({
    title: Joi.string().min(10).max(200).required(),
    description: Joi.string().min(20).max(2000).required(),
    priority: Joi.string().valid("low", "medium", "high", "critical").default("medium"),
    category: Joi.string().required(),
    location: Joi.object({
      lat: Joi.number().min(-90).max(90),
      lng: Joi.number().min(-180).max(180),
      address: Joi.string()
    }).required(),
    status: Joi.string().valid("draft", "submitted", "assigned", "in_progress", "resolved", "rejected").default("draft"),
    createdNetworkStatus: Joi.string().valid("online", "offline").default("online")
  }),

  update: Joi.object({
    title: Joi.string().min(10).max(200),
    description: Joi.string().min(20).max(2000),
    priority: Joi.string().valid("low", "medium", "high", "critical"),
    category: Joi.string(),
    status: Joi.string().valid("draft", "submitted", "assigned", "in_progress", "resolved", "rejected"),
    location: Joi.object({
      lat: Joi.number().min(-90).max(90),
      lng: Joi.number().min(-180).max(180),
      address: Joi.string()
    })
  }),

  updateStatus: Joi.object({
    status: Joi.string().valid("draft", "submitted", "assigned", "in_progress", "resolved", "rejected").required(),
    notes: Joi.string()
  })
};

const syncValidators = {
  sync: Joi.object({
    operations: Joi.array().items(
      Joi.object({
        operationType: Joi.string().valid("create", "update", "delete").required(),
        reportId: Joi.string().uuid(),
        localVersionNumber: Joi.number(),
        serverVersionNumber: Joi.number(),
        data: Joi.object().required()
      })
    ).required(),
    deviceId: Joi.string().required(),
    networkStatus: Joi.string().valid("online", "offline").default("online")
  })
};

module.exports = {
  authValidators,
  reportValidators,
  syncValidators
};
