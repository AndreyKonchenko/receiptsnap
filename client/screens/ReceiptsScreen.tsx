import React, { useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  Pressable,
  Platform,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { getApiUrl } from "@/lib/query-client";

interface Receipt {
  id: string;
  vendor: string | null;
  date: string | null;
  amount: string | null;
  comments: string | null;
  imageUrl: string | null;
  createdAt: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function ReceiptCard({
  receipt,
  index,
}: {
  receipt: Receipt;
  index: number;
}) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const formatAmount = (amount: string | null) => {
    if (!amount) return "$0.00";
    const num = parseFloat(amount);
    return `$${num.toFixed(2)}`;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "No date";
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <Animated.View entering={FadeInUp.delay(index * 50).duration(300)}>
      <AnimatedPressable
        onPressIn={() => {
          scale.value = withSpring(0.98);
        }}
        onPressOut={() => {
          scale.value = withSpring(1);
        }}
        onPress={() => {
          if (Platform.OS !== "web") {
            Haptics.selectionAsync();
          }
        }}
        style={[
          styles.card,
          {
            backgroundColor: theme.backgroundDefault,
            borderColor: theme.border,
          },
          animatedStyle,
        ]}
        testID={`card-receipt-${receipt.id}`}
      >
        <View style={styles.cardContent}>
          {receipt.imageUrl ? (
            <Image
              source={{ uri: receipt.imageUrl }}
              style={styles.thumbnail}
              contentFit="cover"
            />
          ) : (
            <View
              style={[
                styles.thumbnailPlaceholder,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <Feather name="file-text" size={24} color={theme.textTertiary} />
            </View>
          )}
          <View style={styles.cardInfo}>
            <ThemedText style={styles.vendorName} numberOfLines={1}>
              {receipt.vendor || "Unknown Vendor"}
            </ThemedText>
            <ThemedText
              style={[styles.dateText, { color: theme.textSecondary }]}
            >
              {formatDate(receipt.date)}
            </ThemedText>
            {receipt.comments ? (
              <ThemedText
                style={[styles.commentText, { color: theme.textTertiary }]}
                numberOfLines={1}
              >
                {receipt.comments}
              </ThemedText>
            ) : null}
          </View>
          <View style={styles.amountContainer}>
            <ThemedText style={[styles.amountText, { color: theme.primary }]}>
              {formatAmount(receipt.amount)}
            </ThemedText>
            <Feather
              name="chevron-right"
              size={20}
              color={theme.textTertiary}
            />
          </View>
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
}

function EmptyState() {
  const { theme } = useTheme();

  return (
    <View style={styles.emptyContainer}>
      <Image
        source={require("../../assets/images/empty-receipts.png")}
        style={styles.emptyImage}
        contentFit="contain"
      />
      <ThemedText
        style={[styles.emptyTitle, { fontFamily: "Nunito_600SemiBold" }]}
      >
        No receipts yet
      </ThemedText>
      <ThemedText
        style={[styles.emptySubtitle, { color: theme.textSecondary }]}
      >
        Tap the + button to add your first expense
      </ThemedText>
    </View>
  );
}

function LoadingSkeleton() {
  const { theme } = useTheme();

  return (
    <View style={styles.skeletonContainer}>
      {[1, 2, 3].map((i) => (
        <View
          key={i}
          style={[
            styles.skeletonCard,
            { backgroundColor: theme.backgroundDefault },
          ]}
        >
          <View
            style={[
              styles.skeletonThumbnail,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          />
          <View style={styles.skeletonContent}>
            <View
              style={[
                styles.skeletonTitle,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            />
            <View
              style={[
                styles.skeletonSubtitle,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

export default function ReceiptsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useAuth();

  const {
    data: receipts,
    isLoading,
    refetch,
    isRefetching,
  } = useQuery<Receipt[]>({
    queryKey: ["/api/receipts"],
    enabled: !!user,
  });

  const renderItem = useCallback(
    ({ item, index }: { item: Receipt; index: number }) => (
      <ReceiptCard receipt={item} index={index} />
    ),
    []
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      {isLoading ? (
        <View
          style={{
            paddingTop: headerHeight + Spacing.xl,
            paddingHorizontal: Spacing.lg,
          }}
        >
          <LoadingSkeleton />
        </View>
      ) : (
        <FlatList
          data={receipts || []}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingTop: headerHeight + Spacing.xl,
            paddingBottom: tabBarHeight + Spacing.xl,
            paddingHorizontal: Spacing.lg,
            flexGrow: 1,
          }}
          scrollIndicatorInsets={{ bottom: insets.bottom }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={EmptyState}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={theme.primary}
              progressViewOffset={headerHeight}
            />
          }
          ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  card: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: Spacing.md,
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.xs,
  },
  thumbnailPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.xs,
    justifyContent: "center",
    alignItems: "center",
  },
  cardInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  vendorName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 2,
  },
  dateText: {
    fontSize: 14,
  },
  commentText: {
    fontSize: 12,
    marginTop: 2,
  },
  amountContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: Spacing.sm,
  },
  amountText: {
    fontSize: 18,
    fontWeight: "700",
    marginRight: Spacing.xs,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing["2xl"],
  },
  emptyImage: {
    width: 180,
    height: 180,
    marginBottom: Spacing["2xl"],
  },
  emptyTitle: {
    fontSize: 20,
    marginBottom: Spacing.sm,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
  },
  skeletonContainer: {
    gap: Spacing.md,
  },
  skeletonCard: {
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
  },
  skeletonThumbnail: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.xs,
  },
  skeletonContent: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  skeletonTitle: {
    height: 16,
    width: "60%",
    borderRadius: 4,
    marginBottom: 8,
  },
  skeletonSubtitle: {
    height: 12,
    width: "40%",
    borderRadius: 4,
  },
});
