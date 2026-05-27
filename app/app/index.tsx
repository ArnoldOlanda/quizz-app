// import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

const img = require('../assets/images/image.jpg')

const DATA = Array.from({ length: 20 }, (_, i) => ({
  id: String(i + 1),
  title: `Item ${i + 1}`,
  description: `Descripción del item ${i + 1}`,
}));

export default function IndexScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: 'black' }}>
      <StatusBar style='auto' />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {DATA.map(item => (
          <Link href={`/${item.id}`} key={item.id} style={{ textDecorationLine: 'none' }} asChild>
            <Pressable>
                <View key={item.id} style={{ backgroundColor: '#111', padding: 12, borderRadius: 8, marginBottom: 10 }}>
                    <ThemedText type='subtitle' style={{ color: 'white' }}>{item.title}</ThemedText>
                    <ThemedText style={{ color: '#bbb', marginTop: 4 }}>{item.description}</ThemedText>
                </View>
            </Pressable>
          </Link>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepContainer: {
    gap: 8,
    marginBottom: 8,
  },
  reactLogo: {
    height: 178,
    width: 290,
    bottom: 0,
    left: 0,
    position: 'absolute',
  },
});

