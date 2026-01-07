import { View, Text, TouchableOpacity, Alert } from "react-native";
import { useAuthActions } from "@convex-dev/auth/react";
import { useRouter } from "expo-router";
import FontAwesome from "@expo/vector-icons/FontAwesome";

export default function SettingsScreen() {
  const { signOut } = useAuthActions();
  const router = useRouter();

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await signOut();
          router.replace("/(auth)/login");
        },
      },
    ]);
  };

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900 p-4">
      <View className="bg-white dark:bg-gray-800 rounded-xl overflow-hidden mb-4">
        <TouchableOpacity className="flex-row items-center p-4 border-b border-gray-100 dark:border-gray-700">
          <FontAwesome name="user" size={20} color="#6B7280" />
          <Text className="text-gray-900 dark:text-white ml-3 flex-1">
            Profile
          </Text>
          <FontAwesome name="chevron-right" size={14} color="#9CA3AF" />
        </TouchableOpacity>

        <TouchableOpacity className="flex-row items-center p-4 border-b border-gray-100 dark:border-gray-700">
          <FontAwesome name="usd" size={20} color="#6B7280" />
          <Text className="text-gray-900 dark:text-white ml-3 flex-1">
            Default Currency
          </Text>
          <Text className="text-gray-500 dark:text-gray-400 mr-2">USD</Text>
          <FontAwesome name="chevron-right" size={14} color="#9CA3AF" />
        </TouchableOpacity>

        <TouchableOpacity className="flex-row items-center p-4 border-b border-gray-100 dark:border-gray-700">
          <FontAwesome name="tags" size={20} color="#6B7280" />
          <Text className="text-gray-900 dark:text-white ml-3 flex-1">
            Categories
          </Text>
          <FontAwesome name="chevron-right" size={14} color="#9CA3AF" />
        </TouchableOpacity>

        <TouchableOpacity className="flex-row items-center p-4">
          <FontAwesome name="download" size={20} color="#6B7280" />
          <Text className="text-gray-900 dark:text-white ml-3 flex-1">
            Export Data
          </Text>
          <FontAwesome name="chevron-right" size={14} color="#9CA3AF" />
        </TouchableOpacity>
      </View>

      <View className="bg-white dark:bg-gray-800 rounded-xl overflow-hidden mb-4">
        <TouchableOpacity className="flex-row items-center p-4 border-b border-gray-100 dark:border-gray-700">
          <FontAwesome name="question-circle" size={20} color="#6B7280" />
          <Text className="text-gray-900 dark:text-white ml-3 flex-1">
            Help & Support
          </Text>
          <FontAwesome name="chevron-right" size={14} color="#9CA3AF" />
        </TouchableOpacity>

        <TouchableOpacity className="flex-row items-center p-4">
          <FontAwesome name="info-circle" size={20} color="#6B7280" />
          <Text className="text-gray-900 dark:text-white ml-3 flex-1">
            About
          </Text>
          <Text className="text-gray-500 dark:text-gray-400 mr-2">v1.0.0</Text>
          <FontAwesome name="chevron-right" size={14} color="#9CA3AF" />
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        className="bg-red-100 dark:bg-red-900/30 rounded-xl p-4"
        onPress={handleSignOut}
      >
        <View className="flex-row items-center justify-center">
          <FontAwesome name="sign-out" size={20} color="#DC2626" />
          <Text className="text-red-600 dark:text-red-400 font-medium ml-2">
            Sign Out
          </Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}
