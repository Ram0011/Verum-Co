import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ChevronDown, ChevronLeft, ChevronRight, ShoppingBag, SlidersHorizontal, Star, X } from "lucide-react";
import { toast } from "sonner";

import { addToCart } from "@/api/cart.api";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { ProductsPageSkeleton } from "@/components/loading";
import useProducts from "@/hooks/useProducts";
import { formatCurrency } from "@/utils/formatCurrency";

const LIMIT = 12;
const CATEGORIES = ["Electronics", "Fashion", "Home"];
const PRICE_RANGES = [
    { label: "Under ₹1,000", min: "", max: "1000" },
    { label: "₹1,000 - ₹5,000", min: "1000", max: "5000" },
    { label: "₹5,000 - ₹10,000", min: "5000", max: "10000" },
    { label: "Over ₹10,000", min: "10000", max: "" },
];

const Stars = ({ rating }) => (
    <span className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
            <Star key={star} className={`h-3 w-3 ${star <= Math.round(rating || 0) ? "fill-[#c99a3d] text-[#c99a3d]" : "fill-[#ddd6c9] text-[#ddd6c9]"}`} />
        ))}
    </span>
);

const ProductItem = ({ product, index }) => {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const { refetchCart } = useCart();
    const [adding, setAdding] = useState(false);

    const handleAdd = async (e) => {
        e.preventDefault();

        if (!isAuthenticated) {
            toast.error("Please login to add items to your cart");
            navigate("/login");
            return;
        }

        try {
            setAdding(true);
            await addToCart(product._id, 1);
            await refetchCart();
            toast.success("Added to cart");
        } catch (error) {
            toast.error(error?.response?.data?.message || "Failed to add to cart");
        } finally {
            setAdding(false);
        }
    };

    const isSeller = user?.role === "seller";

    return (
        <div
            className="verum-card-in group flex flex-col border border-[#ded8ce] bg-[#f7f3ec] transition-all duration-300 hover:border-[#c99a3d] hover:shadow-[0_20px_45px_-30px_rgba(17,21,31,0.45)]"
            style={{ animationDelay: `${(index % LIMIT) * 45}ms` }}
        >
            <Link to={`/product/${product._id}`} className="flex flex-1 flex-col p-3.5">
                <div className="relative flex h-48 items-center justify-center overflow-hidden bg-[#eee8de] p-5">
                    {product.badge && (
                        <span className="absolute left-3 top-3 z-10 bg-[#11151f] px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#f7f3ec]">
                            {product.badge}
                        </span>
                    )}

                    <img src={product.images?.[0]?.url} alt={product.images?.[0]?.alt || product.name} loading="lazy" className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105" />
                </div>

                <h3 className="mt-4 line-clamp-2 min-h-10 font-serif text-lg font-semibold leading-tight text-[#11151f] transition-colors group-hover:text-[#c99a3d]">{product.name}</h3>

                <div className="mt-2 flex items-center gap-1.5">
                    <Stars rating={product.rating} />
                    <span className="text-[11px] font-semibold text-[#c99a3d]">{product.rating || 0}</span>
                    <span className="text-[11px] text-[#8b857c]">({product.reviews || 0})</span>
                </div>

                <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-base font-semibold text-[#11151f]">{formatCurrency(Number(product.price || 0))}</span>
                    {product.originalPrice > product.price && <span className="text-xs text-[#9b958c] line-through">{formatCurrency(Number(product.originalPrice))}</span>}
                </div>
            </Link>

            <div className="px-3.5 pb-3.5">
                <button
                    type="button"
                    onClick={handleAdd}
                    disabled={adding || isSeller || product.stock <= 0}
                    className="verum-btn-shine relative flex h-10 w-full items-center justify-center gap-2 overflow-hidden border border-[#11151f] bg-[#11151f] text-[10px] font-semibold uppercase tracking-[0.14em] text-white transition-all duration-300 hover:border-[#c99a3d] hover:bg-[#c99a3d] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {product.stock <= 0 ? "Out of stock" : isSeller ? "Seller cannot buy" : adding ? "Adding..." : (<><ShoppingBag className="h-3.5 w-3.5" />Add to bag</>)}
                </button>
            </div>
        </div>
    );
};

const Products = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

    const page = Number(searchParams.get("page")) || 1;
    const category = searchParams.get("category") || "";
    const search = searchParams.get("search") || "";
    const minPrice = searchParams.get("minPrice") || "";
    const maxPrice = searchParams.get("maxPrice") || "";
    const sort = searchParams.get("sort") || "newest";

    const { products, total, pages, loading, error } = useProducts(page, LIMIT, category, search, minPrice, maxPrice, sort);

    const setFilter = (key, value) => {
        const next = new URLSearchParams(searchParams);
        if (value) next.set(key, value);
        else next.delete(key);
        next.set("page", "1");
        setSearchParams(next);
    };

    const setPrice = (min, max) => {
        const next = new URLSearchParams(searchParams);
        if (min) next.set("minPrice", min);
        else next.delete("minPrice");
        if (max) next.set("maxPrice", max);
        else next.delete("maxPrice");
        next.set("page", "1");
        setSearchParams(next);
    };

    const goToPage = (nextPage) => {
        const next = new URLSearchParams(searchParams);
        next.set("page", String(nextPage));
        setSearchParams(next);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const clearFilters = () => {
        const next = new URLSearchParams();
        if (search) next.set("search", search);
        next.set("page", "1");
        setSearchParams(next);
    };

    const submitPrice = (e) => {
        e.preventDefault();
        const min = e.currentTarget.elements.minPrice.value.trim();
        const max = e.currentTarget.elements.maxPrice.value.trim();
        if (min && max && Number(min) > Number(max)) {
            toast.error("Minimum price cannot be more than maximum price");
            return;
        }
        setPrice(min, max);
    };

    const hasFilters = category || minPrice || maxPrice || sort !== "newest";
    const activeButton = "font-semibold text-[#c99a3d]";
    const idleButton = "text-[#45413b] hover:text-[#c99a3d]";

    const filterPanel = (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold text-[#11151f]">Filters</h2>
                {hasFilters && (
                    <button type="button" onClick={clearFilters} className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8b857c] underline-offset-2 transition hover:text-[#c99a3d] hover:underline">
                        Clear all
                    </button>
                )}
            </div>

            <div>
                <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8b857c]">Category</h3>
                <button type="button" onClick={() => setFilter("category", "")} className={`block w-full py-1.5 text-left text-sm transition-colors ${!category ? activeButton : idleButton}`}>
                    All
                </button>
                {CATEGORIES.map((item) => (
                    <button key={item} type="button" onClick={() => setFilter("category", item)} className={`block w-full py-1.5 text-left text-sm transition-colors ${category === item ? activeButton : idleButton}`}>
                        {item}
                    </button>
                ))}
            </div>

            <div className="border-t border-[#ded8ce] pt-5">
                <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8b857c]">Price</h3>
                {PRICE_RANGES.map((range) => {
                    const active = minPrice === range.min && maxPrice === range.max;
                    return (
                        <button key={range.label} type="button" onClick={() => setPrice(range.min, range.max)} className={`block w-full py-1.5 text-left text-sm transition-colors ${active ? activeButton : idleButton}`}>
                            {range.label}
                        </button>
                    );
                })}

                <form key={`${minPrice}-${maxPrice}`} onSubmit={submitPrice} className="mt-3 flex items-center gap-1.5">
                    <input name="minPrice" type="number" min="0" placeholder="Min" defaultValue={minPrice} className="h-9 w-full min-w-0 border border-[#d4ccbf] bg-[#f7f3ec] px-2 text-sm text-[#11151f] outline-none transition focus:border-[#c99a3d]" />
                    <span className="text-sm text-[#9b958c]">-</span>
                    <input name="maxPrice" type="number" min="0" placeholder="Max" defaultValue={maxPrice} className="h-9 w-full min-w-0 border border-[#d4ccbf] bg-[#f7f3ec] px-2 text-sm text-[#11151f] outline-none transition focus:border-[#c99a3d]" />
                    <button type="submit" className="h-9 shrink-0 border border-[#11151f] bg-[#11151f] px-3 text-[9px] font-semibold uppercase tracking-[0.12em] text-white transition hover:border-[#c99a3d] hover:bg-[#c99a3d]">Go</button>
                </form>
            </div>
        </div>
    );

    return (
        <section className="min-h-screen bg-[#f7f3ec] px-5 py-10 sm:px-8 sm:py-14 lg:px-10">
            <div className="mx-auto max-w-[1440px]">
                <p className="verum-fade-in mb-6 flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8b857c]">
                    <Link to="/" className="transition-colors hover:text-[#c99a3d]">Home</Link>
                    <span className="text-[#cfc6b8]">/</span>
                    <Link to="/products" className="transition-colors hover:text-[#c99a3d]">Products</Link>
                    {search && (
                        <>
                            <span className="text-[#cfc6b8]">/</span>
                            <span className="text-[#c99a3d]">"{search}"</span>
                        </>
                    )}
                </p>

                <div className="verum-card-in mb-8 border-b border-[#ded8ce] pb-8">
                    <div className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#c99a3d]">
                        <span className="h-px w-8 bg-[#c99a3d]" />
                        The Collection
                    </div>

                    <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                        <h1 className="font-serif text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-[#11151f] sm:text-5xl">
                            Explore <span className="verum-headline-shine"><span className="italic">Products.</span></span>
                        </h1>
                        <p className="max-w-sm text-sm leading-6 text-[#6f6b63] lg:text-right">
                            Discover products carefully selected for quality, design and everyday living.
                        </p>
                    </div>
                </div>

                <div className="flex gap-8">
                    <aside className="hidden w-56 shrink-0 lg:block">
                        <div className="verum-card-in sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto border border-[#ded8ce] bg-[#eee8de]/70 p-5 backdrop-blur-sm">
                            {filterPanel}
                        </div>
                    </aside>

                    <div className="min-w-0 flex-1">
                        <div className="verum-fade-in mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-[#ded8ce] pb-4">
                            <div>
                                <h2 className="font-serif text-2xl font-semibold text-[#11151f]">{category || "All Products"}</h2>
                                <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-[#8b857c]">
                                    {total === 0 ? "No results" : `Showing ${(page - 1) * LIMIT + 1}-${Math.min(page * LIMIT, total)} of ${total} results`}
                                    {search && <> for <span className="text-[#c99a3d]">"{search}"</span></>}
                                </p>
                                {search && (
                                    <button type="button" onClick={() => setFilter("search", "")} className="mt-2 inline-flex items-center gap-1 border border-[#d4ccbf] bg-[#eee8de] px-2 py-1 text-[11px] text-[#45413b] transition hover:border-[#c99a3d] hover:text-[#c99a3d]">
                                        "{search}"
                                        <X className="h-3 w-3" />
                                    </button>
                                )}
                            </div>

                            <div className="flex items-center gap-3">
                                <button type="button" onClick={() => setMobileFiltersOpen((value) => !value)} className="flex h-10 items-center gap-1.5 border border-[#d4ccbf] bg-[#f7f3ec] px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#45413b] transition hover:border-[#c99a3d] hover:text-[#c99a3d] lg:hidden">
                                    {mobileFiltersOpen ? <X className="h-3.5 w-3.5 text-[#c99a3d]" /> : <SlidersHorizontal className="h-3.5 w-3.5 text-[#c99a3d]" />}
                                    Filters
                                </button>

                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8b857c]">Sort by:</span>
                                    <div className="relative">
                                        <select value={sort} onChange={(e) => setFilter("sort", e.target.value)} className="h-10 appearance-none border border-[#d4ccbf] bg-[#f7f3ec] pl-3 pr-9 text-xs font-medium text-[#45413b] outline-none transition focus:border-[#c99a3d]">
                                            <option value="newest">Newest Arrivals</option>
                                            <option value="price-low">Price: Low to High</option>
                                            <option value="price-high">Price: High to Low</option>
                                        </select>
                                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8f887e]" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {mobileFiltersOpen && <div className="verum-card-in mb-5 border border-[#ded8ce] bg-[#eee8de]/70 p-5 lg:hidden">{filterPanel}</div>}

                        {loading && <ProductsPageSkeleton count={8} />}

                        {!loading && error && (
                            <div className="border border-[#d9b8b4] bg-[#f3e5e3] px-6 py-16 text-center">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a64b43]">Something went wrong</p>
                                <h2 className="mt-3 font-serif text-3xl font-semibold text-[#11151f]">We couldn't load the collection.</h2>
                                <p className="mt-2 text-sm text-[#7d716b]">Please try again in a moment.</p>
                            </div>
                        )}

                        {!loading && !error && products.length === 0 && (
                            <div className="border border-[#ded8ce] bg-[#eee8de] py-20 text-center">
                                <div className="mx-auto max-w-md px-6">
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#c99a3d]">No results</p>
                                    <h2 className="mt-3 font-serif text-3xl font-semibold text-[#11151f]">Nothing matched your search.</h2>
                                    <p className="mt-2 text-sm leading-6 text-[#6f6b63]">Try adjusting your category, price range or search term.</p>
                                    <button type="button" onClick={() => setSearchParams({ page: "1" })} className="mt-6 border border-[#11151f] px-6 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#11151f] transition hover:border-[#c99a3d] hover:text-[#c99a3d]">
                                        Clear Filters
                                    </button>
                                </div>
                            </div>
                        )}

                        {!loading && !error && products.length > 0 && (
                            <div key={`${page}-${category}-${search}-${minPrice}-${maxPrice}-${sort}`} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                {products.map((product, index) => (
                                    <ProductItem key={product._id} product={product} index={index} />
                                ))}
                            </div>
                        )}

                        {!loading && !error && pages > 1 && (
                            <div className="verum-fade-in mt-12 flex flex-wrap items-center justify-center gap-1.5 border-t border-[#ded8ce] pt-8">
                                <button type="button" disabled={page === 1} onClick={() => goToPage(page - 1)} className="mr-2 flex h-9 items-center gap-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6f6b63] transition hover:text-[#c99a3d] disabled:cursor-not-allowed disabled:opacity-30">
                                    <ChevronLeft className="h-3.5 w-3.5" />
                                    Previous
                                </button>
                                {Array.from({ length: pages }, (_, index) => index + 1).map((value) => (
                                    <button key={value} type="button" onClick={() => goToPage(value)} className={`flex h-9 min-w-9 items-center justify-center px-2 text-xs font-semibold transition ${value === page ? "bg-[#11151f] text-white" : "text-[#6f6b63] hover:bg-[#e3ddd2] hover:text-[#c99a3d]"}`}>
                                        {value}
                                    </button>
                                ))}
                                <button type="button" disabled={page === pages} onClick={() => goToPage(page + 1)} className="ml-2 flex h-9 items-center gap-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6f6b63] transition hover:text-[#c99a3d] disabled:cursor-not-allowed disabled:opacity-30">
                                    Next
                                    <ChevronRight className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Products;
