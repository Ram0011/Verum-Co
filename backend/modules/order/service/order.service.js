// const Cart = require("../../cart/model/cart.model");
// const Order = require("../../order/model/order.model");

// exports.createOrder = async (userId, shippingAddress) => {
//     const cart = await Cart.findOne({ user: userId }).populate("items.product");
//     if (!cart || cart.items.length == 0) {
//         throw new Error("Cart is Empty");
//     }

//     //snapshot items
//     const items = cart.items.map((item) => ({
//         productId: item.product._id,
//         name: item.product.name,
//         price: item.product.price,
//         quantity: item.quantity,
//         thumbnail: item.product.images?.[0]?.url || "",
//     }));

//     //calcualte total
//     const totalAmount = items.reduce(
//         (acc, item) => acc + item.price * item.quantity,
//         0,
//     );

//     const order = await Order.create({
//         user: userId,
//         items,
//         totalAmount,
//         shippingAddress,
//     });

//     //clear cart after order
//     cart.items = [];
//     await cart.save();
//     return order;
// };

// exports.getMyOrders = async (userId) => {
//     const orders = await Order.find({ user: userId }).sort({ createdAt: -1 });

//     return orders;
// };

const Cart = require("../../cart/model/cart.model");

const SPRING_ORDER_SERVICE_URL =
    process.env.SPRING_ORDER_SERVICE_URL || "http://localhost:8080";

const normalizeOrder = (order) => ({
    _id: String(order.id),
    user: order.customerId,
    items: (order.items || []).map((item) => ({
        productId: item.productId,
        name: item.name,
        price: Number(item.price),
        quantity: item.quantity,
        thumbnail: item.thumbnail || "",
    })),
    totalAmount: Number(order.totalAmount),
    shippingAddress: {
        fullName: order.shippingFullName,
        address: order.shippingAddress,
        city: order.shippingCity,
        postalCode: order.shippingPostalCode,
        country: order.shippingCountry,
    },
    status: String(order.status).toLowerCase(),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
});

exports.createOrder = async (userId, shippingAddress) => {
    const cart = await Cart.findOne({ user: userId }).populate("items.product");

    if (!cart || cart.items.length === 0) {
        const error = new Error("Cart is Empty");
        error.statusCode = 400;
        throw error;
    }

    if (
        !shippingAddress ||
        !shippingAddress.fullName ||
        !shippingAddress.address ||
        !shippingAddress.city ||
        !shippingAddress.postalCode ||
        !shippingAddress.country
    ) {
        const error = new Error("Complete shipping details are required");
        error.statusCode = 400;
        throw error;
    }

    const items = cart.items.map((item) => {
        if (!item.product) {
            const error = new Error("A product in your cart no longer exists");
            error.statusCode = 400;
            throw error;
        }

        return {
            productId: String(item.product._id),
            name: item.product.name,
            price: item.product.price,
            quantity: item.quantity,
            thumbnail: item.product.images?.[0]?.url || "",
        };
    });

    const requestBody = {
        customerId: String(userId),
        items,
        shippingAddress,
    };

    const response = await fetch(`${SPRING_ORDER_SERVICE_URL}/api/orders`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
    });

    const responseBody = await response.json().catch(() => null);

    if (!response.ok) {
        const error = new Error(
            responseBody?.message ||
                responseBody?.error ||
                "Order service failed to create the order",
        );

        error.statusCode = response.status >= 500 ? 502 : response.status;

        throw error;
    }

    // Spring Boot has confirmed that the order was saved.
    cart.items = [];
    await cart.save();

    return normalizeOrder(responseBody);
};

exports.getMyOrders = async (userId) => {
    const response = await fetch(
        `${SPRING_ORDER_SERVICE_URL}/api/orders/customer/${encodeURIComponent(userId)}`,
    );

    const responseBody = await response.json().catch(() => null);

    if (!response.ok) {
        const error = new Error(
            "Could not retrieve your orders from the order service",
        );
        error.statusCode = response.status >= 500 ? 502 : response.status;
        throw error;
    }

    return responseBody.map(normalizeOrder);
};
