import React, { useState } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { signIn } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const buttonScale = useSharedValue(1);

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const handleSignIn = async () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    
    setIsLoading(true);
    try {
      await signIn();
    } catch (error) {
      Alert.alert(
        "Sign In Failed",
        "Unable to sign in with Google. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.backgroundRoot,
          paddingTop: insets.top + Spacing["4xl"],
          paddingBottom: insets.bottom + Spacing["2xl"],
        },
      ]}
    >
      <View style={styles.content}>
        <View style={styles.heroContainer}>
          <Image
            source={require("../../assets/images/login-hero.png")}
            style={styles.heroImage}
            contentFit="contain"
          />
        </View>

        <View style={styles.textContainer}>
          <ThemedText
            style={[styles.headline, { fontFamily: "Nunito_700Bold" }]}
          >
            Track expenses in seconds
          </ThemedText>
          <ThemedText
            style={[styles.subheadline, { color: theme.textSecondary }]}
          >
            Snap receipts, auto-sync to Google Sheets
          </ThemedText>
        </View>

        <View style={styles.taglineContainer}>
          <ThemedText
            style={[styles.tagline, { color: theme.primary }]}
          >
            Snap. Track. Done.
          </ThemedText>
        </View>
      </View>

      <View style={styles.bottomContainer}>
        <AnimatedPressable
          onPress={handleSignIn}
          onPressIn={() => {
            buttonScale.value = withSpring(0.96);
          }}
          onPressOut={() => {
            buttonScale.value = withSpring(1);
          }}
          disabled={isLoading}
          style={[
            styles.googleButton,
            {
              backgroundColor: theme.backgroundDefault,
              borderColor: theme.border,
            },
            animatedButtonStyle,
          ]}
          testID="button-google-signin"
        >
          {isLoading ? (
            <ActivityIndicator size="small" color={theme.text} />
          ) : (
            <>
              <View style={styles.googleIconContainer}>
                <Feather name="user" size={20} color={theme.text} />
              </View>
              <ThemedText style={styles.googleButtonText}>
                Sign in with Google
              </ThemedText>
            </>
          )}
        </AnimatedPressable>

        <View style={styles.legalContainer}>
          <ThemedText
            style={[styles.legalText, { color: theme.textTertiary }]}
          >
            By continuing, you agree to our Terms of Service and Privacy Policy
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing["2xl"],
  },
  heroContainer: {
    width: 280,
    height: 210,
    marginBottom: Spacing["3xl"],
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  textContainer: {
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  headline: {
    fontSize: 28,
    lineHeight: 36,
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  subheadline: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
  },
  taglineContainer: {
    marginTop: Spacing.md,
  },
  tagline: {
    fontSize: 18,
    fontWeight: "600",
    fontFamily: "Nunito_600SemiBold",
  },
  bottomContainer: {
    paddingHorizontal: Spacing["2xl"],
  },
  googleButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: Spacing.buttonHeight,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  googleIconContainer: {
    marginRight: Spacing.md,
  },
  googleButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  legalContainer: {
    alignItems: "center",
  },
  legalText: {
    fontSize: 12,
    lineHeight: 16,
    textAlign: "center",
  },
});
