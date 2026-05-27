import { rootStyles } from "@/styles";
import { Link, useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

export default function itemScreen() {

  const {item} = useLocalSearchParams();

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>
        Item Screen with ID: {item}
      </Text>
      <Link href="/" style={rootStyles.link}>Go to Home</Link>
    </View>
  )
}