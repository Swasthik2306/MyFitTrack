import { MuscleGroup, PlanDay, PlanExercise, SplitOption, WorkoutDay } from './types';

export const muscleGroups: MuscleGroup[] = ['Chest', 'Back', 'Shoulders', 'Leg', 'Core', 'Abs', 'Biceps', 'Triceps', 'Arms', 'Forearms'];

export const splitOptions: SplitOption[] = ['6 days split', '5 days split', '4 days split', '3 days split'];

export const splitDaysMap: Record<SplitOption, string[]> = {
  '6 days split': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  '5 days split': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  '4 days split': ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
  '3 days split': ['Monday', 'Tuesday', 'Wednesday'],
};

export const workoutSchedule: Record<string, WorkoutDay> = {
  Monday: {
    label: 'Chest + Triceps',
    bodyParts: 'Chest / Triceps',
    exercises: ['Bench Press', 'Incline Dumbbell Press', 'Tricep Dips', 'Cable Fly'],
  },
  Tuesday: {
    label: 'Back + Biceps',
    bodyParts: 'Back / Biceps',
    exercises: ['Pull-ups', 'Barbell Row', 'Bicep Curl', 'Lat Pulldown'],
  },
  Wednesday: {
    label: 'Shoulders + Abs',
    bodyParts: 'Shoulders / Abs',
    exercises: ['Overhead Press', 'Lateral Raise', 'Plank', 'Cable Crunch'],
  },
  Thursday: {
    label: 'Legs',
    bodyParts: 'Legs',
    exercises: ['Squat', 'Deadlift', 'Leg Press', 'Walking Lunge'],
  },
  Friday: {
    label: 'Upper Body',
    bodyParts: 'Upper Body',
    exercises: ['Push Ups', 'Pull Ups', 'Dumbbell Row', 'Incline Bench'],
  },
  Saturday: {
    label: 'Arms',
    bodyParts: 'Arms',
    exercises: ['Hammer Curl', 'Tricep Extension', 'Concentration Curl', 'Skull Crushers'],
  },
  Sunday: {
    label: 'Recovery + Mobility',
    bodyParts: 'Rest / Mobility',
    exercises: ['Foam Rolling', 'Stretching', 'Yoga Flow', 'Light Walk'],
  },
};

export const exerciseLibrary: Array<{ name: string; muscles: MuscleGroup[] }> = [
  { name: 'Bench Press', muscles: ['Chest', 'Arms'] },
  { name: 'Incline Dumbbell Press', muscles: ['Chest', 'Shoulders'] },
  { name: 'Tricep Dips', muscles: ['Arms', 'Chest'] },
  { name: 'Cable Fly', muscles: ['Chest'] },
  { name: 'Pull-ups', muscles: ['Back', 'Arms'] },
  { name: 'Barbell Row', muscles: ['Back', 'Arms'] },
  { name: 'Bicep Curl', muscles: ['Arms'] },
  { name: 'Lat Pulldown', muscles: ['Back'] },
  { name: 'Overhead Press', muscles: ['Shoulders', 'Arms'] },
  { name: 'Lateral Raise', muscles: ['Shoulders'] },
  { name: 'Plank', muscles: ['Abs'] },
  { name: 'Cable Crunch', muscles: ['Abs'] },
  { name: 'Squat', muscles: ['Leg'] },
  { name: 'Deadlift', muscles: ['Leg', 'Back'] },
  { name: 'Leg Press', muscles: ['Leg'] },
  { name: 'Walking Lunge', muscles: ['Leg'] },
  { name: 'Push Ups', muscles: ['Chest', 'Arms'] },
  { name: 'Pull Ups', muscles: ['Back', 'Arms'] },
  { name: 'Dumbbell Row', muscles: ['Back', 'Arms'] },
  { name: 'Incline Bench', muscles: ['Chest', 'Shoulders'] },
  { name: 'Hammer Curl', muscles: ['Arms'] },
  { name: 'Tricep Extension', muscles: ['Arms'] },
  { name: 'Concentration Curl', muscles: ['Arms'] },
  { name: 'Skull Crushers', muscles: ['Arms'] },
];

const muscleSet = new Set(muscleGroups);

export function getExercisesForDay(day: string, selectedMuscles: MuscleGroup[]): string[] {
  const defaults = workoutSchedule[day]?.exercises ?? [];
  if (!selectedMuscles.length) {
    return defaults;
  }

  const filtered = defaults.filter((exerciseName) => {
    const exercise = exerciseLibrary.find((item) => item.name === exerciseName);
    return exercise?.muscles.some((group) => selectedMuscles.includes(group));
  });

  return filtered.length ? filtered : defaults;
}

export function defaultExerciseForDay(day: string, selectedMuscles: MuscleGroup[] = []): PlanExercise {
  const options = getExercisesForDay(day, selectedMuscles);
  return {
    name: options[0] ?? '',
    sets: 3,
    reps: 10,
    weight: 0,
  };
}

export function buildPlanDays(split: SplitOption, selectedMuscles: MuscleGroup[] = []): PlanDay[] {
  return splitDaysMap[split].map((day) => ({
    day,
    exercises: [defaultExerciseForDay(day, selectedMuscles)],
  }));
}

export function serializeFocusMuscles(muscles: MuscleGroup[]): string {
  return muscles.join(',');
}

export function parseFocusMuscles(input?: string): MuscleGroup[] {
  if (!input) {
    return [];
  }

  return input
    .split(',')
    .map((value) => value.trim())
    .filter((value): value is MuscleGroup => muscleSet.has(value as MuscleGroup));
}
