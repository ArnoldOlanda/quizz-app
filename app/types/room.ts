export enum RoomStatus {
  WAITING = 'waiting',
  IN_PROGRESS = 'in-progress',
  COMPLETED = 'completed',
  FINISHED = 'finished',
}

export interface RoomPlayer {
  id: string;
  name: string;
}

export interface Room {
  id: string;
  roomCode: string;
  status: RoomStatus;
  host: { id: string; name: string; email: string } | null;
  players: RoomPlayer[];
  games?: Game[];
  createdAt: string;
  updatedAt: string;
}

export interface Game {
  id: string;
  room: Room;
  quiz: {
    id: string;
    name: string;
    difficulty: string;
    questions?: GameQuestion[];
  };
  startedAt: string;
  endedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface GameQuestion {
  id: string;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  answer: string;
}

export interface LeaderboardEntry {
  playerId: string;
  playerName: string;
  points: number;
  correctAnswers: number;
  rank: number;
  medal: 'gold' | 'silver' | 'bronze' | null;
}

export interface CreateRoomRequest {
  hostId?: string;
  quizId?: string;
}

export interface JoinRoomRequest {
  roomId: string;
  userId: string;
}

export interface SubmitAnswerRequest {
  gameId: string;
  questionId: string;
  playerId: string;
  selectedOption: string;
  timeElapsed: number;
}

export interface QuestionStartedEvent {
  questionNumber: number;
  question: {
    id: string;
    text: string;
    options: string[];
    timeLimit: number;
  };
  timeRemaining: number;
}

/** The question closed. Correctness is only revealed when the game ends. */
export interface QuestionEndedEvent {
  questionNumber: number;
}

/** Position in the live ranking: no points, no correct counts. */
export interface LeaderboardPosition {
  playerId: string;
  playerName: string;
  rank: number;
}

export interface LeaderboardUpdateEvent {
  questionNumber: number;
  leaderboard: LeaderboardPosition[];
}

export interface GameStartedEvent {
  gameId: string;
  roomCode: string;
  quiz: {
    id: string;
    name: string;
    difficulty: string;
  };
  totalQuestions: number;
  players: RoomPlayer[];
}

export interface GameEndedEvent {
  gameId: string;
  endedAt: string;
  finalLeaderboard: LeaderboardEntry[];
  statistics: {
    totalQuestions: number;
    averageScore: number;
  };
}
