import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { getCart } from "@/api/cart.api";

const CartContext = createContext();

export const CartProvider = ({ children }) => {
    const { isAuthenticated } = useAuth();

    const [cart, setCart] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchCart = useCallback(async () => {
        // Guests have no server cart — skip the request and clear stale data.
        if (!isAuthenticated) {
            setCart(null);
            setError(null);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            const data = await getCart();
            setCart(data);
            setError(null);
        } catch (err) {
            setError(err);
        } finally {
            setLoading(false);
        }
    }, [isAuthenticated]);

    useEffect(() => {
        fetchCart();
    }, [fetchCart]);

    const refetchCart = fetchCart;

    return (
        <CartContext.Provider value={{ cart, loading, error, refetchCart }}>
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => {
    return useContext(CartContext);
};