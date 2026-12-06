const express = require("express");
const app = express();
require("dotenv").config();
const cors = require("cors");
const connectDB = require("./config/db");
const { connectRedis } = require("./config/redis");
const errorHandler = require("./middleware/error.middleware");

if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

// Middlewares
app.use(express.json());
app.use(cors({ origin: "http://localhost:5173", credentials: true }));

// Server start
const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        await connectDB();
        // Connect Redis
        await connectRedis();

        // Load routes and limiters only after Redis is connected.
        // express-rate-limit initializes the store as soon as a limiter is
        // created, and RedisStore needs an open client to upload its scripts.
        const { apiLimiter } = require("./middleware/rateLimit.middleware");
        const authRoutes = require("./modules/auth/routes/auth.routes");
        const productRoute = require("./modules/product/routes/product.routes");
        const cartRoutes = require("./modules/cart/routes/cart.routes");
        const orderRoutes = require("./modules/order/routes/order.routes");
        const userRoutes = require("./modules/user/routes/user.routes");
        const wishlistRoutes = require("./modules/wishlist/routes/wishlist.routes");
        const adminRoutes = require("./modules/admin/routes/admin.routes");
        const sellerProductRoutes = require("./modules/product/routes/sellerProduct.routes");

        // Global API rate limiter (registered before the routes it protects)
        app.use("/api", apiLimiter);

        //Routes
        app.use("/api/auth", authRoutes);
        app.use("/api/products", productRoute);
        app.use("/api/cart", cartRoutes);
        app.use("/api/orders", orderRoutes);
        app.use("/api/user", userRoutes);
        app.use("/api/wishlist", wishlistRoutes);
        app.use("/api/admin", adminRoutes);
        app.use("/api/seller/products", sellerProductRoutes);

        //API TEST
        app.get("/", (req, res) => {
            res.send("API running");
        });

        // Error handler — registered last so it can catch errors from the routes
        app.use(errorHandler);

        // Start server
        app.listen(PORT, () => {
            console.log(`Server started on port ${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error);
        process.exit(1);
    }
}

startServer();
