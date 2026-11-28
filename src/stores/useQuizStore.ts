import { create } from 'zustand';

interface QuizState {
  isOpen: boolean;
  step: number;
  answers: {
    skinType: string;
    primaryConcern: string;
    finishPreference: string;
  };
  openQuiz: () => void;
  closeQuiz: () => void;
  setStep: (step: number) => void;
  setAnswer: (key: 'skinType' | 'primaryConcern' | 'finishPreference', value: string) => void;
  resetQuiz: () => void;
}

export const useQuizStore = create<QuizState>((set) => ({
  isOpen: false,
  step: 1,
  answers: {
    skinType: '',
    primaryConcern: '',
    finishPreference: '',
  },
  openQuiz: () => set({ isOpen: true, step: 1 }),
  closeQuiz: () => set({ isOpen: false }),
  setStep: (step) => set({ step }),
  setAnswer: (key, value) =>
    set((state) => ({
      answers: { ...state.answers, [key]: value },
    })),
  resetQuiz: () =>
    set({
      step: 1,
      answers: { skinType: '', primaryConcern: '', finishPreference: '' },
    }),
}));
