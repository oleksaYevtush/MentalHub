import { recordActivity } from "../account/activity";
import { create } from "zustand";
import { questions } from "../data/questions";

const useTestStore = create((set, get) => ({
  currentQuestion: 0,
  answers: [],
  completion: null,
  isFinished: false,

  setAnswer: (index, value) => {
    const answers = [...get().answers];
    answers[index] = value;
    set({ answers });
  },

  nextQuestion: () => {
    if (get().isFinished) return;
    const next = get().currentQuestion + 1;
    if (next >= questions.length) {
      void recordActivity("stress");
      set({
        currentQuestion: questions.length - 1,
        isFinished: true,
        completion: { source_id: crypto.randomUUID(), recorded_at: new Date().toISOString() },
      });
    } else {
      set({ currentQuestion: next });
    }
  },

  reset: () => set({ currentQuestion: 0, answers: [], completion: null, isFinished: false }),
}));

export default useTestStore;
