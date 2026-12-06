const { rateLimit } = require("express-rate-limit");
const { RedisStore } = require("rate-limit-redis");
const { redisClient } = require("../config/redis");

// Reuse the existing Redis connection
const createRedisStore = (prefix) => {
    return new RedisStore({
        prefix,
        sendCommand: (...args) => redisClient.sendCommand(args),
    });
};

// Reusable rate limiter configuration
const createLimiter = ({
    windowMs,
    limit,
    prefix,
    message,
    handler,
    skipSuccessfulRequests = false,
}) => {
    return rateLimit({
        windowMs,
        limit,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        store: createRedisStore(prefix),

        skipSuccessfulRequests,

        message: {
            success: false,
            message,
        },
        ...(handler && { handler }),

        statusCode: 429,
    });
};

// General API: 100 requests per 15 minutes
const apiLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    prefix: "rate-limit:api:",
    message: "Too many requests. Please try again later.",
});

// Customer login: 5 attempts per 15 minutes
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

const loginLimiter = createLimiter({
    windowMs: LOGIN_WINDOW_MS,
    limit: 5,
    prefix: "rate-limit:customer-login:",
    message: "Too many login attempts.",

    handler: (req, res, next, options) => {
        // Get actual Redis rate-limit expiry time
        const resetTime = req.rateLimit?.resetTime;

        // Calculate remaining time
        const remainingMs = resetTime
            ? Math.max(0, resetTime.getTime() - Date.now())
            : LOGIN_WINDOW_MS;

        // Convert to seconds and minutes
        const retryAfterSeconds = Math.max(1, Math.ceil(remainingMs / 1000));

        const retryAfterMinutes = Math.max(
            1,
            Math.ceil(retryAfterSeconds / 60),
        );

        res.set("Retry-After", String(retryAfterSeconds));

        return res.status(options.statusCode).json({
            success: false,
            message: `Too many login attempts. Please try again after ${retryAfterMinutes} minute${retryAfterMinutes === 1 ? "" : "s"}.`,
            retryAfterSeconds,
            retryAfterMinutes,
        });
    },
});

// Admin login: 5 attempts per 15 minutes
const adminLoginLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    prefix: "rate-limit:admin-login:",
    message:
        "Too many admin login attempts. Please try again after 15 minutes.",
    skipSuccessfulRequests: true,
});

// Registration: 5 requests per hour
const registerLimiter = createLimiter({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    prefix: "rate-limit:register:",
    message: "Too many registration attempts. Please try again after an hour.",
    skipSuccessfulRequests: true,
});

module.exports = {
    apiLimiter,
    loginLimiter,
    adminLoginLimiter,
    registerLimiter,
};
