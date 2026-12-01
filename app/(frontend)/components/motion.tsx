import { Component, ComponentProps, ReactNode, useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, PressableProps, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../../root_styles';
import Doodle, { DoodleName } from './doodles';
import { fonts } from './type';

// Small motion helpers so every page moves the same way.
// Rule of thumb: short, soft, and only on the way in. Nothing loops except tiny twinkles.

// Animated adds collapsable={false} to whatever it wraps, which react-native-svg passes straight to the DOM on web
// and React warns about. Strip it before it reaches the SVG path.
class CleanPath extends Component<ComponentProps<typeof Path> & { collapsable?: boolean }> {
    render() {
        const { collapsable: _collapsable, ...rest } = this.props;
        return <Path {...rest} />;
    }
}
const AnimatedPath = Animated.createAnimatedComponent(CleanPath);

// one knob for how slow the in-page animations play. 1 = original timing, bigger = slower
export const PACE = 1.8;
const ms = (n: number) => n * PACE;

// fades + slides a block up when the page opens. index staggers a list (capped so long lists don't wait forever)
// variants give each page its own feel:
//   rise  = fades up (default)
//   pin   = gets pinned to the board: drops a little bigger and tilted, then snaps flat (catalog cards)
//   slide = slides in from the right like a card dealt onto the table (pickups, chats)
//   stamp = thuds down like a rubber stamp (my listings)
type EnterVariant = 'rise' | 'pin' | 'slide' | 'stamp';
export const StaggerIn = ({
    index = 0,
    delay = 0,
    variant = 'rise',
    style,
    children,
}: {
    index?: number;
    delay?: number;
    variant?: EnterVariant;
    style?: StyleProp<ViewStyle>;
    children: ReactNode;
}) => {
    const t = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        const wait = ms(delay + Math.min(index, 7) * (variant === 'pin' ? 90 : 70));
        const anim =
            variant === 'pin' || variant === 'stamp'
                ? Animated.spring(t, { toValue: 1, friction: variant === 'stamp' ? 8 : 6, tension: 40, delay: wait, useNativeDriver: false })
                : Animated.timing(t, { toValue: 1, duration: ms(420), delay: wait, easing: Easing.out(Easing.cubic), useNativeDriver: false });
        anim.start();
        return () => anim.stop();
    }, [t, index, delay, variant]);
    const tilt = index % 2 === 0 ? -5 : 4;
    const motion =
        variant === 'pin'
            ? [
                  { scale: t.interpolate({ inputRange: [0, 1], outputRange: [1.12, 1] }) },
                  { rotate: t.interpolate({ inputRange: [0, 1], outputRange: [`${tilt}deg`, '0deg'] }) },
              ]
            : variant === 'slide'
              ? [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [36, 0] }) }]
              : variant === 'stamp'
                ? [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [1.25, 1] }) }]
                : [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }];
    return (
        <Animated.View
            style={[
                style,
                {
                    opacity: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
                    transform: motion,
                },
            ]}
        >
            {children}
        </Animated.View>
    );
};

// drops in from above and settles with a little wobble, like a note being pinned up
export const PinDrop = ({ tilt = 0, style, children }: { tilt?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) => {
    const t = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        const anim = Animated.spring(t, { toValue: 1, friction: 6, tension: 28, useNativeDriver: false });
        anim.start();
        return () => anim.stop();
    }, [t]);
    return (
        <Animated.View
            style={[
                style,
                {
                    opacity: t.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
                    transform: [
                        { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [-40, 0] }) },
                        { rotate: t.interpolate({ inputRange: [0, 1], outputRange: [`${tilt - 3}deg`, `${tilt}deg`] }) },
                    ],
                },
            ]}
        >
            {children}
        </Animated.View>
    );
};

// Pressable that squishes a little when tapped
export const Squish = ({ style, children, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; children: ReactNode }) => {
    const scale = useRef(new Animated.Value(1)).current;
    const to = (v: number) =>
        Animated.spring(scale, { toValue: v, friction: 5, tension: 260, useNativeDriver: false }).start();
    return (
        <Pressable onPressIn={() => to(0.94)} onPressOut={() => to(1)} {...rest}>
            <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
        </Pressable>
    );
};

// hand-drawn squiggle underline that draws itself in
export const DrawSquiggle = ({
    width = 126,
    color = colors.maroon,
    delay = 150,
    style,
}: {
    width?: number;
    color?: string;
    delay?: number;
    style?: StyleProp<ViewStyle>;
}) => {
    const t = useRef(new Animated.Value(0)).current;
    const length = width * 1.25;
    useEffect(() => {
        const anim = Animated.timing(t, {
            toValue: 1,
            duration: ms(650),
            delay: ms(delay),
            easing: Easing.inOut(Easing.cubic),
            useNativeDriver: false,
        });
        anim.start();
        return () => anim.stop();
    }, [t, delay]);
    return (
        <Svg width={width} height={8} viewBox="0 0 126 8" preserveAspectRatio="none" style={style}>
            <AnimatedPath
                d="M1 4 C13 1, 22 7, 35 4 S57 1, 70 4 S92 7, 105 4 S118 2, 125 4"
                stroke={color}
                strokeWidth={2.5}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${length} ${length}`}
                strokeDashoffset={t.interpolate({ inputRange: [0, 1], outputRange: [length, 0] })}
            />
        </Svg>
    );
};

// hand-drawn circle that draws around something (used for the active tab)
export const DrawRing = ({ size = 44, color = colors.gold }: { size?: number; color?: string }) => {
    const t = useRef(new Animated.Value(0)).current;
    const length = 300;
    useEffect(() => {
        const anim = Animated.timing(t, {
            toValue: 1,
            duration: ms(520),
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
        });
        anim.start();
        return () => anim.stop();
    }, [t]);
    return (
        <Svg width={size} height={size} viewBox="0 0 100 100" pointerEvents="none">
            <AnimatedPath
                d="M54 8 C78 8 94 26 92 50 C90 76 70 92 46 91 C22 90 7 72 9 48 C11 26 28 10 50 9 C60 9 68 12 72 16"
                stroke={color}
                strokeWidth={4}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${length} ${length}`}
                strokeDashoffset={t.interpolate({ inputRange: [0, 1], outputRange: [length, 0] })}
            />
        </Svg>
    );
};

// a doodle that pops in and then gently twinkles
export const Twinkle = ({
    name = 'star',
    size = 22,
    color = colors.maroon,
    delay = 300,
    loop = true,
    rotate = 0,
    style,
}: {
    name?: DoodleName;
    size?: number;
    color?: string;
    delay?: number;
    loop?: boolean;
    rotate?: number;
    style?: StyleProp<ViewStyle>;
}) => {
    const pop = useRef(new Animated.Value(0)).current;
    const pulse = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        const popIn = Animated.spring(pop, { toValue: 1, friction: 5, tension: 40, delay: ms(delay), useNativeDriver: false });
        const anim = !loop ? popIn : Animated.sequence([
            popIn,
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
                    Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
                    Animated.delay(1600),
                ]),
            ),
        ]);
        anim.start();
        return () => anim.stop();
    }, [pop, pulse, delay, loop]);
    return (
        <Animated.View
            pointerEvents="none"
            style={[
                style,
                {
                    opacity: pop,
                    transform: [
                        { scale: Animated.multiply(pop, pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] })) },
                        { rotate: Animated.add(pulse, pop).interpolate({ inputRange: [0, 1, 2], outputRange: [`${rotate - 30}deg`, `${rotate}deg`, `${rotate + 18}deg`] }) },
                    ],
                },
            ]}
        >
            <Doodle name={name} size={size} color={color} />
        </Animated.View>
    );
};

// the page title every main page uses: big lowercase Outfit word, a doodle that pops in, and a squiggle that draws itself
export const PageTitle = ({
    text,
    doodle,
    underline = 150,
    style,
}: {
    text: string;
    doodle?: DoodleName;
    underline?: number;
    style?: StyleProp<ViewStyle>;
}) => (
    <View style={style}>
        <View style={titleStyles.row}>
            <Text style={fonts.pageTitle} accessibilityRole="header">
                {text}
            </Text>
            {doodle ? <Twinkle name={doodle} size={30} delay={420} loop={false} rotate={-10} /> : null}
        </View>
        <DrawSquiggle width={underline} delay={250} />
    </View>
);

const titleStyles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
});
