import { StyleSheet, Text, View } from "react-native";
export default function AdminCategoriesScreen() {
  return (
    <View style={s.root}>
      <Text style={s.text}>Manage Categories</Text>
    </View>
  );
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a14", alignItems: "center", justifyContent: "center" },
  text: { color: "#fff", fontSize: 18 },
});