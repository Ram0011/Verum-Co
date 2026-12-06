import {
    ChevronDown,
    Heart,
    LogOut,
    Menu,
    Package,
    Search,
    ShoppingBag,
    User,
    X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useWishlistContext } from "@/context/WishlistContext";

const getInitials = (user) => {
    const name = user?.name?.trim();
    const email = user?.email?.trim();

    if (name) {
        const parts = name.split(/\s+/);

        if (parts.length > 1) {
            return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
        }

        return name.slice(0, 2).toUpperCase();
    }

    return email ? email.slice(0, 2).toUpperCase() : "U";
};

const Navbar = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const { isAuthenticated, user, logout } = useAuth();
    const userRole = user?.role;

    const [mobileOpen, setMobileOpen] = useState(false);
    // Stores the pathname on which the profile menu was opened.
    // When the route changes, the menu closes automatically without an effect.
    const [profileOpenPath, setProfileOpenPath] = useState(null);
    const [search, setSearch] = useState("");

    const profileRef = useRef(null);

    const profileOpen = profileOpenPath === location.pathname;

    const { cart, refetchCart } = useCart();

    const { wishlist, refetchWishlist } = useWishlistContext();

    const profileName = user?.name || user?.email?.split("@")[0] || "Account";
    const profileInitials = getInitials(user);

    /*
     * Refresh cart/wishlist when the user navigates.
     *
     * This is useful because an item can be added from
     * Product Details / Product Card and then the Navbar
     * should immediately reflect the new count.
     */
    useEffect(() => {
        if (!isAuthenticated) return;

        refetchCart?.();
        refetchWishlist?.();
    }, [isAuthenticated, location.pathname, refetchCart, refetchWishlist]);

    // Close the profile menu on outside click / Escape.
    useEffect(() => {
        if (!profileOpen) return;

        const handlePointerDown = (event) => {
            if (
                profileRef.current &&
                !profileRef.current.contains(event.target)
            ) {
                setProfileOpenPath(null);
            }
        };

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setProfileOpenPath(null);
            }
        };

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [profileOpen]);

    const cartCount =
        cart?.items?.reduce(
            (total, item) => total + Number(item.quantity || 0),
            0,
        ) || 0;

    const wishlistCount =
        wishlist?.items?.length || wishlist?.products?.length || 0;

    const handleSearch = (e) => {
        e.preventDefault();

        const value = search.trim();

        if (!value) {
            navigate("/products");
            setMobileOpen(false);
            return;
        }

        navigate(`/products?search=${encodeURIComponent(value)}&page=1`);

        setMobileOpen(false);
    };

    const handleLogout = () => {
        logout();

        setProfileOpenPath(null);
        setMobileOpen(false);

        navigate("/");
    };

    const navLinkClass = ({ isActive }) =>
        `relative text-sm font-medium transition-colors ${
            isActive ? "text-[#c99a3d]" : "text-[#45413b] hover:text-[#c99a3d]"
        }`;

    return (
        <header className="sticky top-0 z-50 border-b border-[#ded8ce] bg-[#f7f3ec]/95 backdrop-blur">
            <div className="mx-auto max-w-[1400px] px-6">
                <div className="flex h-20 items-center justify-between gap-8">
                    {/* Logo */}
                    <Link
                        to="/"
                        className="shrink-0"
                        onClick={() => setMobileOpen(false)}
                    >
                        <div className="font-serif text-2xl font-semibold tracking-tight text-[#11151f]">
                            Verum & Co.
                            <span className="ml-1 text-[#c99a3d]">•</span>
                        </div>

                        <div className="mt-0.5 text-[8px] font-medium tracking-[0.28em] text-[#777168]">
                            EST. ONLINE ATELIER
                        </div>
                    </Link>

                    {/* Desktop Search */}
                    <form
                        onSubmit={handleSearch}
                        className="hidden flex-1 md:block md:max-w-md"
                    >
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8f887e]" />

                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search the collection..."
                                className="h-11 w-full rounded-none border border-[#d9d2c7] bg-transparent pl-11 pr-4 text-sm text-[#17191f] outline-none transition placeholder:text-[#969087] focus:border-[#c99a3d]"
                            />
                        </div>
                    </form>

                    {/* Desktop Navigation */}
                    <nav className="hidden items-center gap-7 lg:flex">
                        <NavLink to="/" className={navLinkClass}>
                            Home
                        </NavLink>

                        <NavLink to="/products" className={navLinkClass}>
                            Shop
                        </NavLink>

                        {/* Wishlist */}
                        <NavLink
                            to="/wishlist"
                            className={({ isActive }) =>
                                `relative transition-colors ${
                                    isActive
                                        ? "text-[#c99a3d]"
                                        : "text-[#45413b] hover:text-[#c99a3d]"
                                }`
                            }
                            aria-label="Wishlist"
                        >
                            <Heart className="h-5 w-5" />

                            {isAuthenticated && wishlistCount > 0 && (
                                <span className="absolute -right-2.5 -top-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#11151f] px-1 text-[9px] font-semibold text-white">
                                    {wishlistCount > 99 ? "99+" : wishlistCount}
                                </span>
                            )}
                        </NavLink>

                        {/* Cart */}
                        <NavLink
                            to="/cart"
                            className={({ isActive }) =>
                                `relative transition-colors ${
                                    isActive
                                        ? "text-[#c99a3d]"
                                        : "text-[#45413b] hover:text-[#c99a3d]"
                                }`
                            }
                            aria-label="Cart"
                        >
                            <ShoppingBag className="h-5 w-5" />

                            {isAuthenticated && cartCount > 0 && (
                                <span className="absolute -right-2.5 -top-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#11151f] px-1 text-[9px] font-semibold text-white">
                                    {cartCount > 99 ? "99+" : cartCount}
                                </span>
                            )}
                        </NavLink>

                        {/* Account */}
                        {isAuthenticated ? (
                            <div className="relative" ref={profileRef}>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setProfileOpenPath(
                                            profileOpen
                                                ? null
                                                : location.pathname,
                                        )
                                    }
                                    aria-haspopup="menu"
                                    aria-expanded={profileOpen}
                                    aria-label="Open profile menu"
                                    className="flex items-center gap-2.5 border border-[#d9d2c7] py-1.5 pl-1.5 pr-3 transition-colors hover:border-[#c99a3d] rounded-xl"
                                >
                                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#11151f] font-serif text-[11px] font-semibold tracking-wide text-[#f7f3ec]">
                                        {profileInitials}
                                    </span>

                                    <span className="hidden max-w-28 truncate text-sm font-medium text-[#11151f] xl:block">
                                        {profileName}
                                    </span>

                                    <ChevronDown
                                        className={`h-3.5 w-3.5 text-[#8b857c] transition-transform duration-200 ${
                                            profileOpen ? "rotate-180" : ""
                                        }`}
                                    />
                                </button>

                                {profileOpen && (
                                    <div
                                        role="menu"
                                        aria-label="Profile menu"
                                        className="absolute right-0 top-[calc(100%+0.75rem)] w-64 border border-[#ded8ce] bg-[#f7f3ec] shadow-[0_24px_50px_-24px_rgba(17,21,31,0.45)]"
                                    >
                                        <div className="border-b border-[#e6e0d6] px-4 py-4">
                                            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#8b857c]">
                                                Signed in as
                                            </p>

                                            <p className="mt-1.5 truncate text-sm font-semibold text-[#11151f]">
                                                {profileName}
                                            </p>

                                            {user?.email && (
                                                <p className="mt-0.5 truncate text-xs text-[#8b857c]">
                                                    {user.email}
                                                </p>
                                            )}

                                            {user?.role && (
                                                <span className="mt-2.5 inline-block bg-[#eee8de] px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#6d675e]">
                                                    {user.role}
                                                </span>
                                            )}
                                        </div>

                                        <div className="p-2">
                                            {userRole === "seller" ? (
                                                <Link
                                                    to="/seller"
                                                    role="menuitem"
                                                    onClick={() =>
                                                        setProfileOpenPath(null)
                                                    }
                                                    className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-[#45413b] transition-colors hover:bg-[#eee8de] hover:text-[#11151f]"
                                                >
                                                    <Package className="h-4 w-4" />
                                                    Dashboard
                                                </Link>
                                            ) : userRole === "admin" ? (
                                                <Link
                                                    to="/admin"
                                                    role="menuitem"
                                                    onClick={() =>
                                                        setProfileOpenPath(null)
                                                    }
                                                    className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-[#45413b] transition-colors hover:bg-[#eee8de] hover:text-[#11151f]"
                                                >
                                                    <Package className="h-4 w-4" />
                                                    Dashboard
                                                </Link>
                                            ) : (
                                                <Link
                                                    to="/orders"
                                                    role="menuitem"
                                                    onClick={() =>
                                                        setProfileOpenPath(null)
                                                    }
                                                    className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-[#45413b] transition-colors hover:bg-[#eee8de] hover:text-[#11151f]"
                                                >
                                                    <Package className="h-4 w-4" />
                                                    My Orders
                                                </Link>
                                            )}

                                            <button
                                                type="button"
                                                role="menuitem"
                                                onClick={handleLogout}
                                                className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm font-medium text-[#a64b43] transition-colors hover:bg-[#f3e3df]"
                                            >
                                                <LogOut className="h-4 w-4" />
                                                Logout
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <NavLink to="/login" className={navLinkClass}>
                                <span className="flex items-center gap-2">
                                    <User className="h-4 w-4" />
                                    Login
                                </span>
                            </NavLink>
                        )}
                    </nav>

                    {/* Mobile Menu */}
                    <button
                        type="button"
                        onClick={() => setMobileOpen((value) => !value)}
                        className="rounded-full p-2 text-[#11151f] transition hover:bg-[#eee8de] lg:hidden"
                        aria-label="Toggle menu"
                    >
                        {mobileOpen ? (
                            <X className="h-5 w-5" />
                        ) : (
                            <Menu className="h-5 w-5" />
                        )}
                    </button>
                </div>

                {/* Mobile Menu */}
                {mobileOpen && (
                    <div className="max-h-[calc(100vh-5rem)] overflow-y-auto border-t border-[#ded8ce] py-5 lg:hidden">
                        {/* Search */}
                        <form onSubmit={handleSearch} className="mb-5">
                            <div className="relative">
                                <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8f887e]" />

                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search the collection..."
                                    className="h-11 w-full rounded-none border border-[#d9d2c7] bg-transparent pl-11 pr-4 text-sm outline-none focus:border-[#c99a3d]"
                                />
                            </div>
                        </form>

                        <nav className="flex flex-col">
                            <NavLink
                                to="/"
                                onClick={() => setMobileOpen(false)}
                                className={({ isActive }) =>
                                    `border-b border-[#ded8ce] py-4 text-sm font-medium ${
                                        isActive
                                            ? "text-[#c99a3d]"
                                            : "text-[#45413b]"
                                    }`
                                }
                            >
                                Home
                            </NavLink>

                            <NavLink
                                to="/products"
                                onClick={() => setMobileOpen(false)}
                                className={({ isActive }) =>
                                    `border-b border-[#ded8ce] py-4 text-sm font-medium ${
                                        isActive
                                            ? "text-[#c99a3d]"
                                            : "text-[#45413b]"
                                    }`
                                }
                            >
                                Shop
                            </NavLink>

                            {/* Wishlist */}
                            <NavLink
                                to="/wishlist"
                                onClick={() => setMobileOpen(false)}
                                className={({ isActive }) =>
                                    `flex items-center justify-between border-b border-[#ded8ce] py-4 text-sm font-medium ${
                                        isActive
                                            ? "text-[#c99a3d]"
                                            : "text-[#45413b]"
                                    }`
                                }
                            >
                                <span className="flex items-center gap-3">
                                    <Heart className="h-4 w-4" />
                                    Wishlist
                                </span>

                                {isAuthenticated && wishlistCount > 0 && (
                                    <span className="text-xs text-[#8b857c]">
                                        {wishlistCount}
                                    </span>
                                )}
                            </NavLink>

                            {/* Cart */}
                            <NavLink
                                to="/cart"
                                onClick={() => setMobileOpen(false)}
                                className={({ isActive }) =>
                                    `flex items-center justify-between border-b border-[#ded8ce] py-4 text-sm font-medium ${
                                        isActive
                                            ? "text-[#c99a3d]"
                                            : "text-[#45413b]"
                                    }`
                                }
                            >
                                <span className="flex items-center gap-3">
                                    <ShoppingBag className="h-4 w-4" />
                                    Cart
                                </span>

                                {isAuthenticated && cartCount > 0 && (
                                    <span className="text-xs text-[#8b857c]">
                                        {cartCount}
                                    </span>
                                )}
                            </NavLink>

                            {isAuthenticated ? (
                                <>
                                    <div className="flex items-center gap-3 border-b border-[#ded8ce] py-4">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#11151f] font-serif text-xs font-semibold tracking-wide text-[#f7f3ec]">
                                            {profileInitials}
                                        </span>

                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-[#11151f]">
                                                {profileName}
                                            </p>

                                            {user?.email && (
                                                <p className="truncate text-xs text-[#8b857c]">
                                                    {user.email}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <NavLink
                                        to="/orders"
                                        onClick={() => setMobileOpen(false)}
                                        className={({ isActive }) =>
                                            `flex items-center gap-3 border-b border-[#ded8ce] py-4 text-sm font-medium ${
                                                isActive
                                                    ? "text-[#c99a3d]"
                                                    : "text-[#45413b]"
                                            }`
                                        }
                                    >
                                        <Package className="h-4 w-4" />
                                        Orders
                                    </NavLink>

                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="flex items-center gap-3 py-4 text-left text-sm font-medium text-[#a64b43]"
                                    >
                                        <LogOut className="h-4 w-4" />
                                        Logout
                                    </button>
                                </>
                            ) : (
                                <NavLink
                                    to="/login"
                                    onClick={() => setMobileOpen(false)}
                                    className="flex items-center gap-3 py-4 text-sm font-medium text-[#45413b]"
                                >
                                    <User className="h-4 w-4" />
                                    Login
                                </NavLink>
                            )}
                        </nav>
                    </div>
                )}
            </div>
        </header>
    );
};

export default Navbar;
