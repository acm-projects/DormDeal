import { useCallback, useEffect, useRef, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { createURL } from "expo-linking";
import { Ionicons } from "@expo/vector-icons";
import {
    Animated,
    Clipboard,
    Easing,
    Platform,
    Pressable,
    ScrollView,
    Share,
    StyleSheet,
    View,
} from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import Text from "../../../src/components/text_styles";
import Base from "../../../src/components/base";
import TabBar from "../../../src/components/tab_bar";
import ProfileOptions from "../../../src/components/profile-options";
import { supabase } from "../../../lib/supabase";
import Doodle from "../components/doodles";
import { colors as theme } from "../../root_styles";
import { fonts } from "../components/type";

const colors = {
    maroon: theme.maroon,
    maroonDark: theme.maroonDark,
    ink: "#241818",
    muted: "#625757",
    gold: "#F3D83B",
    tape: "rgba(255, 226, 122, 0.85)",
    cream: "#FFFCE2",
    palePink: "#F4DCDC",
    paleBlue: "#DDE3EE",
    paleGreen: "#DDE8D8",
    paleTan: "#E8DDCB",
    white: "#FFFFFF",
};

const profile = {
    name: "Alex R.",
    year: "Junior",
    major: "Biology",
    rating: "4.8",
    reviews: "23",
    deals: "12",
    location: "Helix Hall · North Campus",
    memberSince: "2024",
};

const listings = [
    { title: "Mini fridge", price: "$60", color: colors.palePink, doodle: "box" },
    { title: "Dorm rug", price: "$25", color: colors.paleTan, doodle: "heart" },
    { title: "Desk lamp", price: "$15", color: colors.paleBlue, doodle: "star" },
    { title: "Laundry basket", price: "$10", color: colors.paleGreen, doodle: "bag" },
];

const ownOptions = [
    { id: "settings", label: "Edit profile", icon: "pencil-outline" },
    { id: "share", label: "Share profile", icon: "share-outline" },
    { id: "myListings", label: "My listings", icon: "pricetag-outline", count: listings.length },
    { id: "saved", label: "Saved items", icon: "heart-outline" },
    { id: "notifications", label: "Notifications", icon: "notifications-outline" },
    { id: "privacy", label: "Privacy & safety", icon: "shield-checkmark-outline" },
    { id: "help", label: "Help & feedback", icon: "help-circle-outline" },
    { id: "logout", label: "Log out", icon: "log-out-outline", danger: true, divider: true },
];

const otherOptions = [
    { id: "message", label: "Message " + profile.name.split(" ")[0], icon: "chatbox-outline" },
    { id: "share", label: "Share profile", icon: "share-outline" },
    { id: "copy", label: "Copy profile link", icon: "link-outline" },
    { id: "saveSeller", label: "Save seller", icon: "heart-outline" },
    { id: "listings", label: "View all listings", icon: "pricetag-outline", count: listings.length },
    { id: "mute", label: "Mute notifications", icon: "notifications-off-outline" },
    { id: "report", label: "Report user", icon: "flag-outline", danger: true, divider: true },
    { id: "block", label: "Block user", icon: "ban-outline", danger: true },
];

// the lanyard the ID card hangs from, like the string on the Deal tag
const Lanyard = () => (
    <Svg width={120} height={64} viewBox="0 0 120 64" style={styles.lanyard}>
        <Path d="M22 0 L52 46 M98 0 L68 46" stroke={colors.maroon} strokeWidth={9} strokeLinecap="square" />
        <Rect x={46} y={42} width={28} height={14} rx={3} fill={colors.gold} stroke={colors.ink} strokeWidth={2} />
        <Rect x={54} y={52} width={12} height={12} rx={2} fill="none" stroke={colors.ink} strokeWidth={2} />
    </Svg>
);

// fake barcode for the bottom of the ID
const BARS = [2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2];
const Barcode = () => {
    let x = 0;
    return (
        <Svg width={92} height={22} viewBox="0 0 92 22">
            {BARS.map((w, i) => {
                const bar = i % 2 === 0 ? <Rect key={i} x={x} y={0} width={w} height={22} fill={colors.ink} /> : null;
                x += w + 1.4;
                return bar;
            })}
        </Svg>
    );
};

// rubber stamp that says this is a verified .edu student
const VerifiedStamp = () => (
    <View style={styles.stamp} accessibilityLabel="Verified student">
        <Svg width={78} height={78} viewBox="0 0 92 92" style={StyleSheet.absoluteFill}>
            <Circle cx={46} cy={46} r={43} fill="none" stroke={colors.maroon} strokeWidth={3} />
            <Circle cx={46} cy={46} r={36} fill="none" stroke={colors.maroon} strokeWidth={1.5} />
        </Svg>
        <Doodle name="star" size={16} strokeWidth={6} />
        <Text style={styles.stampMain}>VERIFIED</Text>
        <Text style={styles.stampSub}>.edu student</Text>
    </View>
);

// little price-tag shaped stat
const StatTag = ({ value, label, tilt }) => (
    <View style={[styles.statTag, { transform: [{ rotate: `${tilt}deg` }] }]}>
        <Svg width={104} height={58} viewBox="0 0 104 58" style={StyleSheet.absoluteFill}>
            <Path
                d="M18 2 H96 a6 6 0 0 1 6 6 V50 a6 6 0 0 1 -6 6 H18 L2 29 Z"
                fill={colors.white}
                stroke={colors.maroon}
                strokeWidth={2}
            />
            <Circle cx={17} cy={29} r={4} fill="none" stroke={colors.maroon} strokeWidth={2} />
        </Svg>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
    </View>
);

// listing shown as a taped-on polaroid
const Polaroid = ({ listing, onPress }) => (
    <Pressable
        style={styles.polaroid}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${listing.title}, ${listing.price}`}
    >
        <View style={[styles.polaroidPhoto, { backgroundColor: listing.color }]}>
            <Doodle name={listing.doodle} size={54} color="rgba(128, 0, 0, 0.45)" />
            <View style={styles.priceChip}>
                <Text style={styles.priceChipText}>{listing.price}</Text>
            </View>
        </View>
        <Text style={styles.polaroidCaption} numberOfLines={1}>
            {listing.title}
        </Text>
    </Pressable>
);

const Profile = () => {
    const router = useRouter();
    const { profile_id: profileId } = useLocalSearchParams();
    const [menuOpen, setMenuOpen] = useState(false);
    const [anchorTop, setAnchorTop] = useState(null);
    const [menuNotice, setMenuNotice] = useState("");
    const moreButton = useRef(null);
    const closeMenu = useCallback(() => setMenuOpen(false), []);
    const isOwnProfile = profileId === "1" || profileId === "me";
    const [userName, setUserName] = useState("Student");
    const profileName = isOwnProfile ? userName : profile.name;
    const profileInitials =
        profileName
            .split(/[\s._-]+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0].toUpperCase())
            .join("") || "?";

    // your own profile shows your real name from the account
    useEffect(() => {
        if (!isOwnProfile) return;
        let active = true;

        async function loadUserName() {
            const { data } = await supabase.auth.getUser();
            if (!data.user) return;

            const { data: userProfile } = await supabase
                .from("app-users")
                .select("name")
                .eq("user_id", data.user.id)
                .maybeSingle();

            const name =
                userProfile?.name?.trim() ||
                String(data.user.user_metadata?.name ?? "").trim() ||
                data.user.email?.split("@")[0] ||
                "Student";
            if (active) setUserName(name);
        }

        void loadUserName();
        return () => {
            active = false;
        };
    }, [isOwnProfile]);
    const drop = useRef(new Animated.Value(0)).current;
    const fade = useRef(new Animated.Value(0)).current;

    async function selectOption(id) {
        setMenuNotice("");
        switch (id) {
            case "settings":
            case "saved":
            case "notifications":
            case "privacy":
            case "help":
            case "logout":
                closeMenu();
                router.push("/Settings");
                return;
            case "myListings":
                closeMenu();
                router.push("/Listings");
                return;
            case "listings":
                closeMenu();
                router.push("/Store");
                return;
            case "message":
                closeMenu();
                router.push("/Contacts");
                return;
            case "share":
            case "copy":
                try {
                    const path =
                        "/Profile/" + encodeURIComponent(String(profileId));
                    const link =
                        Platform.OS === "web"
                            ? new URL(path, window.location.origin).href
                            : createURL(path);
                    if (id === "share" && Platform.OS !== "web")
                        await Share.share({ message: link });
                    else if (
                        id === "share" &&
                        typeof navigator.share === "function"
                    )
                        await navigator.share({ url: link });
                    else {
                        if (Platform.OS === "web")
                            await navigator.clipboard.writeText(link);
                        else Clipboard.setString(link);
                        setMenuNotice("Profile link copied.");
                    }
                } catch (error) {
                    if (error?.name !== "AbortError")
                        setMenuNotice(
                            "Could not share or copy this profile link.",
                        );
                }
                return;
            default:
                setMenuNotice("This action is unavailable.");
        }
    }


    // card drops in on its lanyard and settles, then the rest fades up
    useEffect(() => {
        const intro = Animated.sequence([
            Animated.spring(drop, { toValue: 1, friction: 5, tension: 26, useNativeDriver: false }),
            Animated.timing(fade, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
        ]);
        intro.start();
        return () => intro.stop();
    }, [drop, fade]);

    const cardMotion = {
        transform: [
            { translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-260, 0] }) },
            { rotate: drop.interpolate({ inputRange: [0, 1], outputRange: ["-7deg", "0deg"] }) },
        ],
    };
    const fadeUp = {
        opacity: fade,
        transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
    };

    return (
        <Base style={styles.base}>
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* student ID on a lanyard */}
                <Animated.View style={[styles.cardWrap, cardMotion]}>
                    <Lanyard />
                    <View style={styles.card}>
                        <View style={styles.cardHeader}>
                            <View style={styles.cardBrand}>
                                <Doodle name="tag" size={22} color={colors.cream} strokeWidth={5} />
                                <Text style={styles.cardBrandText}>DormDeal</Text>
                            </View>
                            <Text style={styles.cardKind}>STUDENT ID</Text>
                        </View>

                        <View style={styles.cardBody}>
                            <View style={styles.photo}>
                                <View style={styles.photoInner}>
                                    <Text style={styles.photoInitials}>{profileInitials}</Text>
                                </View>
                            </View>
                            <View style={styles.cardInfo}>
                                <View style={styles.nameWrap}>
                                    <View style={styles.highlighter} />
                                    <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                                        {profileName}
                                    </Text>
                                </View>
                                <Text style={styles.yearMajor}>
                                    {profile.year} · {profile.major}
                                </Text>
                                <View style={styles.locationRow}>
                                    <Ionicons name="location-outline" size={14} color={colors.maroon} />
                                    <Text style={styles.location}>{profile.location}</Text>
                                </View>
                            </View>
                        </View>

                        <View style={styles.cardFooter}>
                            <View style={styles.footerLeft}>
                                <Text style={styles.memberSince}>member since {profile.memberSince}</Text>
                                <Barcode />
                            </View>
                            <VerifiedStamp />
                        </View>
                    </View>
                </Animated.View>

                <Pressable
                    ref={moreButton}
                    style={[styles.moreButton, menuOpen && styles.moreOpen]}
                    accessibilityRole="button"
                    accessibilityLabel="More profile options"
                    accessibilityState={{ expanded: menuOpen }}
                    onPress={() => {
                        if (menuOpen) {
                            closeMenu();
                            return;
                        }
                        moreButton.current?.measureInWindow?.((_x, y, _width, buttonHeight) =>
                            setAnchorTop(y + buttonHeight + 8),
                        );
                        setMenuNotice("");
                        setMenuOpen(true);
                    }}
                    hitSlop={10}
                >
                    <Ionicons name="ellipsis-horizontal" size={22} color={colors.maroon} />
                </Pressable>

                <Animated.View style={fadeUp}>
                    {/* stats as little price tags */}
                    <View style={styles.statsRow}>
                        <StatTag value={`${profile.rating}★`} label="rating" tilt={0} />
                        <StatTag value={profile.reviews} label="reviews" tilt={0} />
                        <StatTag value={profile.deals} label="deals done" tilt={0} />
                    </View>

                    <View style={styles.actions}>
                        <Pressable
                            style={styles.primaryButton}
                            onPress={() => router.push(isOwnProfile ? "/Settings" : "/Contacts")}
                            accessibilityRole="button"
                        >
                            <Text style={styles.primaryButtonText}>
                                {isOwnProfile ? "Edit profile" : "Message " + profileName.split(" ")[0]}
                            </Text>
                        </Pressable>
                        <Pressable
                            style={styles.iconButton}
                            onPress={() => selectOption(isOwnProfile ? "share" : "saveSeller")}
                            accessibilityRole="button"
                            accessibilityLabel={isOwnProfile ? "Share profile" : "Save seller"}
                        >
                            <Ionicons
                                name={isOwnProfile ? "share-outline" : "heart-outline"}
                                size={22}
                                color={colors.maroon}
                            />
                        </Pressable>
                    </View>

                    {/* listings, pinned up like polaroids */}
                    <View style={styles.sectionHeader}>
                        <View>
                            <Text style={styles.sectionTitle}>Selling right now</Text>
                            <Svg width={150} height={8} viewBox="0 0 150 8">
                                <Path
                                    d="M1 4 C14 1, 24 7, 38 4 S62 1, 76 4 S100 7, 114 4 S138 2, 149 4"
                                    stroke={colors.maroon}
                                    strokeWidth={2.5}
                                    strokeLinecap="round"
                                    fill="none"
                                />
                            </Svg>
                        </View>
                        <Text style={styles.listingCount}>{listings.length} listings</Text>
                    </View>

                    <View style={styles.grid}>
                        {listings.map((listing) => (
                            <Polaroid
                                key={listing.title}
                                listing={listing}
                                onPress={() => router.push("/Store")}
                            />
                        ))}
                    </View>
                </Animated.View>
            </ScrollView>

            {menuOpen && (
                <ProfileOptions
                    name={profileName}
                    options={isOwnProfile ? ownOptions : otherOptions}
                    onSelect={selectOption}
                    onClose={closeMenu}
                    anchorTop={anchorTop}
                    notice={menuNotice}
                />
            )}
            <TabBar active="profile" />
        </Base>
    );
};

export default Profile;

const styles = StyleSheet.create({
    base: {
        paddingTop: 0,
        paddingLeft: 0,
        paddingRight: 0,
        paddingBottom: 0,
    },
    content: {
        paddingHorizontal: 20,
        paddingBottom: 130,
    },
    moreButton: {
        position: "absolute",
        top: 4,
        right: 0,
        zIndex: 10,
        width: 38,
        height: 38,
        alignItems: "center",
        justifyContent: "center",
    },
    moreOpen: { backgroundColor: colors.palePink, borderRadius: 10 },

    // ID card
    cardWrap: {
        alignItems: "center",
        marginTop: -6,
    },
    lanyard: {
        marginBottom: -8,
        zIndex: 2,
    },
    card: {
        width: "100%",
        maxWidth: 380,
        backgroundColor: colors.white,
        borderRadius: 14,
        overflow: "hidden",
        boxShadow: "2px 6px 14px rgba(42, 42, 42, 0.18)",
    },
    cardHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 14,
        paddingVertical: 9,
        backgroundColor: colors.maroon,
    },
    cardBrand: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
    },
    cardBrandText: {
        color: colors.cream,
        fontFamily: "Outfit",
        fontSize: 17,
        fontWeight: "800",
        letterSpacing: -0.5,
    },
    cardKind: {
        color: colors.cream,
        fontFamily: "Outfit",
        fontSize: 11,
        fontWeight: "700",
        letterSpacing: 2.5,
    },
    cardBody: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
        paddingHorizontal: 16,
        paddingTop: 18,
        paddingBottom: 14,
    },
    photo: {
        padding: 6,
        paddingBottom: 14,
        backgroundColor: colors.white,
        boxShadow: "1px 2px 5px rgba(42, 42, 42, 0.22)",
    },
    photoInner: {
        width: 84,
        height: 84,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.maroon,
    },
    photoInitials: {
        color: colors.cream,
        fontFamily: "Outfit",
        fontSize: 34,
        fontWeight: "800",
    },
    cardInfo: {
        flex: 1,
        gap: 3,
    },
    nameWrap: {
        alignSelf: "flex-start",
    },
    highlighter: {
        position: "absolute",
        left: -4,
        right: -6,
        bottom: 3,
        height: 15,
        backgroundColor: colors.gold,
        borderRadius: 4,
        transform: [{ rotate: "-1.5deg" }],
        opacity: 0.85,
    },
    name: {
        color: colors.ink,
        fontFamily: "Outfit",
        fontSize: 30,
        lineHeight: 36,
        fontWeight: "800",
        letterSpacing: -0.8,
    },
    yearMajor: {
        color: colors.maroon,
        fontFamily: "Caveat",
        fontSize: 22,
        fontWeight: "700",
    },
    locationRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 3,
    },
    location: {
        color: colors.muted,
        fontFamily: "Outfit",
        fontSize: 13,
    },
    cardFooter: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 8,
        borderTopWidth: 1.5,
        borderStyle: "dashed",
        borderColor: "#D9CFC6",
    },
    memberSince: {
        color: colors.muted,
        fontFamily: "Outfit",
        fontSize: 11,
        fontWeight: "600",
        letterSpacing: 1.5,
        textTransform: "uppercase",
    },
    footerLeft: {
        gap: 6,
    },
    stamp: {
        width: 78,
        height: 78,
        alignItems: "center",
        justifyContent: "center",
        opacity: 0.82,
        transform: [{ rotate: "-10deg" }],
    },
    stampMain: {
        color: colors.maroon,
        fontFamily: "Outfit",
        fontSize: 11,
        fontWeight: "800",
        letterSpacing: 1.2,
    },
    stampSub: {
        color: colors.maroon,
        fontFamily: "Caveat",
        fontSize: 15,
        fontWeight: "700",
        marginTop: -2,
    },

    // stats + actions
    statsRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginTop: 20,
    },
    statTag: {
        width: 104,
        height: 58,
        paddingLeft: 26,
        justifyContent: "center",
    },
    statValue: {
        color: colors.maroon,
        fontFamily: "Outfit",
        fontSize: 20,
        lineHeight: 22,
        fontWeight: "800",
    },
    statLabel: {
        color: colors.muted,
        fontFamily: "Caveat",
        fontSize: 16,
        lineHeight: 17,
        fontWeight: "700",
    },
    actions: {
        flexDirection: "row",
        gap: 10,
        marginTop: 18,
    },
    primaryButton: {
        flex: 1,
        height: 50,
        borderRadius: 6,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.maroon,
    },
    primaryButtonText: {
        color: colors.white,
        fontFamily: "Caveat",
        fontSize: 26,
        fontWeight: "700",
    },
    iconButton: {
        width: 50,
        height: 50,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: colors.maroon,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.white,
    },

    // listings
    sectionHeader: {
        flexDirection: "row",
        alignItems: "flex-end",
        justifyContent: "space-between",
        marginTop: 30,
    },
    sectionTitle: {
        ...fonts.sectionTitle,
    },
    listingCount: {
        ...fonts.note,
    },
    grid: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        rowGap: 18,
        marginTop: 16,
    },
    polaroid: {
        width: "47.5%",
        padding: 7,
        paddingBottom: 10,
        backgroundColor: colors.white,
        boxShadow: "1px 3px 7px rgba(42, 42, 42, 0.16)",
    },
    polaroidPhoto: {
        height: 112,
        alignItems: "center",
        justifyContent: "center",
    },
    priceChip: {
        position: "absolute",
        right: 6,
        bottom: 6,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
        backgroundColor: colors.maroon,
    },
    priceChipText: {
        color: colors.white,
        fontFamily: "Outfit",
        fontSize: 15,
        fontWeight: "800",
    },
    polaroidCaption: {
        marginTop: 7,
        color: colors.ink,
        fontFamily: "Caveat",
        fontSize: 22,
        fontWeight: "700",
        textAlign: "center",
    },
});
