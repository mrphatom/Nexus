export function calculateProgress(totalTasks: number, completedTasks: number) {
  if (totalTasks <= 0) return 0;
  return Math.round((completedTasks / totalTasks) * 100);
}

export function calculateSectionProgress(taskCount: number, completedCount: number) {
  return calculateProgress(taskCount, completedCount);
}
