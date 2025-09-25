/**
 * Request Validation Middleware
 * Validates request data using Joi schemas
 */

const Joi = require('joi');
const { createAppError } = require('./errorHandler');

/**
 * Validation middleware factory
 */
const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error } = schema.validate(req[property], { 
      abortEarly: false,
      stripUnknown: true 
    });

    if (error) {
      const details = error.details.map(detail => detail.message);
      return next(createAppError('Validation failed', 400, 'VALIDATION_ERROR'));
    }

    next();
  };
};

/**
 * User validation schemas
 */
const userSchemas = {
  register: Joi.object({
    name: Joi.string()
      .min(2)
      .max(50)
      .trim()
      .required()
      .messages({
        'string.min': 'Name must be at least 2 characters long',
        'string.max': 'Name cannot exceed 50 characters',
        'any.required': 'Name is required'
      }),
    email: Joi.string()
      .email()
      .lowercase()
      .trim()
      .required()
      .messages({
        'string.email': 'Please provide a valid email address',
        'any.required': 'Email is required'
      }),
    password: Joi.string()
      .min(6)
      .max(128)
      .required()
      .messages({
        'string.min': 'Password must be at least 6 characters long',
        'string.max': 'Password cannot exceed 128 characters',
        'any.required': 'Password is required'
      })
  }),

  login: Joi.object({
    email: Joi.string()
      .email()
      .lowercase()
      .trim()
      .required()
      .messages({
        'string.email': 'Please provide a valid email address',
        'any.required': 'Email is required'
      }),
    password: Joi.string()
      .required()
      .messages({
        'any.required': 'Password is required'
      })
  }),

  updateStatus: Joi.object({
    status: Joi.string()
      .valid('online', 'away', 'busy', 'offline')
      .required()
      .messages({
        'any.only': 'Status must be one of: online, away, busy, offline',
        'any.required': 'Status is required'
      })
  }),

  updateProfile: Joi.object({
    name: Joi.string()
      .min(2)
      .max(50)
      .trim()
      .optional(),
    avatar: Joi.string()
      .uri()
      .optional()
      .messages({
        'string.uri': 'Avatar must be a valid URL'
      })
  })
};

/**
 * Room validation schemas
 */
const roomSchemas = {
  create: Joi.object({
    name: Joi.string()
      .min(2)
      .max(50)
      .trim()
      .required()
      .messages({
        'string.min': 'Room name must be at least 2 characters long',
        'string.max': 'Room name cannot exceed 50 characters',
        'any.required': 'Room name is required'
      }),
    description: Joi.string()
      .max(200)
      .trim()
      .optional()
      .allow('')
      .messages({
        'string.max': 'Description cannot exceed 200 characters'
      }),
    type: Joi.string()
      .valid('public', 'private', 'direct')
      .default('public')
      .messages({
        'any.only': 'Room type must be one of: public, private, direct'
      })
  }),

  update: Joi.object({
    name: Joi.string()
      .min(2)
      .max(50)
      .trim()
      .optional(),
    description: Joi.string()
      .max(200)
      .trim()
      .optional()
      .allow('')
  })
};

/**
 * Message validation schemas
 */
const messageSchemas = {
  create: Joi.object({
    content: Joi.string()
      .min(1)
      .max(1000)
      .trim()
      .required()
      .messages({
        'string.min': 'Message content cannot be empty',
        'string.max': 'Message content cannot exceed 1000 characters',
        'any.required': 'Message content is required'
      }),
    type: Joi.string()
      .valid('text', 'image', 'file', 'system')
      .default('text')
      .messages({
        'any.only': 'Message type must be one of: text, image, file, system'
      }),
    replyTo: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .optional()
      .messages({
        'string.pattern.base': 'Reply to must be a valid message ID'
      })
  }),

  update: Joi.object({
    content: Joi.string()
      .min(1)
      .max(1000)
      .trim()
      .required()
      .messages({
        'string.min': 'Message content cannot be empty',
        'string.max': 'Message content cannot exceed 1000 characters',
        'any.required': 'Message content is required'
      })
  }),

  reaction: Joi.object({
    emoji: Joi.string()
      .min(1)
      .max(10)
      .required()
      .messages({
        'string.min': 'Emoji cannot be empty',
        'string.max': 'Emoji cannot exceed 10 characters',
        'any.required': 'Emoji is required'
      })
  })
};

/**
 * Query parameter validation schemas
 */
const querySchemas = {
  pagination: Joi.object({
    page: Joi.number()
      .integer()
      .min(1)
      .default(1)
      .messages({
        'number.base': 'Page must be a number',
        'number.integer': 'Page must be an integer',
        'number.min': 'Page must be at least 1'
      }),
    limit: Joi.number()
      .integer()
      .min(1)
      .max(100)
      .default(50)
      .messages({
        'number.base': 'Limit must be a number',
        'number.integer': 'Limit must be an integer',
        'number.min': 'Limit must be at least 1',
        'number.max': 'Limit cannot exceed 100'
      })
  }),

  search: Joi.object({
    q: Joi.string()
      .min(1)
      .max(100)
      .trim()
      .required()
      .messages({
        'string.min': 'Search query cannot be empty',
        'string.max': 'Search query cannot exceed 100 characters',
        'any.required': 'Search query is required'
      })
  })
};

/**
 * Parameter validation schemas
 */
const paramSchemas = {
  objectId: Joi.object({
    id: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
      .messages({
        'string.pattern.base': 'Invalid ID format',
        'any.required': 'ID is required'
      })
  }),

  roomId: Joi.object({
    roomId: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
      .messages({
        'string.pattern.base': 'Invalid room ID format',
        'any.required': 'Room ID is required'
      })
  }),

  messageId: Joi.object({
    messageId: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
      .messages({
        'string.pattern.base': 'Invalid message ID format',
        'any.required': 'Message ID is required'
      })
  })
};

/**
 * Validation middleware exports
 */
module.exports = {
  validate,
  userSchemas,
  roomSchemas,
  messageSchemas,
  querySchemas,
  paramSchemas
};
