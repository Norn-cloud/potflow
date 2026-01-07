import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import FontAwesome from "@expo/vector-icons/FontAwesome";

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(Math.abs(amount));
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export default function ReconcileScreen() {
  const unmatchedBankLines = useQuery(api.bankLines.listAllUnmatched, {});
  const unverifiedEntries = useQuery(api.logEntries.listUnverified, {});
  const bankAccounts = useQuery(api.bankAccounts.list, {});

  return (
    <ScrollView className="flex-1 bg-gray-50 dark:bg-gray-900 p-4">
      <View className="flex-row items-center justify-between mb-6">
        <Text className="text-2xl font-bold text-gray-900 dark:text-white">
          Reconcile
        </Text>
        <TouchableOpacity className="bg-primary-600 px-4 py-2 rounded-lg flex-row items-center">
          <FontAwesome name="upload" size={14} color="white" />
          <Text className="text-white font-medium ml-2">Upload Statement</Text>
        </TouchableOpacity>
      </View>

      {(!bankAccounts || bankAccounts.length === 0) && (
        <View className="bg-blue-100 dark:bg-blue-900/30 p-4 rounded-xl mb-6">
          <Text className="text-blue-800 dark:text-blue-200 font-medium">
            No bank accounts yet
          </Text>
          <Text className="text-blue-600 dark:text-blue-300 text-sm mt-1">
            Link a bank account to a pot first, then upload statements to
            reconcile.
          </Text>
        </View>
      )}

      <View className="mb-6">
        <View className="flex-row items-center mb-3">
          <View className="bg-red-500 w-3 h-3 rounded-full mr-2" />
          <Text className="text-gray-900 dark:text-white font-semibold">
            Unmatched Bank Lines ({unmatchedBankLines?.length || 0})
          </Text>
        </View>

        {!unmatchedBankLines || unmatchedBankLines.length === 0 ? (
          <View className="bg-white dark:bg-gray-800 p-4 rounded-xl">
            <Text className="text-gray-500 dark:text-gray-400 text-center">
              No unmatched bank lines
            </Text>
          </View>
        ) : (
          <View className="gap-2">
            {unmatchedBankLines.slice(0, 10).map((line: any) => (
              <TouchableOpacity
                key={line._id}
                className="bg-white dark:bg-gray-800 p-4 rounded-xl"
              >
                <View className="flex-row justify-between items-start">
                  <View className="flex-1">
                    <Text className="text-gray-900 dark:text-white font-medium">
                      {line.description}
                    </Text>
                    <Text className="text-gray-500 dark:text-gray-400 text-sm">
                      {formatDate(line.date)}
                    </Text>
                  </View>
                  <Text
                    className={`font-semibold ${
                      line.amount < 0 ? "text-red-600" : "text-green-600"
                    }`}
                  >
                    {line.amount < 0 ? "-" : "+"}
                    {formatCurrency(line.amount)}
                  </Text>
                </View>
                <View className="flex-row mt-3 gap-2">
                  <TouchableOpacity className="flex-1 bg-primary-600 py-2 rounded-lg">
                    <Text className="text-white text-center text-sm font-medium">
                      Match
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity className="flex-1 bg-gray-200 dark:bg-gray-700 py-2 rounded-lg">
                    <Text className="text-gray-700 dark:text-gray-300 text-center text-sm">
                      Ignore
                    </Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      <View>
        <View className="flex-row items-center mb-3">
          <View className="bg-yellow-500 w-3 h-3 rounded-full mr-2" />
          <Text className="text-gray-900 dark:text-white font-semibold">
            Unverified Entries ({unverifiedEntries?.length || 0})
          </Text>
        </View>

        {!unverifiedEntries || unverifiedEntries.length === 0 ? (
          <View className="bg-white dark:bg-gray-800 p-4 rounded-xl">
            <Text className="text-gray-500 dark:text-gray-400 text-center">
              No unverified entries
            </Text>
          </View>
        ) : (
          <View className="gap-2">
            {unverifiedEntries.slice(0, 10).map((entry: any) => (
              <TouchableOpacity
                key={entry._id}
                className="bg-white dark:bg-gray-800 p-4 rounded-xl"
              >
                <View className="flex-row justify-between items-start">
                  <View className="flex-1">
                    <Text className="text-gray-900 dark:text-white font-medium">
                      {entry.description || entry.vendor || "No description"}
                    </Text>
                    <Text className="text-gray-500 dark:text-gray-400 text-sm">
                      {entry.category || entry.movementType} -{" "}
                      {formatDate(entry.createdAt)}
                    </Text>
                  </View>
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
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}
