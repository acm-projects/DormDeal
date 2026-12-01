import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { colors } from '../../root_styles';

// Stick-figure buddies, drawn like the little students that stand on the globe on the landing page,
// now living around the app. One buddy per page, each doing its own thing.

const INK = colors.ink;
const HEAD = colors.cream;
const line = {
    stroke: INK,
    strokeWidth: 3,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
};

const Face = ({ x, y, look = 0 }: { x: number; y: number; look?: number }) => (
    <G>
        <Circle cx={x} cy={y} r={11} fill={HEAD} stroke={INK} strokeWidth={3} />
        <Circle cx={x - 4 + look} cy={y - 1} r={1.6} fill={INK} />
        <Circle cx={x + 4 + look} cy={y - 1} r={1.6} fill={INK} />
        <Path d={`M${x - 4} ${y + 4} Q${x} ${y + 8} ${x + 4} ${y + 4}`} {...line} strokeWidth={2} />
    </G>
);

// a looping 0 -> 1 value with a rest at the end
function useLoop(duration: number, rest: number, easing = Easing.inOut(Easing.sin)) {
    const t = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(t, { toValue: 1, duration, easing, useNativeDriver: false }),
                Animated.delay(rest),
                Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: false }),
            ]),
        );
        loop.start();
        return () => loop.stop();
    }, [t, duration, rest, easing]);
    return t;
}

// pops the buddy in once when the page opens
function usePopIn(delay = 500) {
    const t = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        const anim = Animated.spring(t, { toValue: 1, friction: 6, tension: 30, delay, useNativeDriver: false });
        anim.start();
        return () => anim.stop();
    }, [t, delay]);
    return t;
}

// 1. sits on an edge with legs dangling and waves. the seat line is at y = 68 of the 110 box
export const SittingBuddy = ({ say, style }: { say?: string; style?: StyleProp<ViewStyle> }) => {
    const wave = useLoop(1500, 1800);
    const pop = usePopIn(600);
    const armRotate = wave.interpolate({
        inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1],
        outputRange: ['0deg', '22deg', '-6deg', '22deg', '-6deg', '0deg'],
    });
    return (
        <Animated.View
            pointerEvents="none"
            style={[
                buddy.sit,
                style,
                { opacity: pop, transform: [{ translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }] },
            ]}
        >
            <Svg width={110} height={110} viewBox="0 0 110 110" style={StyleSheet.absoluteFill}>
                <Face x={56} y={24} />
                <Path d="M56 36 L56 66" {...line} />
                {/* resting arm, hand on the seat */}
                <Path d="M56 45 L44 56 L46 67" {...line} />
                {/* thighs on the seat, shins dangling over the edge */}
                <Path d="M56 66 L72 67 L70 92 L76 92" {...line} />
                <Path d="M56 66 L66 68 L61 90 L67 91" {...line} />
            </Svg>
            <Animated.View style={[buddy.sitArm, { transform: [{ rotate: armRotate }] }]}>
                <Svg width={110} height={110} viewBox="0 0 110 110">
                    <Path d="M56 45 L70 34 L76 20" {...line} />
                    <Circle cx={77} cy={17} r={3.2} fill={HEAD} stroke={INK} strokeWidth={2.4} />
                </Svg>
            </Animated.View>
            {say ? <Text style={buddy.sitSay}>{say}</Text> : null}
        </Animated.View>
    );
};

// 2. peeks over the top edge of a panel and looks around. the edge is at the bottom of the 110 x 56 box
export const PeekingBuddy = ({ style }: { style?: StyleProp<ViewStyle> }) => {
    const rise = usePopIn(900);
    const look = useLoop(2600, 1400);
    const eyes = look.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, -3, -3, 3, 0] });
    return (
        <View pointerEvents="none" style={[buddy.peek, style]}>
            <Animated.View
                style={{ transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}
            >
                <Svg width={110} height={56} viewBox="0 0 110 56">
                    <Circle cx={55} cy={34} r={14} fill={HEAD} stroke={INK} strokeWidth={3} />
                </Svg>
                <Animated.View style={[buddy.peekEyes, { transform: [{ translateX: eyes }] }]}>
                    <Svg width={110} height={56} viewBox="0 0 110 56">
                        <Circle cx={50} cy={32} r={2} fill={INK} />
                        <Circle cx={60} cy={32} r={2} fill={INK} />
                    </Svg>
                </Animated.View>
            </Animated.View>
            {/* fingers gripping the edge stay put */}
            <Svg width={110} height={56} viewBox="0 0 110 56" style={StyleSheet.absoluteFill}>
                <Path d="M31 56 C31 47 41 47 41 56" fill={HEAD} stroke={INK} strokeWidth={3} strokeLinecap="round" />
                <Path d="M69 56 C69 47 79 47 79 56" fill={HEAD} stroke={INK} strokeWidth={3} strokeLinecap="round" />
            </Svg>
        </View>
    );
};

// 3. throws a paper plane every few seconds
export const ThrowingBuddy = ({ style }: { style?: StyleProp<ViewStyle> }) => {
    const t = useLoop(1400, 2600, Easing.linear);
    const pop = usePopIn(500);
    // arm winds back, snaps forward, then relaxes
    const arm = t.interpolate({
        inputRange: [0, 0.3, 0.45, 0.7, 1],
        outputRange: ['0deg', '-35deg', '95deg', '70deg', '0deg'],
    });
    const planeX = t.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0, 0, 120], extrapolate: 'clamp' });
    const planeY = t.interpolate({ inputRange: [0, 0.45, 0.75, 1], outputRange: [0, 0, -40, -30], extrapolate: 'clamp' });
    const planeOpacity = t.interpolate({ inputRange: [0, 0.4, 0.45, 0.85, 1], outputRange: [0, 0, 1, 1, 0] });
    return (
        <Animated.View pointerEvents="none" style={[buddy.throw, style, { opacity: pop }]}>
            <Svg width={100} height={110} viewBox="0 0 100 110" style={StyleSheet.absoluteFill}>
                <Face x={40} y={24} look={2} />
                <Path d="M40 36 L40 70" {...line} />
                <Path d="M40 46 L28 58" {...line} />
                <Path d="M40 70 L30 98 M40 70 L52 98" {...line} />
            </Svg>
            <Animated.View style={[buddy.throwArm, { transform: [{ rotate: arm }] }]}>
                <Svg width={100} height={110} viewBox="0 0 100 110">
                    <Path d="M40 46 L28 34 L24 22" {...line} />
                </Svg>
            </Animated.View>
            <Animated.View
                style={[
                    buddy.thrownPlane,
                    { opacity: planeOpacity, transform: [{ translateX: planeX }, { translateY: planeY }, { rotate: '-12deg' }] },
                ]}
            >
                <Svg width={34} height={26} viewBox="0 0 120 92">
                    <Path d="M4 46 L116 6 L80 88 L60 58 Z M60 58 L116 6" fill={HEAD} stroke={colors.maroon} strokeWidth={8} strokeLinejoin="round" />
                </Svg>
            </Animated.View>
        </Animated.View>
    );
};

// 4. holds a big price tag sign over their head, bouncing like they're cheering
export const SignBuddy = ({ sign = 'sell it!', style }: { sign?: string; style?: StyleProp<ViewStyle> }) => {
    const bob = useLoop(900, 300);
    const y = bob.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -7, 0] });
    return (
        <View pointerEvents="none" style={[buddy.sign, style]}>
            <Animated.View style={{ transform: [{ translateY: y }] }}>
                <Svg width={150} height={64} viewBox="0 0 150 64">
                    <Path
                        d="M26 6 H140 a6 6 0 0 1 6 6 V52 a6 6 0 0 1 -6 6 H26 L6 32 Z"
                        fill={colors.maroon}
                        stroke={colors.maroonDark}
                        strokeWidth={3}
                    />
                    <Circle cx={24} cy={32} r={5} fill={HEAD} />
                </Svg>
                <Text style={buddy.signText}>{sign}</Text>
            </Animated.View>
            <Svg width={150} height={86} viewBox="0 0 150 86" style={buddy.signBody}>
                <Path d="M50 2 L60 36 L75 48 M100 2 L90 36 L75 48" {...line} />
                <Face x={75} y={28} />
                <Path d="M75 40 L75 66 M75 66 L66 84 M75 66 L84 84" {...line} />
            </Svg>
        </View>
    );
};

const buddy = StyleSheet.create({
    sit: {
        width: 110,
        height: 110,
    },
    sitArm: {
        position: 'absolute',
        left: 0,
        top: 0,
        width: 110,
        height: 110,
        transformOrigin: '50.9% 40.9%', // the shoulder at (56, 45)
    },
    sitSay: {
        position: 'absolute',
        right: 96,
        top: 6,
        width: 110,
        textAlign: 'right',
        color: colors.maroon,
        fontFamily: 'Caveat',
        fontWeight: '700',
        fontSize: 22,
        transform: [{ rotate: '-6deg' }],
    },
    peek: {
        width: 110,
        height: 56,
        overflow: 'hidden',
    },
    peekEyes: {
        position: 'absolute',
        left: 0,
        top: 0,
    },
    throw: {
        width: 100,
        height: 110,
    },
    throwArm: {
        position: 'absolute',
        left: 0,
        top: 0,
        width: 100,
        height: 110,
        transformOrigin: '40% 41.8%', // the shoulder at (40, 46)
    },
    thrownPlane: {
        position: 'absolute',
        left: 4,
        top: 4,
    },
    sign: {
        width: 150,
        height: 140,
        alignItems: 'center',
    },
    signText: {
        position: 'absolute',
        left: 30,
        right: 4,
        top: 14,
        textAlign: 'center',
        color: colors.cream,
        fontFamily: 'Caveat',
        fontWeight: '700',
        fontSize: 28,
    },
    signBody: {
        marginTop: -6,
    },
});
