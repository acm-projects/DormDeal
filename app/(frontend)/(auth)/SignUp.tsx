import { useState } from "react";
import {
    Image,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
    type GestureResponderEvent,
} from "react-native";
import { useRouter } from "expo-router";
import Base from "../../../src/components/base";
import { BackButton, PrimaryButton } from "../../../src/components/design";
import { colors } from "../../root_styles";
import { signInWithMicrosoft, signUpWithPassword } from "../../../lib/auth";
import MicrosoftLogo from "../../../assets/images/microsoft.png";

const isBackgroundTouch = (event: GestureResponderEvent) =>
    event.target === event.currentTarget;

const SignUp = () => {
    const router = useRouter();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const submit = async () => {
        if (!name.trim() || !email.trim())
            return setMessage("Please fill in all fields.");
        if (password.length < 8)
            return setMessage("Password must be at least 8 characters.");
        if (password !== confirm) return setMessage("Passwords don't match");
        setLoading(true);
        setMessage("");
        try {
            const result = await signUpWithPassword(
                name.trim(),
                email.trim(),
                password,
            );
            const createdAccount = (result.user?.identities?.length ?? 0) > 0;
            if (!createdAccount) {
                setMessage(
                    "An account already exists for that email. Please log in instead.",
                );
            } else if (result.session) {
                router.replace("/Joined");
            } else {
                setMessage(
                    "Check your email to confirm your account, then log in.",
                );
            }
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to sign up. Please try again.",
            );
        } finally {
            setLoading(false);
        }
    };
    return (
        <Base>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
                <View
                    style={styles.content}
                    onStartShouldSetResponder={isBackgroundTouch}
                    onResponderRelease={Keyboard.dismiss}
                >
                    <BackButton
                        onPress={() => {
                            Keyboard.dismiss();
                            router.replace("/Landing");
                        }}
                    />
                    <View
                        style={styles.main}
                        onStartShouldSetResponder={isBackgroundTouch}
                        onResponderRelease={Keyboard.dismiss}
                    >
                        <Text style={styles.title}>sign up</Text>
                        <View
                            style={styles.form}
                            onStartShouldSetResponder={isBackgroundTouch}
                            onResponderRelease={Keyboard.dismiss}
                        >
                        <Field
                            value={name}
                            onChangeText={setName}
                            placeholder="Username"
                        />
                        <Field
                            value={email}
                            onChangeText={setEmail}
                            placeholder="School email"
                            keyboardType="email-address"
                        />
                        <View style={styles.passwordRow}>
                            <Field
                                value={password}
                                onChangeText={setPassword}
                                placeholder="Password"
                                secureTextEntry={!showPassword}
                                noLine
                            />
                            <Pressable
                                onPress={() =>
                                    setShowPassword((value) => !value)
                                }
                                style={styles.show}
                            >
                                <Text style={styles.showText}>
                                    {showPassword ? "Hide" : "Show"}
                                </Text>
                            </Pressable>
                        </View>
                        <View style={styles.line} />
                        <Field
                            value={confirm}
                            onChangeText={setConfirm}
                                onSubmitEditing={submit}
                                returnKeyType="done"
                                blurOnSubmit
                            placeholder="Confirm Password"
                            secureTextEntry={!showPassword}
                            highlightPink
                        />
                        <Text style={styles.error}>{message}</Text>
                        <PrimaryButton onPress={submit} disabled={loading}>
                            {loading ? "Signing up..." : "Sign Up!"}
                        </PrimaryButton>
                        <Pressable
                            accessibilityLabel="Sign up with Microsoft"
                            onPress={signInWithMicrosoft}
                            style={microsoftStyle.button}
                        >
                            <Image
                                source={MicrosoftLogo}
                                style={microsoftStyle.logo}
                            />
                            <Text style={microsoftStyle.text}>
                                Sign up with Microsoft
                            </Text>
                        </Pressable>
                        </View>
                    </View>
                </View>
            </KeyboardAvoidingView>
            <View style={styles.footer}>
                <Text style={styles.footerText}>
                    Already have an account?{" "}
                    <Text
                        accessibilityRole="link"
                        onPress={() => router.push("/Login")}
                        style={styles.link}
                    >
                        Log in
                    </Text>
                </Text>
            </View>
        </Base>
    );
};
const Field = ({
    value,
    onChangeText,
    placeholder,
    secureTextEntry,
    keyboardType,
    noLine,
    highlightPink,
    onSubmitEditing,
    returnKeyType,
    blurOnSubmit,
}: any) => (
    <>
        <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor="#777"
            secureTextEntry={secureTextEntry}
            keyboardType={keyboardType}
            onSubmitEditing={onSubmitEditing}
            returnKeyType={returnKeyType}
            blurOnSubmit={blurOnSubmit}
            style={[
                styles.input,
                noLine && styles.passwordInput,
                highlightPink && styles.pink,
            ]}
        />
        {!noLine && <View style={styles.line} />}
    </>
);
const microsoftStyle = StyleSheet.create({
    button: {
        minHeight: 56,
        borderRadius: 4,
        backgroundColor: colors.white,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 12,
    },
    logo: {
        width: 28,
        height: 28,
        resizeMode: "contain",
    },
    text: {
        fontFamily: "Caveat",
        fontWeight: "700",
        fontSize: 26,
        lineHeight: 32,
        paddingVertical: 2,
        color: colors.ink,
    },
});
const styles = StyleSheet.create({
    flex: {
        flex: 1,
    },
    content: {
        flex: 1,
        paddingHorizontal: 14,
    },
    main: {
        flex: 1,
        justifyContent: "center",
        paddingTop: 52,
        transform: [{ translateY: -24 }],
    },
    title: {
        textAlign: "center",
        color: colors.maroon,
        fontFamily: "Outfit",
        fontSize: 56,
        fontWeight: "700",
        marginBottom: 36,
    },
    form: {
        paddingHorizontal: 20,
        gap: 12,
    },
    input: {
        height: 40,
        fontFamily: "Outfit",
        fontSize: 20,
        color: colors.ink,
        paddingHorizontal: 8,
    },
    passwordInput: {
        width: "100%",
        paddingRight: 82,
    },
    line: {
        height: 3,
        backgroundColor: colors.ink,
    },
    passwordRow: {
        height: 52,
        width: "100%",
        position: "relative",
        justifyContent: "center",
        backgroundColor: "rgba(246,224,74,0.65)",
    },
    pink: {
        backgroundColor: "rgba(243,166,198,0.7)",
    },
    show: {
        position: "absolute",
        right: 10,
        minWidth: 58,
        minHeight: 44,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 10,
    },
    showText: {
        color: colors.maroon,
        fontFamily: "Outfit",
        fontWeight: "700",
    },
    error: {
        color: colors.maroon,
        fontFamily: "Outfit",
        fontWeight: "700",
        minHeight: 20,
    },
    marker: {
        color: "#E58BB3",
        fontSize: 40,
        textAlign: "right",
        transform: [
            {
                rotate: "-10deg",
            },
        ],
    },
    footer: {
        position: "absolute",
        right: 14,
        bottom: 54,
        left: 14,
        justifyContent: "center",
    },
    footerText: {
        fontFamily: "Outfit",
        fontSize: 15,
        textAlign: "center",
    },
    link: {
        color: colors.maroon,
        textDecorationLine: "underline",
        fontFamily: "Outfit",
        fontWeight: "700",
        fontSize: 15,
    },
});
export default SignUp;
