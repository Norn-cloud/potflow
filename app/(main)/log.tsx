import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Id } from "@/convex/_generated/dataModel";

type EntryType = "expense" | "income" | "transfer" | "owner_draw" | "owner_injection";
type Method = "cash" | "card" | "bank_transfer" | "digital_wallet" | "check" | "other";

const ENTRY_TYPES: { label: string; value: EntryType }[] = [
  { label: "Expense", value: "expense" },
  { label: "Income", value: "income" },
  { label: "Transfer", value: "transfer" },
  { label: "Owner Draw", value: "owner_draw" },
  { label: "Owner Inject", value: "owner_injection" },
];

const METHODS: { label: string; value: Method }[] = [
  { label: "Cash", value: "cash" },
  { label: "Card", value: "card" },
  { label: "Bank", value: "bank_transfer" },
  { label: "Wallet", value: "digital_wallet" },
  { label: "Check", value: "check" },
  { label: "Other", value: "other" },
];

function mapUITypeToFields(uiType: EntryType) {
  switch (uiType) {
    case "expense":
      return { movementType: "outflow" as const, economicType: "expense" as const };
    case "income":
      return { movementType: "inflow" as const, economicType: "income" as const };
    case "transfer":
      return { movementType: "internal" as const };
    case "owner_draw":
      return {
        movementType: "internal" as const,
        economicType: "equity" as const,
        equityType: "owner_draw" as const,
      };
    case "owner_injection":
      return {
        movementType: "internal" as const,
        economicType: "equity" as const,
        equityType: "owner_injection" as const,
      };
  }
}

export default function LogScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const initialType = (params.type as EntryType) || "expense";

  const [entryType, setEntryType] = useState<EntryType>(initialType);
  const [amount, setAmount] = useState("");
  const [fromPotId, setFromPotId] = useState<Id<"pots"> | null>(null);
  const [toPotId, setToPotId] = useState<Id<"pots"> | null>(null);
  const [method, setMethod] = useState<Method>("cash");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [vendor, setVendor] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  const pots = useQuery(api.pots.list, {});
  const createEntry = useMutation(api.logEntries.create);

  const needsToPot = ["transfer", "owner_draw", "owner_injection"].includes(entryType);

  const handleSubmit = async () => {
    if (!amount || !fromPotId) {
      Alert.alert("Error", "Please fill in amount and select a pot");
      return;
    }

    if (needsToPot && !toPotId) {
      Alert.alert("Error", "Please select a destination pot");
      return;
    }

    setLoading(true);

    try {
      const typeFields = mapUITypeToFields(entryType);

      await createEntry({
        amount: parseFloat(amount),
        currency: "USD",
        fromPotId,
        toPotId: needsToPot ? toPotId! : undefined,
        ...typeFields,
        method,
        description: description || undefined,
        category: category || undefined,
        vendor: vendor || undefined,
        notes: notes || undefined,
      });

      Alert.alert("Success", "Entry logged!", [
        {
          text: "Log Another",
          onPress: () => {
            setAmount("");
            setDescription("");
            setVendor("");
            setNotes("");
          },
        },
        {
          text: "Go Home",
          onPress: () => router.push("/(main)"),
        },
      ]);
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to log entry");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-gray-50 dark:bg-gray-900">
      <View className="p-4">
        <View className="bg-white dark:bg-gray-800 rounded-xl p-6 mb-4">
          <Text className="text-gray-600 dark:text-gray-400 text-sm mb-2">
            Amount
          </Text>
          <TextInput
            className="text-4xl font-bold text-gray-900 dark:text-white"
            placeholder="0"
            placeholderTextColor="#9CA3AF"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
          />
        </View>

        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <Text className="text-gray-600 dark:text-gray-400 text-sm mb-3">
            Type
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row gap-2">
              {ENTRY_TYPES.map((type) => (
                <TouchableOpacity
                  key={type.value}
                  onPress={() => setEntryType(type.value)}
                  className={`px-4 py-2 rounded-full ${
                    entryType === type.value
                      ? "bg-primary-600"
                      : "bg-gray-200 dark:bg-gray-700"
                  }`}
                >
                  <Text
                    className={
                      entryType === type.value
                        ? "text-white font-medium"
                        : "text-gray-700 dark:text-gray-300"
                    }
                  >
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>

        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <Text className="text-gray-600 dark:text-gray-400 text-sm mb-3">
            From Pot
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row gap-2">
              {pots?.map((pot) => (
                <TouchableOpacity
                  key={pot._id}
                  onPress={() => setFromPotId(pot._id)}
                  className={`px-4 py-2 rounded-full ${
                    fromPotId === pot._id
                      ? "bg-primary-600"
                      : "bg-gray-200 dark:bg-gray-700"
                  }`}
                >
                  <Text
                    className={
                      fromPotId === pot._id
                        ? "text-white font-medium"
                        : "text-gray-700 dark:text-gray-300"
                    }
                  >
                    {pot.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>

        {needsToPot && (
          <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
            <Text className="text-gray-600 dark:text-gray-400 text-sm mb-3">
              To Pot
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row gap-2">
                {pots
                  ?.filter((p) => p._id !== fromPotId)
                  .map((pot) => (
                    <TouchableOpacity
                      key={pot._id}
                      onPress={() => setToPotId(pot._id)}
                      className={`px-4 py-2 rounded-full ${
                        toPotId === pot._id
                          ? "bg-primary-600"
                          : "bg-gray-200 dark:bg-gray-700"
                      }`}
                    >
                      <Text
                        className={
                          toPotId === pot._id
                            ? "text-white font-medium"
                            : "text-gray-700 dark:text-gray-300"
                        }
                      >
                        {pot.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
              </View>
            </ScrollView>
          </View>
        )}

        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <Text className="text-gray-600 dark:text-gray-400 text-sm mb-3">
            Method
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row gap-2">
              {METHODS.map((m) => (
                <TouchableOpacity
                  key={m.value}
                  onPress={() => setMethod(m.value)}
                  className={`px-4 py-2 rounded-full ${
                    method === m.value
                      ? "bg-primary-600"
                      : "bg-gray-200 dark:bg-gray-700"
                  }`}
                >
                  <Text
                    className={
                      method === m.value
                        ? "text-white font-medium"
                        : "text-gray-700 dark:text-gray-300"
                    }
                  >
                    {m.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>

        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4 gap-4">
          <View>
            <Text className="text-gray-600 dark:text-gray-400 text-sm mb-1">
              Description
            </Text>
            <TextInput
              className="bg-gray-100 dark:bg-gray-700 px-4 py-3 rounded-lg text-gray-900 dark:text-white"
              placeholder="What was this for?"
              placeholderTextColor="#9CA3AF"
              value={description}
              onChangeText={setDescription}
            />
          </View>

          <View>
            <Text className="text-gray-600 dark:text-gray-400 text-sm mb-1">
              Vendor
            </Text>
            <TextInput
              className="bg-gray-100 dark:bg-gray-700 px-4 py-3 rounded-lg text-gray-900 dark:text-white"
              placeholder="Where did you spend?"
              placeholderTextColor="#9CA3AF"
              value={vendor}
              onChangeText={setVendor}
            />
          </View>

          <View>
            <Text className="text-gray-600 dark:text-gray-400 text-sm mb-1">
              Category
            </Text>
            <TextInput
              className="bg-gray-100 dark:bg-gray-700 px-4 py-3 rounded-lg text-gray-900 dark:text-white"
              placeholder="e.g., Supplies, Rent, Utilities"
              placeholderTextColor="#9CA3AF"
              value={category}
              onChangeText={setCategory}
            />
          </View>

          <View>
            <Text className="text-gray-600 dark:text-gray-400 text-sm mb-1">
              Notes
            </Text>
            <TextInput
              className="bg-gray-100 dark:bg-gray-700 px-4 py-3 rounded-lg text-gray-900 dark:text-white"
              placeholder="Any additional notes..."
              placeholderTextColor="#9CA3AF"
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
            />
          </View>
        </View>

        <TouchableOpacity
          className={`bg-primary-600 py-4 rounded-xl ${loading ? "opacity-70" : ""}`}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="text-white text-center font-semibold text-lg">
              Save Entry
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
