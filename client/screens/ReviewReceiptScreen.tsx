import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  TextInput,
  Alert,
  Platform,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoute, useNavigation, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as FileSystem from "expo-file-system";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { apiRequest, getApiUrl } from "@/lib/query-client";

type RouteProps = RouteProp<RootStackParamList, "ReviewReceipt">;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface OcrResult {
  vendor: string;
  date: string;
  amount: string;
}

export default function ReviewReceiptScreen() {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { imageUri, source } = route.params;

  const [vendor, setVendor] = useState("");
  const [date, setDate] = useState("");
  const [amount, setAmount] = useState("");
  const [comments, setComments] = useState("");
  const [isProcessing, setIsProcessing] = useState(true);
  const [ocrError, setOcrError] = useState<string | null>(null);

  const saveScale = useSharedValue(1);

  const saveAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: saveScale.value }],
  }));

  useEffect(() => {
    processReceipt();
  }, []);

  const getBase64FromUri = async (uri: string): Promise<string> => {
    try {
      if (Platform.OS !== "web" && FileSystem && FileSystem.EncodingType) {
        return await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
      }
    } catch (e) {
      console.log("FileSystem failed, falling back to fetch:", e);
    }
    
    const response = await fetch(uri);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        const base64 = result.split(",")[1] || result;
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const processReceipt = async () => {
    try {
      setIsProcessing(true);
      setOcrError(null);

      const base64 = await getBase64FromUri(imageUri);

      const baseUrl = getApiUrl();
      const response = await fetch(new URL("/api/ocr/process", baseUrl).href, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64 }),
      });

      if (!response.ok) {
        throw new Error("OCR processing failed");
      }

      const result: OcrResult = await response.json();

      setVendor(result.vendor || "");
      setDate(result.date || "");
      setAmount(result.amount || "");
    } catch (error) {
      console.error("OCR processing failed:", error);
      setOcrError("Unable to read receipt. Please enter details manually.");
    } finally {
      setIsProcessing(false);
    }
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const base64 = await getBase64FromUri(imageUri);

      const response = await apiRequest("POST", "/api/receipts", {
        vendor,
        date,
        amount,
        comments,
        image: base64,
        userId: user?.id,
      });

      return response.json();
    },
    onSuccess: () => {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      queryClient.invalidateQueries({ queryKey: ["/api/receipts"] });
      navigation.goBack();
      Alert.alert("Success", "Receipt saved to your Google Sheet!");
    },
    onError: (error) => {
      console.error("Failed to save receipt:", error);
      Alert.alert("Error", "Failed to save receipt. Please try again.");
    },
  });

  const handleSave = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    saveScale.value = withSpring(0.95);
    setTimeout(() => {
      saveScale.value = withSpring(1);
    }, 100);

    if (!vendor.trim() && !amount.trim()) {
      Alert.alert(
        "Missing Information",
        "Please enter at least the vendor or amount."
      );
      return;
    }

    saveMutation.mutate();
  };

  const handleCancel = () => {
    if (Platform.OS !== "web") {
      Haptics.selectionAsync();
    }
    navigation.goBack();
  };

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <Pressable onPress={handleCancel} hitSlop={8}>
          <ThemedText style={{ color: theme.primary, fontSize: 16 }}>
            Cancel
          </ThemedText>
        </Pressable>
      ),
      headerRight: () => (
        <Pressable
          onPress={handleSave}
          disabled={saveMutation.isPending}
          hitSlop={8}
        >
          {saveMutation.isPending ? (
            <ActivityIndicator size="small" color={theme.primary} />
          ) : (
            <ThemedText
              style={{ color: theme.primary, fontSize: 16, fontWeight: "600" }}
            >
              Save
            </ThemedText>
          )}
        </Pressable>
      ),
    });
  }, [navigation, theme, saveMutation.isPending, vendor, amount]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: Spacing.xl,
        paddingBottom: insets.bottom + Spacing["2xl"],
        paddingHorizontal: Spacing.lg,
      }}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View entering={FadeIn.duration(300)} style={styles.imageSection}>
        <Pressable
          style={[
            styles.imageContainer,
            { backgroundColor: theme.backgroundSecondary },
          ]}
        >
          <Image
            source={{ uri: imageUri }}
            style={styles.receiptImage}
            contentFit="cover"
          />
          <View style={styles.imageOverlay}>
            <View style={styles.expandIcon}>
              <Feather name="maximize-2" size={16} color="#FFFFFF" />
            </View>
          </View>
        </Pressable>
      </Animated.View>

      {isProcessing ? (
        <Animated.View
          entering={FadeInDown.delay(100).duration(300)}
          style={styles.processingContainer}
        >
          <ActivityIndicator size="large" color={theme.primary} />
          <ThemedText
            style={[styles.processingText, { color: theme.textSecondary }]}
          >
            Reading receipt...
          </ThemedText>
        </Animated.View>
      ) : (
        <Animated.View entering={FadeInDown.delay(100).duration(300)}>
          {ocrError ? (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: Colors.light.warning + "20" },
              ]}
            >
              <Feather
                name="alert-circle"
                size={16}
                color={Colors.light.warning}
              />
              <ThemedText
                style={[styles.errorText, { color: Colors.light.warning }]}
              >
                {ocrError}
              </ThemedText>
            </View>
          ) : null}

          <View style={styles.formSection}>
            <View style={styles.fieldContainer}>
              <ThemedText
                style={[styles.label, { color: theme.textSecondary }]}
              >
                Vendor
              </ThemedText>
              <TextInput
                value={vendor}
                onChangeText={setVendor}
                placeholder="Store or vendor name"
                placeholderTextColor={theme.textTertiary}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.backgroundDefault,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                testID="input-vendor"
              />
            </View>

            <View style={styles.fieldContainer}>
              <ThemedText
                style={[styles.label, { color: theme.textSecondary }]}
              >
                Date
              </ThemedText>
              <TextInput
                value={date}
                onChangeText={setDate}
                placeholder="MM/DD/YYYY"
                placeholderTextColor={theme.textTertiary}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.backgroundDefault,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                testID="input-date"
              />
            </View>

            <View style={styles.fieldContainer}>
              <ThemedText
                style={[styles.label, { color: theme.textSecondary }]}
              >
                Total Amount
              </ThemedText>
              <TextInput
                value={amount}
                onChangeText={setAmount}
                placeholder="0.00"
                placeholderTextColor={theme.textTertiary}
                keyboardType="decimal-pad"
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.backgroundDefault,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                testID="input-amount"
              />
            </View>

            <View style={styles.fieldContainer}>
              <View style={styles.labelRow}>
                <ThemedText
                  style={[styles.label, { color: theme.textSecondary }]}
                >
                  Comments
                </ThemedText>
                <Pressable
                  onPress={() => {
                    Alert.alert(
                      "Voice Input",
                      "Voice-to-text comments feature coming soon!"
                    );
                  }}
                  hitSlop={8}
                >
                  <Feather name="mic" size={18} color={theme.primary} />
                </Pressable>
              </View>
              <TextInput
                value={comments}
                onChangeText={setComments}
                placeholder="Add notes about this expense..."
                placeholderTextColor={theme.textTertiary}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                style={[
                  styles.input,
                  styles.textArea,
                  {
                    backgroundColor: theme.backgroundDefault,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                testID="input-comments"
              />
            </View>
          </View>

          <AnimatedPressable
            onPress={handleSave}
            disabled={saveMutation.isPending}
            style={[
              styles.saveButton,
              { backgroundColor: theme.primary },
              saveMutation.isPending && { opacity: 0.7 },
              saveAnimatedStyle,
            ]}
            testID="button-save-receipt"
          >
            {saveMutation.isPending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Feather
                  name="check-circle"
                  size={20}
                  color="#FFFFFF"
                  style={{ marginRight: Spacing.sm }}
                />
                <ThemedText style={styles.saveButtonText}>
                  Save to Google Sheets
                </ThemedText>
              </>
            )}
          </AnimatedPressable>
        </Animated.View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  imageSection: {
    marginBottom: Spacing.xl,
  },
  imageContainer: {
    height: 200,
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  receiptImage: {
    width: "100%",
    height: "100%",
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "flex-end",
    alignItems: "flex-end",
    padding: Spacing.md,
  },
  expandIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  processingContainer: {
    alignItems: "center",
    paddingVertical: Spacing["4xl"],
  },
  processingText: {
    marginTop: Spacing.lg,
    fontSize: 16,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.xs,
    marginBottom: Spacing.lg,
  },
  errorText: {
    marginLeft: Spacing.sm,
    fontSize: 14,
    flex: 1,
  },
  formSection: {
    gap: Spacing.lg,
  },
  fieldContainer: {
    gap: Spacing.xs,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
  },
  input: {
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.xs,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    fontSize: 16,
  },
  textArea: {
    height: 100,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },
  saveButton: {
    flexDirection: "row",
    height: Spacing.buttonHeight,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
    marginTop: Spacing["2xl"],
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
