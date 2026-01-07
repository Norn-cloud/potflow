import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
} from "react-native";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import FontAwesome from "@expo/vector-icons/FontAwesome";

type PotType = "branch" | "business" | "owner" | "cash_drawer" | "external";

const POT_TYPES: { label: string; value: PotType; icon: string }[] = [
  { label: "Business", value: "business", icon: "building" },
  { label: "Branch", value: "branch", icon: "map-marker" },
  { label: "Owner", value: "owner", icon: "user" },
  { label: "Cash Drawer", value: "cash_drawer", icon: "money" },
  { label: "External", value: "external", icon: "external-link" },
];

export default function PotsScreen() {
  const [showModal, setShowModal] = useState(false);
  const [newPotName, setNewPotName] = useState("");
  const [newPotType, setNewPotType] = useState<PotType>("branch");

  const pots = useQuery(api.pots.list, {});
  const createPot = useMutation(api.pots.create);

  const groupedPots = pots?.reduce(
    (acc, pot) => {
      if (!acc[pot.type]) acc[pot.type] = [];
      acc[pot.type].push(pot);
      return acc;
    },
    {} as Record<string, typeof pots>
  );

  const handleCreatePot = async () => {
    if (!newPotName.trim()) {
      Alert.alert("Error", "Please enter a pot name");
      return;
    }

    try {
      await createPot({
        name: newPotName.trim(),
        type: newPotType,
      });
      setShowModal(false);
      setNewPotName("");
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to create pot");
    }
  };

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">
      <ScrollView className="flex-1 p-4">
        {POT_TYPES.map((type) => {
          const typePots = groupedPots?.[type.value] || [];
          if (typePots.length === 0) return null;

          return (
            <View key={type.value} className="mb-6">
              <View className="flex-row items-center mb-3">
                <FontAwesome
                  name={type.icon as any}
                  size={16}
                  color="#6B7280"
                />
                <Text className="text-gray-600 dark:text-gray-400 font-medium ml-2">
                  {type.label}s
                </Text>
              </View>

              <View className="gap-2">
                {typePots.map((pot: any) => (
                  <TouchableOpacity
                    key={pot._id}
                    className="bg-white dark:bg-gray-800 p-4 rounded-xl"
                  >
                    <Text className="text-gray-900 dark:text-white font-medium text-lg">
                      {pot.name}
                    </Text>
                    {pot.notes && (
                      <Text className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                        {pot.notes}
                      </Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          );
        })}

        {(!pots || pots.length === 0) && (
          <View className="bg-white dark:bg-gray-800 p-6 rounded-xl">
            <Text className="text-gray-500 dark:text-gray-400 text-center">
              No pots yet. Create your first pot to start tracking!
            </Text>
          </View>
        )}
      </ScrollView>

      <TouchableOpacity
        className="absolute bottom-6 right-6 bg-primary-600 w-14 h-14 rounded-full items-center justify-center shadow-lg"
        onPress={() => setShowModal(true)}
      >
        <FontAwesome name="plus" size={24} color="white" />
      </TouchableOpacity>

      <Modal visible={showModal} transparent animationType="slide">
        <View className="flex-1 justify-end">
          <TouchableOpacity
            className="flex-1"
            onPress={() => setShowModal(false)}
          />
          <View className="bg-white dark:bg-gray-800 rounded-t-3xl p-6">
            <Text className="text-xl font-bold text-gray-900 dark:text-white mb-6">
              Create New Pot
            </Text>

            <View className="mb-4">
              <Text className="text-gray-600 dark:text-gray-400 text-sm mb-2">
                Name
              </Text>
              <TextInput
                className="bg-gray-100 dark:bg-gray-700 px-4 py-3 rounded-lg text-gray-900 dark:text-white"
                placeholder="e.g., Main Branch, Petty Cash"
                placeholderTextColor="#9CA3AF"
                value={newPotName}
                onChangeText={setNewPotName}
              />
            </View>

            <View className="mb-6">
              <Text className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                Type
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {POT_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type.value}
                    onPress={() => setNewPotType(type.value)}
                    className={`flex-row items-center px-4 py-2 rounded-full ${
                      newPotType === type.value
                        ? "bg-primary-600"
                        : "bg-gray-200 dark:bg-gray-700"
                    }`}
                  >
                    <FontAwesome
                      name={type.icon as any}
                      size={14}
                      color={newPotType === type.value ? "white" : "#6B7280"}
                    />
                    <Text
                      className={`ml-2 ${
                        newPotType === type.value
                          ? "text-white font-medium"
                          : "text-gray-700 dark:text-gray-300"
                      }`}
                    >
                      {type.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View className="flex-row gap-3">
              <TouchableOpacity
                className="flex-1 bg-gray-200 dark:bg-gray-700 py-4 rounded-xl"
                onPress={() => setShowModal(false)}
              >
                <Text className="text-gray-700 dark:text-gray-300 text-center font-medium">
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1 bg-primary-600 py-4 rounded-xl"
                onPress={handleCreatePot}
              >
                <Text className="text-white text-center font-medium">
                  Create
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
