export function scoreKnowledgeCheck(correctAnswers: number[], submittedAnswers: number[]) {
  if (correctAnswers.length === 0 || correctAnswers.length !== submittedAnswers.length) return 0;
  const correct = correctAnswers.filter((answer, index) => answer === submittedAnswers[index]).length;
  return Math.round((correct / correctAnswers.length) * 100);
}
