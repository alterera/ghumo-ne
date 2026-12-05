import Joi from 'joi';

/**
 * Every environment variable the API reads must be declared here.
 * The app refuses to boot when a required variable is missing or malformed.
 */
export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().port().default(4000),
  LOG_LEVEL: Joi.string()
    .valid('trace', 'debug', 'info', 'warn', 'error')
    .default('info'),
  API_PUBLIC_URL: Joi.string().uri().default('http://localhost:4000'),
  CORS_ORIGINS: Joi.string().required(),
  SWAGGER_ENABLED: Joi.boolean().default(true),

  DATABASE_POOL_SIZE: Joi.number().integer().min(1).max(50).default(10),
  DATABASE_URL: Joi.string()
    .uri({ scheme: ['postgres', 'postgresql'] })
    .required(),

  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_ACCESS_TTL_SECONDS: Joi.number().integer().min(60).default(900),
  REFRESH_TOKEN_TTL_DAYS: Joi.number().integer().min(1).default(30),

  OTP_HASH_SECRET: Joi.string().min(32).required(),
  OTP_TTL_SECONDS: Joi.number().integer().min(60).default(300),
  OTP_MAX_ATTEMPTS: Joi.number().integer().min(1).default(5),
  OTP_RESEND_COOLDOWN_SECONDS: Joi.number().integer().min(0).default(30),
  OTP_MAX_PER_HOUR: Joi.number().integer().min(1).default(5),

  // WhatsApp messages are sent through the Alterera messaging API (api.alterera.net).
  WHATSAPP_ENABLED: Joi.boolean().default(false),
  WHATSAPP_API_BASE_URL: Joi.string()
    .uri()
    .default('https://api.alterera.net/api/v1'),
  WHATSAPP_API_KEY: Joi.string().when('WHATSAPP_ENABLED', {
    is: true,
    then: Joi.required(),
    otherwise: Joi.optional().allow(''),
  }),
  WHATSAPP_OTP_TEMPLATE_NAME: Joi.string().when('WHATSAPP_ENABLED', {
    is: true,
    then: Joi.required(),
    otherwise: Joi.optional().allow(''),
  }),
  WHATSAPP_TEMPLATE_LANGUAGE: Joi.string().default('en'),
  // Next phase: booking notification templates. Leave empty to disable.
  WHATSAPP_BOOKING_RECEIVED_TEMPLATE: Joi.string().optional().allow(''),
  WHATSAPP_BOOKING_CONFIRMED_TEMPLATE: Joi.string().optional().allow(''),

  BOOKING_HOLD_HOURS: Joi.number().integer().min(1).default(48),
  BOOKING_MAX_TRAVELLERS: Joi.number().integer().min(1).default(12),

  PAYMENT_GATEWAY: Joi.string()
    .valid('none', 'razorpay', 'cashfree')
    .default('none'),

  UPLOADS_DIR: Joi.string().default('./storage/uploads'),
  UPLOADS_PUBLIC_URL: Joi.string()
    .uri()
    .default('http://localhost:4000/uploads'),
  UPLOADS_SERVE_STATIC: Joi.boolean().default(false),
  UPLOADS_MAX_BYTES: Joi.number()
    .integer()
    .default(8 * 1024 * 1024),

  FRONTEND_REVALIDATE_URL: Joi.string().uri().optional().allow(''),
  FRONTEND_REVALIDATE_SECRET: Joi.string().when('FRONTEND_REVALIDATE_URL', {
    is: Joi.string().min(1).required(),
    then: Joi.string().min(16).required(),
    otherwise: Joi.optional().allow(''),
  }),

  THROTTLE_TTL_MS: Joi.number().integer().default(60_000),
  THROTTLE_LIMIT: Joi.number().integer().default(120),
});
