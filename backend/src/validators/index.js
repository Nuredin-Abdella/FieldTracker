const Joi = require("joi");
const { getAllCategories } = require("../utils/categoryHelpers");
const { STATUS } = require("../utils/statusHelpers");

const validCategories = getAllCategories();
const validStatuses = Object.values(STATUS);

const locationSchema = Joi.object({
  lat: Joi.number().min(-90).max(90).allow(null),
  lng: Joi.number().min(-180).max(180).allow(null),
  latitude: Joi.number().min(-90).max(90).allow(null),
  longitude: Joi.number().min(-180).max(180).allow(null),
  address: Joi.string().max(500).allow("", null)
});

const passwordSchema = Joi.string()
  .min(8)
  .max(128)
  .pattern(/^(?=.*[A-Za-z])(?=.*\d).{8,}$/)
  .messages({
    "string.min": "Password must be at least 8 characters long",
    "string.pattern.base": "Password must be at least 8 characters and include at least one letter and one number"
  });

const authValidators = {
  register: Joi.object({
    email: Joi.string().trim().email().required(),
    password: passwordSchema.required(),
    confirmPassword: Joi.string().valid(Joi.ref("password")).optional().messages({
      "any.only": "Passwords do not match"
    }),
    fullName: Joi.string().trim().min(2).max(200).optional(),
    firstName: Joi.string().trim().min(1).max(100).optional(),
    lastName: Joi.string().trim().min(1).max(100).allow("").optional(),
    phoneNumber: Joi.string().trim().max(50).allow("", null).optional(),
    role: Joi.string().trim().optional()
  }).or("fullName", "firstName"),

  login: Joi.object({
    email: Joi.string().trim().email().required(),
    password: Joi.string().required()
  }),

  changePassword: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: passwordSchema.required(),
    confirmPassword: Joi.string().valid(Joi.ref("newPassword")).optional().messages({
      "any.only": "Passwords do not match"
    })
  }),

  refreshToken: Joi.object({
    refreshToken: Joi.string().required()
  })
};

const adminValidators = {
  createUser: Joi.object({
    email: Joi.string().trim().email().required(),
    password: passwordSchema.required(),
    fullName: Joi.string().trim().min(2).max(200).optional(),
    firstName: Joi.string().trim().min(1).max(100).optional(),
    lastName: Joi.string().trim().min(1).max(100).allow("").optional(),
    phoneNumber: Joi.string().trim().max(50).allow("", null).optional(),
    role: Joi.string().valid("field_worker", "coordinator", "admin").required(),
    mustChangePassword: Joi.boolean().optional(),
    confirmAdminCreation: Joi.boolean().optional()
  }).or("fullName", "firstName"),

  updateUser: Joi.object({
    email: Joi.string().trim().email().optional(),
    fullName: Joi.string().trim().min(2).max(200).optional(),
    firstName: Joi.string().trim().min(1).max(100).optional(),
    lastName: Joi.string().trim().min(1).max(100).allow("", null).optional(),
    phoneNumber: Joi.string().trim().max(50).allow("", null).optional(),
    role: Joi.string().valid("field_worker", "coordinator", "admin").optional()
  }),

  updateUserStatus: Joi.object({
    status: Joi.string().valid("active", "suspended").required(),
    reason: Joi.string().trim().max(500).allow("", null).optional()
  }),

  deleteUser: Joi.object({
    reason: Joi.string().trim().max(500).allow("", null).optional()
  }).default({}),

  resetPassword: Joi.object({
    temporaryPassword: passwordSchema.required(),
    mustChangePassword: Joi.boolean().default(true)
  }),

  rejectRegistration: Joi.object({
    reason: Joi.string().trim().max(500).allow("", null).optional()
  }),

  updateSettings: Joi.object({
    registration_policy: Joi.object({
      publicRegistrationEnabled: Joi.boolean().required(),
      requireAdminApproval: Joi.boolean().required(),
      allowedPublicRole: Joi.string().valid("field_worker").required()
    }).optional(),
    security_policy: Joi.object({
      minPasswordLength: Joi.number().integer().min(8).max(64).required(),
      requireTemporaryPasswordChange: Joi.boolean().required()
    }).optional(),
    sync_policy: Joi.object({
      maxBatchSize: Joi.number().integer().min(10).max(1000).required(),
      autoSyncEnabled: Joi.boolean().required()
    }).optional()
  })
};

const reportValidators = {
  create: Joi.object({
    id: Joi.string().uuid().optional(),
    title: Joi.string().trim().min(10).max(200).required(),
    description: Joi.string().trim().min(20).max(2000).required(),
    priority: Joi.string().valid("low", "medium", "high", "critical").default("medium"),
    category: Joi.string().valid(...validCategories).required(),
    location: locationSchema.optional().allow(null),
    locationLat: Joi.number().min(-90).max(90).allow(null),
    locationLng: Joi.number().min(-180).max(180).allow(null),
    locationAddress: Joi.string().max(500).allow("", null),
    status: Joi.string().valid(STATUS.DRAFT, STATUS.SUBMITTED).default(STATUS.DRAFT),
    createdNetworkStatus: Joi.string().valid("online", "offline").default("online"),
    networkStatus: Joi.string().valid("online", "offline").optional(),
    deviceId: Joi.string().max(255).optional(),
    createdAt: Joi.date().iso().optional()
  }),

  update: Joi.object({
    title: Joi.string().trim().min(10).max(200),
    description: Joi.string().trim().min(20).max(2000),
    priority: Joi.string().valid("low", "medium", "high", "critical"),
    category: Joi.string().valid(...validCategories),
    status: Joi.string().valid(...validStatuses),
    notes: Joi.string().max(1000).allow("", null),
    assignedTo: Joi.string().uuid().allow(null),
    location: locationSchema.allow(null),
    locationLat: Joi.number().min(-90).max(90).allow(null),
    locationLng: Joi.number().min(-180).max(180).allow(null),
    locationAddress: Joi.string().max(500).allow("", null)
  }),

  updateStatus: Joi.object({
    status: Joi.string().valid(...validStatuses).required(),
    notes: Joi.string().trim().max(1000).allow("", null),
    assignedTo: Joi.string().uuid().allow(null)
  })
};

const syncValidators = {
  sync: Joi.object({
    operations: Joi.array().items(
      Joi.object({
        id: Joi.string().uuid().optional(),
        operationType: Joi.string().valid("create", "update", "delete").required(),
        reportId: Joi.string().uuid().required(),
        localVersionNumber: Joi.number().integer().min(0).optional(),
        serverVersionNumber: Joi.number().integer().min(0).optional(),
        idempotencyKey: Joi.string().max(255).optional(),
        reportData: Joi.object().optional(),
        data: Joi.object().optional()
      })
    ).max(1000).required(),
    deviceId: Joi.string().optional(),
    networkStatus: Joi.string().valid("online", "offline").default("online")
  })
};

module.exports = {
  authValidators,
  adminValidators,
  reportValidators,
  syncValidators
};
