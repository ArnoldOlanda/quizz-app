import { Link } from 'expo-router';
import { Pressable, View, Text, StyleSheet, ScrollView } from 'react-native';
import { useAuthStore } from '@/stores/auth.store';

export default function HomeScreen() {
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
          <Link href="/(app)/room/create" asChild>
            <Pressable style={styles.roomButton}>
              <Text style={styles.roomButtonIcon}>🎮</Text>
              <View>
                <Text style={styles.roomButtonText}>Crear sala</Text>
                <Text style={styles.roomButtonSubtext}>Jugá con amigos</Text>
              </View>
            </Pressable>
          </Link>
          <Link href="/(app)/room/join" asChild>
            <Pressable style={[styles.roomButton, styles.roomButtonSecondary]}>
              <Text style={styles.roomButtonIcon}>🔗</Text>
              <View>
                <Text style={[styles.roomButtonText, styles.roomButtonTextSecondary]}>Unirse</Text>
                <Text style={styles.roomButtonSubtext}>Con código</Text>
              </View>
            </Pressable>
          </Link>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Salas activas</Text>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>🔍</Text>
          <Text style={styles.emptyText}>No hay salas activas</Text>
          <Text style={styles.emptySubtext}>
            Creá una o unite con un código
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
    flexDirection: 'row',
    gap: 12,
  },
  roomButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0a7ea4',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  roomButtonSecondary: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#10b981',
  },
  roomButtonIcon: {
    fontSize: 24,
  },
  roomButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  roomButtonTextSecondary: {
    color: '#10b981',
  },
  roomButtonSubtext: {
    color: 'rgba(255,255,255,0.8)',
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
