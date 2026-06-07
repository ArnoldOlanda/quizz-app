import { Link, useRouter } from 'expo-router';
import { Pressable, View, Text, StyleSheet, ScrollView } from 'react-native';
import { Entypo } from '@expo/vector-icons';
import { useAuthStore } from '@/stores/auth.store';

export default function HomeScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Hola, {user?.name}</Text>
        <Text style={styles.title}>Salas</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Multijugador</Text>
        <View style={styles.roomActions}>
          <Pressable 
            style={styles.roomButton}
            onPress={() => router.push('/(app)/room/join')}
          >
            <Entypo name="link" size={24} color="#fff" />
            <View>
              <Text style={[styles.roomButtonText, {color: '#fff'}]}>Unirse</Text>
              <Text style={styles.roomButtonSubtext}>Con código</Text>
            </View>
          </Pressable>
          <Pressable 
            style={[styles.roomButton, styles.roomButtonSecondary]}
            onPress={() => router.push('/(app)/room/create')}
          >
            <Entypo name="game-controller" size={24} color="#0a7ea4" />
            <View>
              <Text style={styles.roomButtonText}>Crear</Text>
            </View>
          </Pressable>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Salas activas</Text>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>🔍</Text>
          <Text style={styles.emptyText}>No hay salas activas</Text>
          <Text style={styles.emptySubtext}>
            Crea una o unete con un código.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  greeting: {
    fontSize: 14,
    color: '#666',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111',
    marginTop: 4,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#888',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  roomActions: {
    width: '100%',
    flexDirection: 'row',
    gap: 4,
  },
  roomButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0a7ea4',
    padding: 16,
    borderRadius: 12,
    gap: 4,
  },
  roomButtonSecondary: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#0a7ea4',
    justifyContent: 'center',
  },
  roomButtonText: {
    color: '#0a7ea4',
    fontWeight: 'bold',
    fontSize: 16,
  },
  roomButtonTextSecondary: {
    color: '#d4e8ff',
  },
  roomButtonSubtext: {
    color: '#c6e4ff',
    fontSize: 12,
    marginTop: 2,
  },
  emptyCard: {
    backgroundColor: '#fff',
    padding: 32,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
    textAlign: 'center',
  },
});
