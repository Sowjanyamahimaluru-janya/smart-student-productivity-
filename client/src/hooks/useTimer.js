import { useState, useEffect, useRef } from 'react';

export const useTimer = (initialMinutes = 25, onComplete = null) => {
  const [mode, setMode] = useState('pomodoro'); // 'pomodoro' | 'short_break' | 'long_break' | 'stopwatch'
  const [secondsLeft, setSecondsLeft] = useState(initialMinutes * 60);
  const [isActive, setIsActive] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0); // for stopwatch
  const timerRef = useRef(null);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const POMODORO_TIMES = {
    pomodoro: 25 * 60,
    short_break: 5 * 60,
    long_break: 15 * 60,
  };

  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        if (mode === 'stopwatch') {
          setElapsedSeconds(prev => prev + 1);
        } else {
          setSecondsLeft(prev => {
            if (prev <= 1) {
              clearInterval(timerRef.current);
              setIsActive(false);
              if (onCompleteRef.current) onCompleteRef.current(mode);
              return 0;
            }
            return prev - 1;
          });
        }
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }

    return () => clearInterval(timerRef.current);
  }, [isActive, mode]);

  const start = () => setIsActive(true);
  const pause = () => setIsActive(false);

  const reset = () => {
    setIsActive(false);
    if (mode === 'stopwatch') {
      setElapsedSeconds(0);
    } else {
      setSecondsLeft(POMODORO_TIMES[mode] || 25 * 60);
    }
  };

  const changeMode = (newMode) => {
    setIsActive(false);
    setMode(newMode);
    if (newMode === 'stopwatch') {
      setElapsedSeconds(0);
    } else {
      setSecondsLeft(POMODORO_TIMES[newMode] || 25 * 60);
    }
  };

  const formatTime = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const displayTime = mode === 'stopwatch' ? formatTime(elapsedSeconds) : formatTime(secondsLeft);
  const totalSessionSeconds = mode === 'stopwatch' ? elapsedSeconds : (POMODORO_TIMES[mode] - secondsLeft);

  return {
    mode,
    isActive,
    displayTime,
    secondsLeft,
    elapsedSeconds,
    totalSessionSeconds,
    start,
    pause,
    reset,
    changeMode
  };
};
