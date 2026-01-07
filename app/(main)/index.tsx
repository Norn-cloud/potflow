import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from "react-native";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useRouter } from "expo-router";
import { useState, useCallback } from "react";

function StatCard({
  title,
  value,
  color,
  onPress,
}: {
  title: string;
  value: string | number;
  color: "green" | "red" | "yellow" | "blue";
  onPress?: () => void;
}) {
  const colorClasses = {
    green: "bg-green-100 dark:bg-green-900/30",
    red: "bg-red-100 dark:bg-red-900/30",
    yellow: "bg-yellow-100 dark:bg-yellow-900/30",
    blue: "bg-blue-100 dark:bg-blue-900/30",
  };

  const textColorClasses = {
    green: "text-green-600 dark:text-green-400",
    red: "text-red-600 dark:text-red-400",
    yellow: "text-yellow-600 dark:text-yellow-400",
    blue: "text-blue-600 dark:text-blue-400",
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress}
      className={`${colorClasses[color]} p-4 rounded-xl flex-1 min-w-[45%]`}
    >
      <Text className="text-gray-600 dark:text-gray-400 text-sm">{title}</Text>
      <Text className={`${textColorClasses[color]} text-2xl font-bold mt-1`}>
        {value}
      </Text>
    </TouchableOpacity>
  );
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function HomeScreen() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  const stats = useQuery(api.dashboard.getStats, {});
  const recentEntries = useQuery(api.logEntries.listRecent, { limit: 10 });

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View className="p-4">
        <Text className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          Dashboard
        </Text>

        <View className="flex-row flex-wrap gap-3 mb-6">
          <StatCard
            title="Unverified"
            value={stats?.entries.unverified ?? 0}
            color="yellow"
          />
          <StatCard
            title="Unmatched Bank"
            value={stats?.bankLines.unmatched ?? 0}
            color="red"
            onPress={() => router.push("/(main)/reconcile")}
          />
          <StatCard
            title="Expenses"
            value={formatCurrency(stats?.operational.expenses ?? 0)}
            color="red"
          />
          <StatCard
            title="Income"
            value={formatCurrency(stats?.operational.income ?? 0)}
            color="green"
          />
        </View>

        <View className="flex-row gap-3 mb-6">
          <TouchableOpacity
            className="flex-1 bg-primary-600 py-4 rounded-xl"
            onPress={() => router.push("/(main)/log")}
          >
            <Text className="text-white text-center font-semibold text-lg">
              + Log Expense
            </Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row gap-3 mb-6">
          <TouchableOpacity
            className="flex-1 bg-blue-600 py-3 rounded-xl"
            onPress={() => router.push("/(main)/log?type=transfer")}
          >
            <Text className="text-white text-center font-medium">
              + Transfer
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="flex-1 bg-gray-600 py-3 rounded-xl"
            onPress={() => router.push("/(main)/reconcile")}
          >
            <Text className="text-white text-center font-medium">
              Upload Statement
            </Text>
          </TouchableOpacity>
        </View>

        <View>
          <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
            Recent Activity
          </Text>

          {!recentEntries || recentEntries.length === 0 ? (
            <View className="bg-white dark:bg-gray-800 p-6 rounded-xl">
              <Text className="text-gray-500 dark:text-gray-400 text-center">
                No entries yet. Start by logging an expense!
              </Text>
            </View>
          ) : (
            <View className="gap-2">
              {recentEntries.map((entry) => (
                <TouchableOpacity
                  key={entry._id}
                  className="bg-white dark:bg-gray-800 p-4 rounded-xl"
                >
                  <View className="flex-row justify-between items-start">
                    <View className="flex-1">
                      <Text className="text-gray-900 dark:text-white font-medium">
                        {entry.description || entry.vendor || "No description"}
                      </Text>
                      <Text className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                        {entry.category || entry.movementType}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text
                        className={`font-semibold ${
                          entry.movementType === "inflow"
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        {entry.movementType === "inflow" ? "+" : "-"}
                        {formatCurrency(entry.amount)}
                      </Text>
                      <View
                        className={`px-2 py-0.5 rounded mt-1 ${
                          entry.status === "matched"
                            ? "bg-green-100"
                            : entry.status === "disputed"
                              ? "bg-red-100"
                              : "bg-yellow-100"
                        }`}
                      >
                        <Text
                          className={`text-xs ${
                            entry.status === "matched"
                              ? "text-green-700"
                              : entry.status === "disputed"
                                ? "text-red-700"
                                : "text-yellow-700"
                          }`}
                        >
                          {entry.status}
                        </Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}
