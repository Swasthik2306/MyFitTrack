export type SplitOption = '6 days split' | '5 days split' | '4 days split' | '3 days split';
export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Leg'
  | 'Core'
  | 'Abs'
  | 'Biceps'
  | 'Triceps'
  | 'Arms'
  | 'Forearms';

export type WorkoutDay = {
  label: string;
  bodyParts: string;
  exercises: string[];
};

export type PlanExercise = {
  name: string;
  sets: number;
  reps: number;
  weight: number;
};

export type PlanDay = {
  day: string;
  exercises: PlanExercise[];
};

export type WorkoutEntry = {
  id: number;
  day: string;
  exercise: string;
  amount: number;
  diff: number;
  note: string;
  createdAt: string;
};

export type WorkoutHistory = Record<string, WorkoutEntry[]>;

export type User = {
  id: number;
  name: string;
  email: string;
};
