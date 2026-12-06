import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import {
    getWishlist,
    addToWishlist,
    removeFromWishlist,
} from "@/api/wishlist.api";

// Create the React context for wishlist state management
const WishlistContext = createContext();

export const WishlistProvider = ({ children }) => {
    const { isAuthenticated } = useAuth();
    // State for storing the wishlist data (products array)
    const [wishlist, setWishlist] = useState(null);
    // Loading state - true while fetching/updating wishlist
    const [loading, setLoading] = useState(true);
    // Error state - stores any error that occurs during API calls
    const [error, setError] = useState(null);
    // Ref to access the latest wishlist state in callbacks without stale closures
    // This avoids adding 'wishlist' to useCallback dependency arrays
    const wishlistRef = useRef(null);

    // Keep the ref synchronized with the current wishlist state
    // Runs after every render where wishlist changes
    useEffect(() => {
        wishlistRef.current = wishlist;
    }, [wishlist]);

    // Memoized function to fetch wishlist from the API.
    // Re-created when auth changes so guests never trigger a request.
    const fetchWishlist = useCallback(async () => {
        // Guests have no server wishlist — skip the request and clear stale data.
        if (!isAuthenticated) {
            setWishlist(null);
            setError(null);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            const data = await getWishlist();
            setWishlist(data);
            setError(null);
        } catch (err) {
            setError(err);
        } finally {
            setLoading(false);
        }
    }, [isAuthenticated]);

    // Fetch on mount and whenever the user logs in/out.
    useEffect(() => {
        fetchWishlist();
    }, [fetchWishlist]);

    // Check if a product exists in the wishlist
    // Uses wishlistRef to avoid stale closure - reads latest state without re-creating callback
    const isInWishlist = useCallback(
        async (productId) => {
            if (!isAuthenticated) return false;

            try {
                // Use cached ref value, or fetch fresh from API if ref is null
                const data = wishlistRef.current || (await getWishlist());

                // Check if any product in wishlist matches the given productId
                return data?.products?.some(
                    (product) => product._id.toString() === productId.toString(),
                );
            } catch (err) {
                console.error(err);
                return false;
            }
        },
        [isAuthenticated],
    );

    // Toggle wishlist status for a product (add if not present, remove if present)
    const toggleWishlist = useCallback(
        async (productId) => {
            if (!isAuthenticated) {
                throw new Error("Please login to manage your wishlist");
            }

            try {
                setLoading(true);

                // First check current wishlist status
                const isAlreadyIn = await isInWishlist(productId);

                // Call appropriate API based on current state
                if (isAlreadyIn) {
                    await removeFromWishlist(productId);
                } else {
                    await addToWishlist(productId);
                }

                // Refresh wishlist from server after mutation
                await fetchWishlist();

                // Return new state (true if added, false if removed)
                return !isAlreadyIn;
            } catch (err) {
                console.error(err);
                throw err;
            } finally {
                setLoading(false);
            }
        },
        [isAuthenticated, fetchWishlist, isInWishlist], // Dependencies needed for useCallback
    );

    // Provide wishlist state and methods to all child components
    return (
        <WishlistContext.Provider
            value={{
                wishlist,           // Current wishlist data (with products array)
                loading,            // Boolean - true during fetch/mutation
                error,              // Error object if any API call failed
                refetchWishlist: fetchWishlist,  // Manual refetch function
                isInWishlist,       // Function to check if product in wishlist
                toggleWishlist,     // Function to add/remove product from wishlist
            }}
        >
            {children}
        </WishlistContext.Provider>
    );
};

// Hook to access wishlist context in any component
export const useWishlistContext = () => {
    return useContext(WishlistContext);
};