import React, { useState, useRef, useEffect } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Alert,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withSequence,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function AddReceiptScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const cameraRef = useRef<CameraView>(null);

  const [permission, requestPermission] = useCameraPermissions();
  const [isCapturing, setIsCapturing] = useState(false);
  const [flashMode, setFlashMode] = useState<"off" | "on">("off");

  const captureScale = useSharedValue(1);
  const galleryScale = useSharedValue(1);
  const driveScale = useSharedValue(1);

  const captureAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: captureScale.value }],
  }));

  const galleryAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: galleryScale.value }],
  }));

  const driveAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: driveScale.value }],
  }));

  const handleCapture = async () => {
    if (!cameraRef.current || isCapturing) return;

    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }

    captureScale.value = withSequence(
      withSpring(0.9),
      withSpring(1)
    );

    setIsCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
      });

      if (photo?.uri) {
        navigation.navigate("ReviewReceipt", {
          imageUri: photo.uri,
          source: "camera",
        });
      }
    } catch (error) {
      console.error("Failed to capture photo:", error);
      Alert.alert("Error", "Failed to capture photo. Please try again.");
    } finally {
      setIsCapturing(false);
    }
  };

  const handleGalleryPick = async () => {
    if (Platform.OS !== "web") {
      Haptics.selectionAsync();
    }

    galleryScale.value = withSpring(0.95);
    setTimeout(() => {
      galleryScale.value = withSpring(1);
    }, 100);

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]?.uri) {
        navigation.navigate("ReviewReceipt", {
          imageUri: result.assets[0].uri,
          source: "gallery",
        });
      }
    } catch (error) {
      console.error("Failed to pick image:", error);
      Alert.alert("Error", "Failed to select image. Please try again.");
    }
  };

  const handleDriveImport = async () => {
    if (Platform.OS !== "web") {
      Haptics.selectionAsync();
    }

    driveScale.value = withSpring(0.95);
    setTimeout(() => {
      driveScale.value = withSpring(1);
    }, 100);

    Alert.alert(
      "Import from Drive",
      "This feature will allow you to import receipts directly from your Google Drive.",
      [{ text: "OK" }]
    );
  };

  const toggleFlash = () => {
    if (Platform.OS !== "web") {
      Haptics.selectionAsync();
    }
    setFlashMode((prev) => (prev === "off" ? "on" : "off"));
  };

  if (!permission) {
    return (
      <View
        style={[
          styles.container,
          styles.centered,
          { backgroundColor: theme.backgroundRoot },
        ]}
      >
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View
        style={[
          styles.container,
          {
            backgroundColor: theme.backgroundRoot,
            paddingTop: headerHeight + Spacing.xl,
            paddingBottom: tabBarHeight + Spacing.xl,
          },
        ]}
      >
        <View style={styles.permissionContainer}>
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            <Feather name="camera" size={48} color={theme.primary} />
          </View>
          <ThemedText
            style={[styles.permissionTitle, { fontFamily: "Nunito_700Bold" }]}
          >
            Camera Access Required
          </ThemedText>
          <ThemedText
            style={[styles.permissionText, { color: theme.textSecondary }]}
          >
            ReceiptSnap needs camera access to capture your receipts
          </ThemedText>

          <Pressable
            onPress={requestPermission}
            style={[styles.enableButton, { backgroundColor: theme.primary }]}
            testID="button-enable-camera"
          >
            <ThemedText style={styles.enableButtonText}>
              Enable Camera
            </ThemedText>
          </Pressable>

          <Pressable
            onPress={handleGalleryPick}
            style={[
              styles.secondaryButton,
              {
                backgroundColor: theme.backgroundDefault,
                borderColor: theme.border,
              },
            ]}
            testID="button-use-gallery"
          >
            <Feather
              name="image"
              size={20}
              color={theme.text}
              style={{ marginRight: Spacing.sm }}
            />
            <ThemedText style={styles.secondaryButtonText}>
              Choose from Gallery
            </ThemedText>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: "#000" }]}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing="back"
        flash={flashMode}
      >
        <View
          style={[
            styles.overlay,
            {
              paddingTop: headerHeight + Spacing.lg,
              paddingBottom: tabBarHeight + Spacing["3xl"],
            },
          ]}
        >
          <View style={styles.topControls}>
            <Pressable
              onPress={toggleFlash}
              style={[
                styles.flashButton,
                {
                  backgroundColor:
                    flashMode === "on"
                      ? Colors.light.primary
                      : "rgba(255,255,255,0.2)",
                },
              ]}
              testID="button-flash-toggle"
            >
              <Feather
                name={flashMode === "on" ? "zap" : "zap-off"}
                size={20}
                color="#FFFFFF"
              />
            </Pressable>
          </View>

          <View style={styles.guideFrame}>
            <View style={styles.guideCorner} />
          </View>

          <View style={styles.bottomControls}>
            <AnimatedPressable
              onPress={handleGalleryPick}
              style={[styles.sideButton, galleryAnimatedStyle]}
              testID="button-gallery"
            >
              <View style={styles.sideButtonInner}>
                <Feather name="image" size={24} color="#FFFFFF" />
              </View>
            </AnimatedPressable>

            <AnimatedPressable
              onPress={handleCapture}
              disabled={isCapturing}
              style={[styles.captureButton, captureAnimatedStyle]}
              testID="button-capture"
            >
              <View
                style={[
                  styles.captureButtonInner,
                  isCapturing && { opacity: 0.5 },
                ]}
              >
                {isCapturing ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <View style={styles.captureButtonCenter} />
                )}
              </View>
            </AnimatedPressable>

            <AnimatedPressable
              onPress={handleDriveImport}
              style={[styles.sideButton, driveAnimatedStyle]}
              testID="button-drive"
            >
              <View style={styles.sideButtonInner}>
                <Feather name="hard-drive" size={24} color="#FFFFFF" />
              </View>
            </AnimatedPressable>
          </View>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    justifyContent: "center",
    alignItems: "center",
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: "transparent",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
  },
  topControls: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  flashButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  guideFrame: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  guideCorner: {
    width: "85%",
    aspectRatio: 0.7,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.4)",
    borderRadius: BorderRadius.md,
  },
  bottomControls: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing["2xl"],
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(255,255,255,0.3)",
    justifyContent: "center",
    alignItems: "center",
    padding: 4,
  },
  captureButtonInner: {
    width: "100%",
    height: "100%",
    borderRadius: 36,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  captureButtonCenter: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.light.primary,
  },
  sideButton: {
    width: 56,
    height: 56,
    justifyContent: "center",
    alignItems: "center",
  },
  sideButtonInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  permissionContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing["2xl"],
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing["2xl"],
  },
  permissionTitle: {
    fontSize: 24,
    textAlign: "center",
    marginBottom: Spacing.md,
  },
  permissionText: {
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
    marginBottom: Spacing["3xl"],
  },
  enableButton: {
    width: "100%",
    height: Spacing.buttonHeight,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  enableButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  secondaryButton: {
    width: "100%",
    height: Spacing.buttonHeight,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: "500",
  },
});
