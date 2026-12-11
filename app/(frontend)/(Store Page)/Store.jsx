import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import {
    Animated,
    Alert,
    FlatList,
    Image,
    Platform,
    Pressable,
    StyleSheet,
    Text as NativeText,
    View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../root_styles";
import { DoodleEmpty, PlaneLoader } from "../components/doodles";
import { PinDrop, StaggerIn, Twinkle } from "../components/motion";
import { PeekingBuddy } from "../components/buddies";
import Text, { Header1 } from "../../../src/components/text_styles";
import Button from "../../../src/components/button";
import Base from "../../../src/components/base";
import Search_Bar from "../../../src/components/search_bar";
import TabBar from "../../../src/components/tab_bar";
import CatalogOptions from "../../../src/components/catalog-options";
import Shopping_Cart_Image from "../../../assets/images/shopping_cart.png";
import {
    formatCategory,
    formatListingPrice,
    formatSellerName,
} from "../../../lib/recommendations";
import { getMarketplaceListings } from "../../../lib/api/listings";
import {
    getFavoriteListingIds,
    setListingFavorite,
} from "../../../lib/api/favorites";
import { services, serviceRateNumber } from "../../../data/services";
import { fonts } from "../components/type";

const FavoriteHeart = ({ active }) => {
    const scale = useRef(new Animated.Value(1)).current;
    const rotation = useRef(new Animated.Value(0)).current;
    const previousActive = useRef(active);

    useEffect(() => {
        if (previousActive.current === active) return;
        previousActive.current = active;
        scale.setValue(1);
        rotation.setValue(0);
        Animated.sequence([
            Animated.parallel([
                Animated.timing(scale, {
                    toValue: 1.3,
                    duration: 130,
                    useNativeDriver: true,
                }),
                Animated.timing(rotation, {
                    toValue: 1,
                    duration: 130,
                    useNativeDriver: true,
                }),
            ]),
            Animated.parallel([
                Animated.timing(scale, {
                    toValue: 1,
                    duration: 160,
                    useNativeDriver: true,
                }),
                Animated.timing(rotation, {
                    toValue: 0,
                    duration: 160,
                    useNativeDriver: true,
                }),
            ]),
        ]).start();
    }, [active, rotation, scale]);

    return (
        <Animated.View
            style={{
                transform: [
                    { scale },
                    {
                        rotate: rotation.interpolate({
                            inputRange: [0, 1],
                            outputRange: ["0deg", "-10deg"],
                        }),
                    },
                ],
            }}
        >
            <Ionicons
                name={active ? "heart" : "heart-outline"}
                size={16}
                color={active ? colors.maroon : colors.ink}
            />
        </Animated.View>
    );
};

const Listing_Card = (props) => {
    const router = useRouter();
    const rotation = `${(((props.id * 37) % 401) - 200) / 100}deg`;

    return (
        <View
            style={[styles.card_wrapper, { transform: [{ rotate: rotation }] }]}
        >
            <View style={styles.card_pin} />
            <Pressable
                style={styles.card}
                onPress={() =>
                    router.push(`/Store/Listing/Marketplace/live-${props.id}`)
                }
            >
                <View style={styles.cardPhoto}>
                    {props.imageUrl ? (
                        <Image
                            source={{ uri: props.imageUrl }}
                            style={styles.cardPhotoImage}
                            resizeMode="cover"
                        />
                    ) : (
                        <Text style={styles.photo_placeholder}>[photo]</Text>
                    )}
                    <View
                        pointerEvents="none"
                        style={styles.cardPhotoShadow}
                    />
                    <View
                        style={[
                            styles.cardPhotoHeader,
                            !props.status &&
                                styles.cardPhotoHeaderWithoutCondition,
                        ]}
                    >
                        {props.status && (
                            <Text style={styles.statusLabel}>
                                {props.status}
                            </Text>
                        )}
                    </View>
                    <Button
                        style={styles.favoriteButton}
                        disabled={props.favoriteBusy}
                        onPress={(event) => {
                            event.stopPropagation();
                            props.onToggleFavorite();
                        }}
                        accessibilityLabel={
                            props.isFavorite
                                ? "Remove listing from favorites"
                                : "Add listing to favorites"
                        }
                    >
                        <FavoriteHeart active={props.isFavorite} />
                    </Button>
                </View>
                <View style={styles.cardInfo}>
                    <NativeText style={styles.cardTitle} numberOfLines={2}>
                        {props.title}
                    </NativeText>
                    <View style={styles.sellerRow}>
                        <View style={styles.sellerDot}>
                            <Text style={styles.sellerInitials}>
                                {props.initials}
                            </Text>
                        </View>
                        <NativeText style={styles.sellerName} numberOfLines={1}>
                            {props.seller}
                        </NativeText>
                    </View>
                    <View style={styles.priceRow}>
                        <Text style={styles.priceLabel}>Price</Text>
                        <Text style={styles.price}>{props.price}</Text>
                    </View>
                </View>
                <Text style={styles.cardCategory}>{props.category}</Text>
            </Pressable>
        </View>
    );
};

// one service, pinned like the listing cards. services are demo data for now (data/services.ts)
const Service_Card = ({ service }) => {
    const router = useRouter();
    const rotation = `${(((Number(service.id) * 37) % 401) - 200) / 100}deg`;

    return (
        <View
            style={[styles.card_wrapper, { transform: [{ rotate: rotation }] }]}
        >
            <View style={styles.card_pin} />
            <Pressable
                style={styles.card}
                onPress={() =>
                    router.push(`/Store/Listing/Service/${service.id}`)
                }
                accessibilityLabel={`Open ${service.title}`}
            >
                <View style={[styles.cardPhoto, styles.servicePhoto]}>
                    <Image
                        source={service.image}
                        style={styles.cardPhotoImage}
                        resizeMode="cover"
                        accessibilityLabel={`${service.category} service`}
                    />
                    <View
                        pointerEvents="none"
                        style={styles.cardPhotoShadow}
                    />
                </View>
                <View style={styles.cardInfo}>
                    <NativeText style={styles.cardTitle} numberOfLines={2}>
                        {service.title}
                    </NativeText>
                    <View style={styles.sellerRow}>
                        <View style={styles.sellerDot}>
                            <Text style={styles.sellerInitials}>
                                {service.initials}
                            </Text>
                        </View>
                        <NativeText style={styles.sellerName} numberOfLines={1}>
                            {service.provider}
                        </NativeText>
                    </View>
                    <View style={styles.priceRow}>
                        <Text style={styles.priceLabel}>Rate</Text>
                        <Text style={styles.price}>
                            {service.rate}
                            {service.rateUnit ? (
                                <Text style={styles.rateUnit}>
                                    {service.rateUnit}
                                </Text>
                            ) : null}
                        </Text>
                    </View>
                </View>
                <Text style={styles.cardCategory}>{service.category}</Text>
            </Pressable>
        </View>
    );
};

const SearchSuggestions = ({ listings, visible, onSelect }) => {
    const entrance = useRef(new Animated.Value(0)).current;
    const [shouldRender, setShouldRender] = useState(visible);
    const lastVisibleListings = useRef(listings);

    if (visible) lastVisibleListings.current = listings;

    useEffect(() => {
        if (visible) {
            setShouldRender(true);
            entrance.setValue(0);
            const animation = Animated.spring(entrance, {
                toValue: 1,
                friction: 9,
                tension: 105,
                useNativeDriver: true,
            });
            animation.start();
            return () => animation.stop();
        }

        if (!shouldRender) return;
        const animation = Animated.timing(entrance, {
            toValue: 0,
            duration: 150,
            useNativeDriver: true,
        });
        animation.start(({ finished }) => {
            if (finished) setShouldRender(false);
        });
        return () => animation.stop();
    }, [entrance, shouldRender, visible]);

    if (!shouldRender) return null;
    const displayedListings = visible ? listings : lastVisibleListings.current;

    return (
        <Animated.View
            style={[
                styles.search_suggestions,
                {
                    opacity: entrance,
                    transform: [
                        {
                            translateY: entrance.interpolate({
                                inputRange: [0, 1],
                                outputRange: [-10, 0],
                            }),
                        },
                        {
                            scale: entrance.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0.98, 1],
                            }),
                        },
                    ],
                },
            ]}
        >
            {displayedListings.map((listing, index) => (
                <Pressable
                    key={listing.listing_id}
                    style={[
                        styles.search_suggestion,
                        index < displayedListings.length - 1 &&
                            styles.search_suggestion_border,
                    ]}
                    onPress={() => onSelect(listing.listing_id)}
                    accessibilityLabel={`Open ${listing.title}`}
                >
                    <Ionicons name="search" size={17} color={colors.muted} />
                    <View style={styles.search_suggestion_text}>
                        <NativeText
                            style={styles.search_suggestion_title}
                            numberOfLines={1}
                        >
                            {listing.title}
                        </NativeText>
                        <NativeText
                            style={styles.search_suggestion_category}
                            numberOfLines={1}
                        >
                            {formatCategory(listing.category)} · {" "}
                            {formatListingPrice(listing.price)}
                        </NativeText>
                    </View>
                </Pressable>
            ))}
        </Animated.View>
    );
};

const Store = () => {
    const [enabledFilters, setEnabledFilters] = useState({
        "Under $25": false,
        Favorites: false,
        Furniture: false,
        Electronics: false,
        Textbooks: false,
        Clothing: false,
        Convenience: false,
        Distance: false,
        filter: false,
        sort: false,
    });
    const [activePanel, setActivePanel] = useState(null);
    const closePanel = useCallback(() => setActivePanel(null), []);
    const router = useRouter();
    const [listings, setListings] = useState([]);
    const [loadingListings, setLoadingListings] = useState(true);
    const [listingError, setListingError] = useState(null);
    const [current_tab, set_new_tab] = useState("marketplace");
    const [searchQuery, setSearchQuery] = useState("");
    const [searchFocused, setSearchFocused] = useState(false);
    const [favoriteListingIds, setFavoriteListingIds] = useState(new Set());
    const [favoriteBusyIds, setFavoriteBusyIds] = useState(new Set());
    const [sortConfig, setSortConfig] = useState({
        field: "Date Published",
        direction: "Descending",
    });

    const categoryFilters = [
        "Furniture",
        "Electronics",
        "Textbooks",
        "Clothing",
    ];
    const selectedCategories = categoryFilters.filter(
        (category) => enabledFilters[category],
    );
    const filteredListings = listings.filter((listing) => {
        if (
            selectedCategories.length > 0 &&
            !selectedCategories.includes(formatCategory(listing.category))
        )
            return false;
        if (enabledFilters["Under $25"] && Number(listing.price) > 25)
            return false;
        if (
            enabledFilters.Favorites &&
            !favoriteListingIds.has(listing.listing_id)
        )
            return false;
        return true;
    });
    // a calendar "Borrow for this" chip opens the store as /Store?q=Kurta:
    // put that word in the search bar and show marketplace listings
    const { q: incomingQuery } = useLocalSearchParams();
    useEffect(() => {
        if (typeof incomingQuery === "string" && incomingQuery.trim()) {
            setSearchQuery(incomingQuery);
            set_new_tab("marketplace");
        }
    }, [incomingQuery]);
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase();
    const scoreListing = useCallback(
        (listing) => {
            if (!normalizedQuery) return 0;

            const title = listing.title.toLocaleLowerCase();
            const category = formatCategory(
                listing.category,
            ).toLocaleLowerCase();
            const seller = formatSellerName(
                listing.seller_name,
            ).toLocaleLowerCase();
            const description = (listing.description ?? "").toLocaleLowerCase();

            if (title === normalizedQuery) return 5;
            if (title.startsWith(normalizedQuery)) return 4;
            if (title.includes(normalizedQuery)) return 3;
            if (
                category.startsWith(normalizedQuery) ||
                seller.startsWith(normalizedQuery)
            )
                return 2;
            if (
                category.includes(normalizedQuery) ||
                seller.includes(normalizedQuery) ||
                description.includes(normalizedQuery)
            )
                return 1;
            return 0;
        },
        [normalizedQuery],
    );
    const visibleListings = useMemo(() => {
        const scoredListings = filteredListings
            .map((listing) => ({ listing, score: scoreListing(listing) }))
            .filter(({ score }) => !normalizedQuery || score > 0);

        if (sortConfig.direction === "Unsorted")
            return scoredListings.map(({ listing }) => listing);

        const direction = sortConfig.direction === "Ascending" ? 1 : -1;
        return scoredListings
            .sort((a, b) => {
                let comparison = 0;
                if (sortConfig.field === "Name")
                    comparison = a.listing.title.localeCompare(b.listing.title);
                if (sortConfig.field === "Seller")
                    comparison = formatSellerName(
                        a.listing.seller_name,
                    ).localeCompare(formatSellerName(b.listing.seller_name));
                if (sortConfig.field === "Price")
                    comparison =
                        Number(a.listing.price) - Number(b.listing.price);
                if (sortConfig.field === "Date Published")
                    comparison =
                        new Date(a.listing.created_at).getTime() -
                        new Date(b.listing.created_at).getTime();
                if (sortConfig.field === "Relevance")
                    comparison = a.score - b.score;
                return (
                    comparison * direction ||
                    a.listing.title.localeCompare(b.listing.title)
                );
            })
            .map(({ listing }) => listing);
    }, [filteredListings, normalizedQuery, scoreListing, sortConfig]);
    const showingServices = current_tab === "services";
    const visibleServices = useMemo(() => {
        const matching = services.filter((service) => {
            if (enabledFilters["Under $25"] && serviceRateNumber(service) > 25)
                return false;
            if (!normalizedQuery) return true;
            return `${service.title} ${service.category} ${service.provider} ${service.description}`
                .toLocaleLowerCase()
                .includes(normalizedQuery);
        });
        if (sortConfig.direction === "Unsorted") return matching;
        const direction = sortConfig.direction === "Ascending" ? 1 : -1;
        return [...matching].sort((a, b) => {
            let comparison = 0;
            if (sortConfig.field === "Name")
                comparison = a.title.localeCompare(b.title);
            if (sortConfig.field === "Seller")
                comparison = a.provider.localeCompare(b.provider);
            if (sortConfig.field === "Price")
                comparison = serviceRateNumber(a) - serviceRateNumber(b);
            return comparison * direction;
        });
    }, [enabledFilters, normalizedQuery, sortConfig]);
    const searchSuggestions =
        !showingServices && searchFocused && normalizedQuery
            ? visibleListings.slice(0, 5)
            : [];

    useFocusEffect(
        useCallback(() => {
            let active = true;

            const loadListings = async () => {
                setLoadingListings(true);
                setListingError(null);

                try {
                    const [marketplaceListings, favoriteIds] =
                        await Promise.all([
                            getMarketplaceListings(),
                            getFavoriteListingIds(),
                        ]);

                    if (active) {
                        setListings(marketplaceListings);
                        setFavoriteListingIds(new Set(favoriteIds));
                    }
                } catch (error) {
                    if (active) {
                        setListingError(
                            error instanceof Error
                                ? error.message
                                : "Could not load listings. Please sign in and try again.",
                        );
                    }
                } finally {
                    if (active) setLoadingListings(false);
                }
            };

            loadListings();
            return () => {
                active = false;
            };
        }, []),
    );

    const toggleFavorite = async (listingId) => {
        if (favoriteBusyIds.has(listingId)) return;
        const wasFavorite = favoriteListingIds.has(listingId);
        setFavoriteBusyIds((current) => new Set(current).add(listingId));
        setFavoriteListingIds((current) => {
            const next = new Set(current);
            if (wasFavorite) next.delete(listingId);
            else next.add(listingId);
            return next;
        });

        try {
            await setListingFavorite(listingId, !wasFavorite);
        } catch (error) {
            setFavoriteListingIds((current) => {
                const next = new Set(current);
                if (wasFavorite) next.add(listingId);
                else next.delete(listingId);
                return next;
            });
            Alert.alert(
                "Could not update favorite",
                error instanceof Error ? error.message : "Please try again.",
            );
        } finally {
            setFavoriteBusyIds((current) => {
                const next = new Set(current);
                next.delete(listingId);
                return next;
            });
        }
    };

    return (
        <Base style={styles.screen}>
            <PinDrop tilt={-0.77} style={styles.catalog_panel}>
                <PeekingBuddy style={styles.catalog_peek} />
                <View style={styles.catalog_pin} />
                <View style={styles.catalog_pin_secondary} />
                <View style={styles.catalog_title_row}>
                    <Header1 style={styles.catalog_title}>catalog</Header1>
                    <Twinkle name="tag" size={26} delay={450} loop={false} rotate={-12} style={styles.catalog_doodle} />
                    <Text style={styles.new_posts}>24 new posts today</Text>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Open shopping cart"
                        style={styles.shoppingCart}
                        onPress={() => router.push("/Store/Shopping Cart")}
                    >
                        <Image
                            source={Shopping_Cart_Image}
                            style={styles.shoppingCartIcon}
                            resizeMode="contain"
                        />
                    </Pressable>
                </View>
                <View style={styles.catalog_tabs}>
                    <Button
                        style={[
                            styles.catalog_tab,
                            styles.catalog_tab_marketplace,
                            current_tab === "marketplace" &&
                                styles.catalog_tab_active,
                        ]}
                        onPress={() => set_new_tab("marketplace")}
                        accessibilityState={{
                            selected: current_tab === "marketplace",
                        }}
                    >
                        <Text
                            style={[
                                styles.catalog_tab_text,
                                current_tab === "marketplace" &&
                                    styles.catalog_tab_text_active,
                            ]}
                        >
                            MARKETPLACE
                        </Text>
                    </Button>
                    <Button
                        style={[
                            styles.catalog_tab,
                            styles.catalog_tab_services,
                            current_tab === "services" &&
                                styles.catalog_tab_active,
                        ]}
                        onPress={() => set_new_tab("services")}
                        accessibilityState={{
                            selected: current_tab === "services",
                        }}
                    >
                        <Text
                            style={[
                                styles.catalog_tab_text,
                                current_tab === "services" &&
                                    styles.catalog_tab_text_active,
                            ]}
                        >
                            SERVICES
                        </Text>
                    </Button>
                </View>
                <View style={styles.catalog_search_row}>
                    <Search_Bar
                        style={styles.catalog_search}
                        inputStyle={styles.catalog_search_input}
                        placeholder={
                            Platform.OS === "web"
                                ? "Search the catalog"
                                : "Search the…"
                        }
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        onFocus={() => setSearchFocused(true)}
                        onBlur={() => setSearchFocused(false)}
                        onSubmitEditing={() => setSearchFocused(false)}
                        returnKeyType="search"
                        accessibilityLabel={
                            showingServices
                                ? "Search services"
                                : "Search marketplace listings"
                        }
                    />
                    <Button
                        style={[
                            styles.catalog_icon_button,
                            enabledFilters.filter &&
                                styles.catalog_icon_button_active,
                        ]}
                        onPress={() => setActivePanel("filter")}
                        accessibilityLabel="Open filter options"
                    >
                        <Ionicons
                            name="funnel-outline"
                            size={22}
                            color={colors.maroon}
                        />
                    </Button>
                    <Button
                        style={[
                            styles.catalog_icon_button,
                            enabledFilters.sort &&
                                styles.catalog_icon_button_active,
                        ]}
                        onPress={() => setActivePanel("sort")}
                        accessibilityLabel="Open sort options"
                    >
                        <Ionicons
                            name="reorder-three-outline"
                            size={25}
                            color={colors.maroon}
                        />
                    </Button>
                </View>
            </PinDrop>
            <View style={styles.listing_area}>
                <SearchSuggestions
                    listings={searchSuggestions}
                    visible={searchSuggestions.length > 0}
                    onSelect={(listingId) =>
                        router.push(
                            `/Store/Listing/Marketplace/live-${listingId}`,
                        )
                    }
                />
                {showingServices ? (
                    <FlatList
                        key="services-list"
                        style={styles.listing_flat_list}
                        contentContainerStyle={
                            styles.marketplace_listing_container
                        }
                        columnWrapperStyle={styles.marketplace_listing_row}
                        data={visibleServices}
                        numColumns={2}
                        keyExtractor={(service) => `service-${service.id}`}
                        showsVerticalScrollIndicator={false}
                        removeClippedSubviews={false}
                        ListHeaderComponent={null}
                        ListEmptyComponent={
                            <Text style={styles.listingMessage}>
                                {normalizedQuery
                                    ? `No services match “${searchQuery.trim()}”.`
                                    : "No services match these filters."}
                            </Text>
                        }
                        renderItem={({ item: service, index }) => (
                            <StaggerIn index={index} variant="pin" style={styles.card_slot}>
                                <Service_Card service={service} />
                            </StaggerIn>
                        )}
                    />
                ) : (
                    <FlatList
                        key="marketplace-list"
                        style={styles.listing_flat_list}
                        contentContainerStyle={
                            styles.marketplace_listing_container
                        }
                        columnWrapperStyle={styles.marketplace_listing_row}
                        data={visibleListings}
                        numColumns={2}
                        keyExtractor={(listing) => String(listing.listing_id)}
                        showsVerticalScrollIndicator={false}
                        removeClippedSubviews={false}
                        ListHeaderComponent={null}
                        ListEmptyComponent={
                            loadingListings ? (
                            <View style={styles.loadingListings}>
                                <PlaneLoader label="finding deals..." />
                            </View>
                        ) : listingError ? (
                            <Text style={styles.listingMessage}>
                                {listingError}
                            </Text>
                        ) : (
                            <DoodleEmpty
                                doodle={enabledFilters.Favorites ? "heart" : "tag"}
                                title={
                                    normalizedQuery
                                        ? "nothing here... yet"
                                        : enabledFilters.Favorites
                                          ? "no favorites yet"
                                          : "no deals match"
                                }
                                message={
                                    normalizedQuery
                                        ? `No listings match “${searchQuery.trim()}”.`
                                        : enabledFilters.Favorites
                                          ? "Tap the heart on a listing to save it here."
                                          : "Try loosening your filters."
                                }
                            />
                        )
                        }
                        renderItem={({ item: listing, index }) => {
                            const sellerName = formatSellerName(
                                listing.seller_name,
                            );
                            const sellerWords = sellerName.split(/\s+/);
                            const sellerInitials =
                                sellerWords
                                    .slice(0, 2)
                                    .map((word) => word[0]?.toUpperCase())
                                    .join("") || "?";

                            return (
                                <StaggerIn index={index} variant="pin" style={styles.card_slot}>
                                <Listing_Card
                                    id={listing.listing_id}
                                    title={listing.title}
                                    seller={sellerName}
                                    initials={sellerInitials}
                                    price={formatListingPrice(listing.price)}
                                    category={formatCategory(listing.category)}
                                    imageUrl={listing.image_url}
                                    isFavorite={favoriteListingIds.has(
                                        listing.listing_id,
                                    )}
                                    favoriteBusy={favoriteBusyIds.has(
                                        listing.listing_id,
                                    )}
                                    onToggleFavorite={() =>
                                        toggleFavorite(listing.listing_id)
                                    }
                                />
                                </StaggerIn>
                            );
                        }}
                    />
                )}
            </View>
            {activePanel && (
                <CatalogOptions
                    kind={activePanel}
                    appliedFilters={enabledFilters}
                    sortConfig={sortConfig}
                    onClose={closePanel}
                    onApplyFilters={(filters) =>
                        setEnabledFilters((current) => ({
                            ...current,
                            ...filters,
                            filter: Object.values(filters).some(Boolean),
                        }))
                    }
                    onApplySort={(sort) => {
                        setSortConfig(sort);
                        setEnabledFilters((current) => ({
                            ...current,
                            sort:
                                sort.field !== "Date Published" ||
                                sort.direction !== "Descending",
                        }));
                    }}
                />
            )}
            <TabBar active="catalog" />
        </Base>
    );
};

export default Store;

const styles = StyleSheet.create({
    screen: {
        minHeight: 0,
    },
    shoppingCart: {
        width: 44,
        height: 44,
        flexShrink: 0,
        alignItems: "center",
        justifyContent: "center",
    },
    shoppingCartIcon: { width: 25, height: 25 },
    catalog_panel: {
        position: "relative",
        zIndex: 10,
        elevation: 10,
        backgroundColor: colors.white,
        padding: 14,
        marginTop: 40, // room for the buddy peeking over the top
        marginBottom: 14,
        transform: [{ rotate: "-0.77deg" }],
        boxShadow: `3px 5px 8px rgba(42, 42, 42, 0.18)`,
    },
    catalog_pin: {
        position: "absolute",
        top: -7,
        left: "22%",
        width: 14,
        height: 14,
        marginLeft: -7,
        borderRadius: 7,
        backgroundColor: colors.maroon,
        boxShadow: `1px 2px 2px rgba(42, 42, 42, 0.35)`,
        zIndex: 2,
    },
    catalog_pin_secondary: {
        position: "absolute",
        top: -7,
        right: "22%",
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: colors.maroon,
        boxShadow: `1px 2px 2px rgba(42, 42, 42, 0.35)`,
        zIndex: 2,
        transform: [{ rotate: "-12deg" }],
    },
    catalog_title_row: {
        minHeight: 52,
        flexDirection: "row",
        alignItems: "center",
    },
    catalog_title: {
        ...fonts.pageTitle,
        flexShrink: 1,
        marginBottom: 0,
    },
    new_posts: {
        ...fonts.note,
        flex: 1,
        marginHorizontal: 10,
        textAlign: "right",
    },
    catalog_tabs: {
        flexDirection: "row",
        marginTop: 8,
        marginBottom: 10,
        gap: 6,
    },
    catalog_tab: {
        flex: 1,
        height: 44,
        borderRadius: 0,
        borderWidth: 2,
        borderColor: colors.maroon,
        backgroundColor: colors.white,
    },
    catalog_tab_marketplace: {
        borderStyle: "dashed",
    },
    catalog_tab_services: {
        borderStyle: "dashed",
    },
    catalog_tab_active: {
        backgroundColor: colors.maroon,
        borderStyle: "solid",
    },
    catalog_tab_text: {
        color: colors.maroon,
        fontFamily: "Outfit",
        fontSize: 14,
        fontWeight: "800",
        letterSpacing: 0.5,
    },
    catalog_tab_text_active: {
        color: colors.white,
    },
    catalog_search_row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    catalog_search: {
        flex: 1,
        height: 45,
        borderWidth: 2,
        borderColor: colors.maroon,
        borderStyle: "solid",
        borderRadius: 0,
        backgroundColor: colors.white,
        boxShadow: "",
    },
    catalog_search_input: {
        paddingLeft: 12,
        paddingRight: 8,
        marginRight: 0,
        borderRadius: 0,
        fontFamily: "Outfit",
        fontWeight: "400",
        color: colors.ink,
    },
    catalog_icon_button: {
        width: 45,
        height: 45,
        borderRadius: 0,
        borderWidth: 2,
        borderColor: colors.maroon,
        backgroundColor: "transparent",
        alignItems: "center",
        justifyContent: "center",
    },
    catalog_icon_button_active: {
        backgroundColor: colors.goldLight,
    },
    catalog_filter_icon: {
        width: 23,
        height: 23,
    },
    listing_area: {
        flex: 1,
        minHeight: 0,
        overflow: "hidden",
    },
    listing_flat_list: {
        flex: 1,
        minHeight: 0,
        overflow: "hidden",
    },
    search_overlay: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 2,
        elevation: 2,
    },
    search_suggestions: {
        marginTop: 6,
        marginHorizontal: 4,
        borderRadius: 3,
        backgroundColor: colors.white,
        overflow: "hidden",
        boxShadow: `0px 5px 12px rgba(42, 42, 42, 0.14)`,
    },
    search_suggestion: {
        minHeight: 58,
        paddingHorizontal: 16,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    search_suggestion_border: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: "#D8D8D8",
    },
    search_suggestion_text: {
        flex: 1,
    },
    search_suggestion_title: {
        color: colors.ink,
        fontFamily: "Outfit",
        fontSize: 17,
        fontWeight: "600",
    },
    search_suggestion_category: {
        marginTop: 2,
        color: colors.muted,
        fontFamily: "Outfit",
        fontSize: 14,
    },
    filter_container: {
        flexDirection: "row",
        marginBottom: 15,
        gap: 5,
    },
    filter_button: {
        height: 25,
        borderRadius: 25,
        border: "1px solid #CCCCCC",
        width: "auto",
        paddingLeft: 10,
        paddingRight: 10,
        paddingTop: 3.5,
        paddingBottom: 3.5,
    },
    filter_button_text: {
        fontSize: 14,
    },
    enabled_filter_button: {
        backgroundColor: "#CD5C5C",
    },
    enabled_filter_button_text: {
        color: "#FFFFFF",
    },
    marketplace_listing_container: {
        paddingTop: 4,
        paddingHorizontal: 8,
        paddingBottom: 130,
        gap: 22,
    },
    marketplace_listing_row: {
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 15,
    },
    loadingListings: {
        alignItems: "center",
        minHeight: 220,
        justifyContent: "center",
    },
    listingMessage: {
        color: colors.muted,
        fontFamily: "Outfit",
        fontSize: 14,
        paddingVertical: 40,
        textAlign: "center",
    },
    card: {
        width: "100%",
        backgroundColor: colors.white,
        borderRadius: 0,
        padding: 8,
        boxShadow: `2px 4px 7px rgba(42, 42, 42, 0.24)`,
    },
    catalog_peek: {
        position: "absolute",
        right: 64,
        top: -56,
    },
    catalog_doodle: {
        marginLeft: 4,
        marginTop: -6,
    },
    card_slot: {
        flex: 1,
        minWidth: 0,
    },
    card_wrapper: {
        // no flex: 1 here. on iOS/Android, flex: 1 inside the column slot means "height 0",
        // so every row collapsed and the cards piled on top of each other. web didn't care.
        width: "100%",
        minWidth: 0,
        position: "relative",
        paddingTop: 9,
    },
    card_pin: {
        position: "absolute",
        top: 1,
        left: "50%",
        width: 14,
        height: 14,
        marginLeft: -7,
        borderRadius: 7,
        zIndex: 2,
        backgroundColor: colors.maroon,
        boxShadow: `1px 2px 2px rgba(42, 42, 42, 0.35)`,
    },
    cardPhoto: {
        height: 150,
        borderRadius: 0,
        backgroundColor: colors.white,
        overflow: "hidden",
        position: "relative",
    },
    cardPhotoImage: {
        ...StyleSheet.absoluteFillObject,
        width: "100%",
        height: "100%",
    },
    cardPhotoShadow: {
        ...StyleSheet.absoluteFillObject,
        boxShadow: [
            {
                offsetX: 0,
                offsetY: 0,
                blurRadius: 8,
                color: "rgba(31,20,20,0.18)",
                inset: true,
            },
        ],
    },
    cardPhotoHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
    },
    cardPhotoHeaderWithoutCondition: {
        justifyContent: "flex-start",
    },
    photo_placeholder: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        color: colors.white,
        fontFamily: "Caveat",
        fontSize: 20,
        textAlign: "center",
        textAlignVertical: "center",
    },
    statusLabel: {
        height: 27,
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: colors.white,
        color: colors.ink,
        fontFamily: "Outfit",
        fontSize: 12,
        fontWeight: "600",
        borderRadius: 2,
    },
    favoriteButton: {
        position: "absolute",
        top: 10,
        right: 10,
        width: 27,
        height: 27,
        padding: 0,
        backgroundColor: colors.white,
        borderRadius: 0,
    },
    cardInfo: {
        gap: 6,
        paddingHorizontal: 4,
        paddingTop: 12,
        paddingBottom: 4,
    },
    cardTitle: {
        textAlign: "left",
        fontSize: 20,
        fontWeight: "600",
        color: colors.ink,
        fontFamily: "Outfit",
        lineHeight: 24,
    },
    sellerRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "flex-start",
        gap: 6,
        width: "100%",
        minHeight: 22,
    },
    sellerDot: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: colors.blush,
        alignItems: "center",
        justifyContent: "center",
    },
    sellerInitials: {
        fontSize: 11,
        fontWeight: "700",
        color: colors.maroon,
        fontFamily: "Outfit",
    },
    sellerName: {
        flex: 1,
        minWidth: 0,
        textAlign: "left",
        fontSize: 15,
        color: colors.muted,
        fontFamily: "Outfit",
    },
    priceRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "baseline",
        gap: 6,
    },
    priceLabel: {
        fontSize: 14,
        color: colors.muted,
        fontFamily: "Outfit",
    },
    price: {
        fontSize: 22,
        fontWeight: "700",
        color: colors.maroon,
        fontFamily: "Outfit",
    },
    servicePhoto: {
        backgroundColor: colors.goldLight,
    },
    rateUnit: {
        fontSize: 14,
        fontWeight: "500",
        color: colors.muted,
    },
    cardCategory: {
        minHeight: 18,
        marginTop: 4,
        color: colors.muted,
        fontFamily: "Outfit",
        fontSize: 14,
        lineHeight: 18,
        paddingBottom: 4,
        paddingHorizontal: 4,
        textAlign: "center",
    },
});
