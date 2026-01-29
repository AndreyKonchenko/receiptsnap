import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import AddReceiptScreen from "@/screens/AddReceiptScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type AddReceiptStackParamList = {
  AddReceipt: undefined;
};

const Stack = createNativeStackNavigator<AddReceiptStackParamList>();

export default function AddReceiptStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="AddReceipt"
        component={AddReceiptScreen}
        options={{
          headerTitle: "Add Receipt",
        }}
      />
    </Stack.Navigator>
  );
}
