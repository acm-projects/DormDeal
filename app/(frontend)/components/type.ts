import { TextStyle } from 'react-native';
import { colors } from '../../root_styles';

// One type scale for the whole app so every page reads the same.
// Outfit = structure (titles, labels, body). Caveat = the handwritten voice (notes, buttons, little asides).
export const fonts = {
    // big lowercase page titles: "catalog", "messages", "my listings"
    pageTitle: {
        fontFamily: 'Outfit',
        fontWeight: '800',
        fontSize: 44,
        lineHeight: 48,
        letterSpacing: -1.5,
        color: colors.maroon,
    },
    // login / sign up / confirmation
    heroTitle: {
        fontFamily: 'Outfit',
        fontWeight: '800',
        fontSize: 56,
        lineHeight: 60,
        letterSpacing: -2,
        color: colors.maroon,
    },
    // "Recommended", "Upcoming pickups", "Selling right now"
    sectionTitle: {
        fontFamily: 'Outfit',
        fontWeight: '800',
        fontSize: 22,
        letterSpacing: -0.3,
        color: colors.ink,
    },
    // handwritten asides: "just for you!", "24 new posts today"
    note: {
        fontFamily: 'Caveat',
        fontWeight: '700',
        fontSize: 21,
        color: colors.maroon,
    },
} satisfies Record<string, TextStyle>;
