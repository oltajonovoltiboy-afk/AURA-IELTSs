import { useState, useCallback } from 'react';

export const EXAM_STATES = {
  LANDING: 'LANDING',
  CALIBRATION: 'CALIBRATION',
  MIC_CHECK: 'MIC_CHECK',
  PREP_TIMER: 'PREP_TIMER',
  LISTENING: 'LISTENING',
  ANALYZING: 'ANALYZING',
  SPEAKING: 'SPEAKING',
  DIAGNOSTIC_REPORT: 'DIAGNOSTIC_REPORT',
};

export function useIeltsStateMachine(initialState = EXAM_STATES.LANDING) {
  const [examState, setExamState] = useState(initialState);
  const [history, setHistory] = useState([initialState]);

  const transitionTo = useCallback((nextState) => {
    setExamState((prev) => {
      if (prev === nextState) return prev;
      setHistory((h) => [...h, nextState]);
      return nextState;
    });
  }, []);

  const resetMachine = useCallback(() => {
    setExamState(EXAM_STATES.LANDING);
    setHistory([EXAM_STATES.LANDING]);
  }, []);

  return {
    examState,
    history,
    transitionTo,
    resetMachine,
  };
}
