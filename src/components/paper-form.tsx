import { Ionicons } from "@expo/vector-icons";
import {
    createContext,
    useContext,
    useLayoutEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";
import {
    Animated,
    Easing,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
    type ScrollViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Base from "./base";
import { colors } from "../../app/root_styles";
import { FormMotion, FormMotionProvider } from "./form-motion";

const TearPadOutgoingContext = createContext(false);

/** True only for the frozen sheet being torn away between form steps. */
export function useTearPadOutgoingSheet() {
    return useContext(TearPadOutgoingContext);
}

export function PaperForm({
    children,
    header,
    footer,
    pageKey,
    stageVariant = "fade",
    headerOverlay = false,
    sheeted = false,
    tearPad = false,
    tearDirection = "forward",
    pencil = false,
}: {
    children: ReactNode;
    header?: ReactNode;
    footer?: ReactNode;
    pageKey?: string | number;
    /** Lets an edge-to-edge intro continue beneath a floating header. */
    headerOverlay?: boolean;
    /** Adds an inset paper sheet while preserving the app paper around it. */
    sheeted?: boolean;
    tearPad?: boolean;
    tearDirection?: "forward" | "back";
    pencil?: boolean;
    stageVariant?:
        | "fade"
        | "slide"
        | "still";
}) {
    const insets = useSafeAreaInsets();
    const scrollRef = useRef<ScrollViewInstance>(null);
    const [scrollOffset] = useState(() => new Animated.Value(0));
    useLayoutEffect(() => {
        scrollRef.current?.scrollTo({ y: 0, animated: false });
    }, [pageKey]);
    const gutters = {
        paddingLeft: Math.max(20, insets.left),
        paddingRight: Math.max(20, insets.right),
    };
    return (
        <FormMotionProvider>
            <Base
                style={[styles.base, headerOverlay && styles.overlayBase]}
            >
                <View style={styles.page}>
                    {header && (
                        <View
                            style={[
                                gutters,
                                headerOverlay && styles.headerOverlay,
                            ]}
                        >
                            {header}
                        </View>
                    )}
                    <ScrollView
                        ref={scrollRef}
                        contentContainerStyle={[
                            styles.content,
                            headerOverlay && styles.overlayContent,
                            gutters,
                        ]}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                        automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
                        onScroll={(event) =>
                            scrollOffset.setValue(
                                event.nativeEvent.contentOffset.y,
                            )
                        }
                        scrollEventThrottle={16}
                    >
                        <View style={styles.stageShell}>
                            {tearPad ? (
                                <TearPad
                                    pageKey={pageKey}
                                    direction={tearDirection}
                                >
                                    {children}
                                </TearPad>
                            ) : (
                                <FormMotion
                                    key={pageKey}
                                    variant={stageVariant}
                                    style={[styles.stage, sheeted && styles.sheet]}
                                >
                                    {children}
                                </FormMotion>
                            )}
                        </View>
                    </ScrollView>
                    {pencil && (
                        <Animated.View
                            pointerEvents="none"
                            style={[
                                styles.pencil,
                                {
                                    transform: [
                                        {
                                            translateY: scrollOffset.interpolate({
                                                inputRange: [0, 1200],
                                                outputRange: [0, 220],
                                                extrapolate: "clamp",
                                            }),
                                        },
                                        { rotate: "8deg" },
                                    ],
                                },
                            ]}
                        >
                            <View style={styles.pencilEraser} />
                            <View style={styles.pencilBody} />
                            <View style={styles.pencilTip} />
                        </Animated.View>
                    )}
                    {footer && (
                        <View style={[styles.footer, gutters]}>{footer}</View>
                    )}
                </View>
            </Base>
        </FormMotionProvider>
    );
}

function RuledSheet({ children }: { children: ReactNode }) {
    return (
        <View style={styles.sheet}>
            <View pointerEvents="none" style={styles.redMargin} />
            <View pointerEvents="none" style={styles.rules}>
                {Array.from({ length: 120 }, (_, index) => (
                    <View
                        key={index}
                        style={[styles.rule, { top: index * 32 }]}
                    />
                ))}
            </View>
            {children}
        </View>
    );
}

function TearPad({
    children,
    pageKey,
    direction,
}: {
    children: ReactNode;
    pageKey?: string | number;
    direction: "forward" | "back";
}) {
    const [displayed, setDisplayed] = useState({ key: pageKey, children });
    const [outgoing, setOutgoing] = useState<ReactNode | null>(null);
    const [progress] = useState(() => new Animated.Value(1));
    const latestSheetChildren = useRef(children);
    const pageChanged = displayed.key !== pageKey;
    const displayedChildren = pageChanged ? displayed.children : children;

    useLayoutEffect(() => {
        // Keep the tear-off snapshot current while the user edits a step.
        // On a step change this intentionally retains the previous page's tree.
        if (!pageChanged) latestSheetChildren.current = children;
    }, [children, pageChanged]);

    useLayoutEffect(() => {
        if (!pageChanged) return;
        // This must happen before paint so the next sheet never flashes alone.
        setOutgoing(latestSheetChildren.current);
        setDisplayed({ key: pageKey, children });
        progress.setValue(0);
        const animation = Animated.timing(progress, {
            toValue: 1,
            duration: 360,
            easing: Easing.bezier(0.45, 0, 0.8, 0.4),
            useNativeDriver: true,
        });
        animation.start(({ finished }) => {
            if (finished) setOutgoing(null);
        });
        const cleanup = setTimeout(() => {
            progress.setValue(1);
            setOutgoing(null);
        }, 390);
        return () => {
            animation.stop();
            clearTimeout(cleanup);
        };
        // Only a step change may restart the animation. The displayed sheet is
        // intentionally the snapshot from immediately before that change.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pageKey]);

    const tear = {
        transform: [
            {
                translateX: progress.interpolate({
                    inputRange: [0, 0.3, 1],
                    outputRange: [0, 0, -38],
                }),
            },
            {
                translateY: progress.interpolate({
                    inputRange: [0, 0.3, 1],
                    outputRange: [0, 8, 660],
                }),
            },
            {
                rotate: progress.interpolate({
                    inputRange: [0, 0.3, 1],
                    outputRange: ["0deg", "-2deg", "-12deg"],
                }),
            },
        ],
    };
    const settle = {
        transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) }],
    };
    const reverseTear = {
        transform: [
            {
                translateX: progress.interpolate({
                    inputRange: [0, 0.7, 1],
                    outputRange: [-38, 0, 0],
                }),
            },
            {
                translateY: progress.interpolate({
                    inputRange: [0, 0.7, 1],
                    outputRange: [660, 8, 0],
                }),
            },
            {
                rotate: progress.interpolate({
                    inputRange: [0, 0.7, 1],
                    outputRange: ["-12deg", "-2deg", "0deg"],
                }),
            },
        ],
    };
    const sinking = {
        transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.95] }) }],
    };
    const back = direction === "back";
    return (
        <View style={styles.padStage}>
            {outgoing && (
                <Animated.View
                    pointerEvents="none"
                    style={[
                        styles.outgoingSheet,
                        back ? styles.backSheet : styles.frontSheet,
                        back ? sinking : tear,
                    ]}
                >
                    <TearPadOutgoingContext.Provider value>
                        <RuledSheet>{outgoing}</RuledSheet>
                    </TearPadOutgoingContext.Provider>
                </Animated.View>
            )}
            <Animated.View
                style={[
                    styles.currentSheet,
                    back ? styles.frontSheet : styles.backSheet,
                    back ? reverseTear : settle,
                ]}
            >
                <RuledSheet>{displayedChildren}</RuledSheet>
            </Animated.View>
        </View>
    );
}

export function FormBack({
    label = "Go back",
    close = false,
    onPress,
    disabled,
}: {
    label?: string;
    close?: boolean;
    onPress: () => void;
    disabled?: boolean;
}) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={onPress}
            disabled={disabled}
            style={styles.back}
        >
            <Ionicons
                name={close ? "close" : "chevron-back"}
                size={30}
                color={colors.maroon}
            />
        </Pressable>
    );
}

export function FormAction({
    children,
    onPress,
    disabled,
    muted,
    pulse,
}: {
    children: ReactNode;
    onPress: () => void;
    disabled?: boolean;
    muted?: boolean;
    pulse?: boolean;
}) {
    return (
        <View>
            {pulse && (
                <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                    <FormMotion
                        variant="pulse"
                        delay={2400}
                        style={styles.halo}
                    />
                </View>
            )}
            <Pressable
                accessibilityRole="button"
                onPress={onPress}
                disabled={disabled}
                style={({ pressed }) => [
                    styles.action,
                    (disabled || muted) && styles.muted,
                    pressed && styles.pressed,
                ]}
            >
                <Text style={styles.actionText}>{children}</Text>
            </Pressable>
        </View>
    );
}

export function FormStamp({
    title,
    caption,
}: {
    title: string;
    caption: string;
}) {
    return (
        <FormMotion variant="stamp" delay={100} style={styles.stamp}>
            <Text style={styles.stampTitle}>{title}</Text>
            <Text style={styles.stampCaption}>{caption}</Text>
        </FormMotion>
    );
}

export const paperFormStyles = StyleSheet.create({
    heading: {
        fontFamily: "Outfit",
        fontSize: 54,
        lineHeight: 55,
        fontWeight: "800",
        letterSpacing: -2,
        color: colors.maroon,
    },
    body: {
        fontFamily: "Outfit",
        fontSize: 17,
        lineHeight: 23,
        color: colors.ink,
    },
    error: {
        fontFamily: "Outfit",
        fontSize: 14,
        fontWeight: "700",
        color: colors.maroon,
        textAlign: "center",
    },
    link: {
        fontFamily: "Outfit",
        fontSize: 15,
        fontWeight: "700",
        color: colors.maroon,
        textDecorationLine: "underline",
        textAlign: "center",
    },
    card: {
        backgroundColor: colors.white,
        boxShadow: "0px 3px 9px rgba(0, 0, 0, 0.14)",
    },
    note: {
        backgroundColor: colors.goldLight,
        padding: 16,
        transform: [{ rotate: "2deg" }],
        boxShadow: "0px 4px 9px rgba(0, 0, 0, 0.16)",
    },
    noteText: {
        fontFamily: "Caveat",
        fontSize: 25,
        fontWeight: "700",
        color: colors.ink,
    },
});

const styles = StyleSheet.create({
    base: { paddingLeft: 0, paddingRight: 0 },
    overlayBase: { paddingTop: 0 },
    page: { flex: 1, width: "100%" },
    headerOverlay: {
        position: "absolute",
        top: 0,
        right: 0,
        left: 0,
        zIndex: 2,
    },
    stageShell: { flexGrow: 1, position: "relative" },
    overlayContent: { paddingTop: 0 },
    stage: { flexGrow: 1 },
    padStage: { flexGrow: 1, position: "relative", overflow: "hidden" },
    outgoingSheet: {
        position: "absolute",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
    },
    currentSheet: { flexGrow: 1, zIndex: 1 },
    frontSheet: { zIndex: 2 },
    backSheet: { zIndex: 1 },
    sheet: {
        flex: 1,
        overflow: "hidden",
        backgroundColor: "#F6F4EF",
        borderWidth: 1,
        borderColor: "rgba(122, 0, 0, 0.12)",
        borderRadius: 6,
        padding: 16,
        boxShadow: "0px 3px 8px rgba(48, 31, 20, 0.10)",
    },
    redMargin: {
        position: "absolute",
        top: 0,
        bottom: 0,
        left: 12,
        width: 1,
        backgroundColor: "rgba(200, 90, 90, 0.30)",
    },
    rules: {
        position: "absolute",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
    },
    rule: {
        position: "absolute",
        right: 0,
        left: 0,
        height: 1,
        backgroundColor: "rgba(150, 175, 210, 0.26)",
    },
    pencil: {
        position: "absolute",
        top: 118,
        right: 11,
        width: 12,
        alignItems: "center",
        zIndex: 3,
    },
    pencilEraser: {
        width: 12,
        height: 8,
        borderTopLeftRadius: 3,
        borderTopRightRadius: 3,
        backgroundColor: "#E99BA3",
        borderWidth: 1,
        borderColor: "#B76C74",
    },
    pencilBody: {
        width: 12,
        height: 62,
        backgroundColor: "#E6B739",
        borderLeftWidth: 1,
        borderRightWidth: 1,
        borderColor: "#B5891F",
    },
    pencilTip: {
        width: 0,
        height: 0,
        borderLeftWidth: 6,
        borderRightWidth: 6,
        borderTopWidth: 14,
        borderLeftColor: "transparent",
        borderRightColor: "transparent",
        borderTopColor: "#E9D1AD",
    },
    content: { flexGrow: 1, paddingTop: 22, paddingBottom: 18 },
    footer: { gap: 8, paddingTop: 8, paddingBottom: 4 },
    back: {
        width: 56,
        height: 56,
        borderRadius: 0,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.cream,
        boxShadow: "0px 1px 2px rgba(0, 0, 0, 0.08)",
    },
    action: {
        minHeight: 56,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 4,
        backgroundColor: colors.maroon,
        boxShadow: "0px 4px 9px rgba(122, 0, 0, 0.22)",
    },
    actionText: {
        color: colors.white,
        fontFamily: "Caveat",
        fontSize: 30,
        fontWeight: "700",
        textAlign: "center",
        paddingHorizontal: 10,
    },
    muted: { opacity: 0.55 },
    pressed: { transform: [{ translateY: 3 }], boxShadow: "none" },
    halo: {
        ...StyleSheet.absoluteFill,
        margin: -6,
        opacity: 0,
        backgroundColor: colors.maroon,
        borderRadius: 20,
    },
    stamp: {
        alignSelf: "center",
        borderWidth: 8,
        borderColor: colors.maroon,
        borderRadius: 9,
        paddingHorizontal: 16,
        paddingVertical: 8,
        transform: [{ rotate: "-8deg" }],
    },
    stampTitle: {
        fontFamily: "Outfit",
        fontSize: 46,
        fontWeight: "800",
        letterSpacing: 2,
        color: colors.maroon,
        textAlign: "center",
    },
    stampCaption: {
        fontFamily: "Outfit",
        fontSize: 14,
        fontWeight: "700",
        letterSpacing: 3,
        color: colors.maroon,
        textAlign: "center",
    },
});
