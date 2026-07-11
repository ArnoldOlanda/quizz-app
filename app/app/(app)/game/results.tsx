import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useGameStore } from '@/stores/game.store';
import { useRoomStore } from '@/stores/room.store';
import { useAuthStore } from '@/stores/auth.store';
import { Colors } from '@/constants/theme';

export default function ResultsScreen() {
  const user = useAuthStore((s) => s.user);
  const leaderboard = useGameStore((s) => s.leaderboard);
  const finalStats = useGameStore((s) => s.finalStats);
  const { clearRoom } = useRoomStore();
  const { reset } = useGameStore();

  const handleBackHome = () => {
    clearRoom();
    reset();
    router.replace('/(app)');
  };

  const sortedLeaderboard = [...leaderboard].sort(
    (a, b) => a.rank - b.rank || b.points - a.points
  );
  const winner = sortedLeaderboard[0];
  const myEntry = sortedLeaderboard.find((e) => e.playerId === user?.id);
  const myRank = myEntry?.rank;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>¡Partida terminada!</Text>
        {winner && (
          <View style={styles.winnerContainer}>
            <Text style={styles.winnerCrown}>👑</Text>
            <Text style={styles.winnerName}>{winner.playerName}</Text>
            <Text style={styles.winnerPoints}>{winner.points} pts</Text>
          </View>
        )}
      </View>

      <ScrollView style={styles.content}>
        {myEntry && (
          <View style={styles.myStatsCard}>
            <Text style={styles.myStatsTitle}>Tu resultado</Text>
            <View style={styles.myStatsGrid}>
              <View style={styles.myStat}>
                <Text style={styles.myStatValue}>#{myRank}</Text>
                <Text style={styles.myStatLabel}>Posición</Text>
              </View>
              <View style={styles.myStat}>
                <Text style={styles.myStatValue}>{myEntry.points}</Text>
                <Text style={styles.myStatLabel}>Puntos</Text>
              </View>
              <View style={styles.myStat}>
                <Text style={styles.myStatValue}>{myEntry.correctAnswers}</Text>
                <Text style={styles.myStatLabel}>Correctas</Text>
              </View>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ranking final</Text>
          <View style={styles.leaderboardList}>
            {sortedLeaderboard.map((entry, index) => (
              <View
                key={entry.playerId}
                style={[
                  styles.leaderboardItem,
                  entry.playerId === user?.id && styles.leaderboardItemMe,
                  index < 3 && styles.leaderboardItemTop,
                ]}
              >
                <Text style={styles.leaderboardRank}>
                  {entry.medal === 'gold' ? '🥇' : entry.medal === 'silver' ? '🥈' : entry.medal === 'bronze' ? '🥉' : `#${index + 1}`}
                </Text>
                <View style={styles.leaderboardInfo}>
                  <Text style={styles.leaderboardName}>
                    {entry.playerName}
                    {entry.playerId === user?.id && ' (vos)'}
                  </Text>
                  <Text style={styles.leaderboardStats}>
                    {entry.correctAnswers} correctas
                  </Text>
                </View>
                <Text style={styles.leaderboardPoints}>{entry.points}</Text>
              </View>
            ))}
          </View>
        </View>

        {finalStats && (
          <View style={styles.statsCard}>
            <Text style={styles.statsTitle}>Estadísticas</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{finalStats.totalQuestions}</Text>
                <Text style={styles.statLabel}>Preguntas</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{finalStats.averageScore}</Text>
                <Text style={styles.statLabel}>Promedio</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable style={styles.button} onPress={handleBackHome}>
          <Text style={styles.buttonText}>Volver al inicio</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.onPrimary,
    marginBottom: 16,
  },
  winnerContainer: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    padding: 20,
    borderRadius: 16,
    width: '100%',
  },
  winnerCrown: {
    fontSize: 48,
    marginBottom: 8,
  },
  winnerName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.onPrimary,
  },
  winnerPoints: {
    fontSize: 18,
    color: Colors.onPrimary,
    marginTop: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  myStatsCard: {
    backgroundColor: Colors.infoBackground,
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.info,
  },
  myStatsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.info,
    marginBottom: 16,
    textAlign: 'center',
  },
  myStatsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  myStat: {
    alignItems: 'center',
  },
  myStatValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  myStatLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 4,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 16,
  },
  leaderboardList: {
    gap: 8,
  },
  leaderboardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: Colors.surface,
    borderRadius: 12,
  },
  leaderboardItemMe: {
    backgroundColor: Colors.infoBackground,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  leaderboardItemTop: {
    backgroundColor: Colors.warningBackground,
  },
  leaderboardRank: {
    fontSize: 24,
    width: 40,
  },
  leaderboardInfo: {
    flex: 1,
  },
  leaderboardName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  leaderboardStats: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2,
  },
  leaderboardPoints: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  statsCard: {
    backgroundColor: Colors.surface,
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 16,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 4,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  button: {
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: Colors.onPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
});
