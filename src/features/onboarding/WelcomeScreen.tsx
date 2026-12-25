"use client";

import { playClick } from "@/utils/click-sound";
import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getOnboardingQuestions, type OnboardingAnswers } from "./questions";

// Long enough to see the choice marked and the progress fill. It also absorbs a
// double click, which would otherwise answer the next question too.
const NEXT_QUESTION_MS = 260;

type WelcomeScreenProps = {
  onFinish: (answers: OnboardingAnswers) => void;
};

export function WelcomeScreen({ onFinish }: WelcomeScreenProps) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Partial<OnboardingAnswers>>({});
  const [isAnswered, setIsAnswered] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const shownIndexRef = useRef(0);
  const timerRef = useRef<number | undefined>(undefined);

  const questions = getOnboardingQuestions(answers);
  const total = questions.length;
  const { key: questionKey, title, options } = questions[index];
  const completed = isAnswered ? index + 1 : index;

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  useEffect(() => {
    if (shownIndexRef.current === index) return;
    shownIndexRef.current = index;
    titleRef.current?.focus({ preventScroll: true });
  }, [index]);

  const answer = (value: string) => {
    if (isAnswered) return;
    playClick();
    const next = { ...answers, [questionKey]: value };
    setAnswers(next);
    setIsAnswered(true);

    timerRef.current = window.setTimeout(() => {
      if (index === total - 1) {
        onFinish(next as OnboardingAnswers);
        return;
      }
      setIsAnswered(false);
      setIndex(index + 1);
    }, NEXT_QUESTION_MS);
  };

  return (
    <div
      className="onboarding-welcome"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="onboarding-waves" aria-hidden="true" />

      <div className="onboarding-content m-auto w-full px-4 pb-[12vh] pt-8">
        <div
          role="progressbar"
          aria-label="Progresso"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={completed}
          className="mx-auto flex w-36 gap-1.5"
        >
          {questions.map((_, position) => (
            <span
              key={position}
              data-done={position < completed}
              className="onboarding-progress"
            />
          ))}
        </div>

        <div key={index} className="onboarding-question">
          <div className="mt-6 flex min-h-16 items-center justify-center min-[640px]:min-h-12">
            <h2
              ref={titleRef}
              id="onboarding-title"
              tabIndex={-1}
              className="text-balance text-center text-2xl font-semibold tracking-tight text-strong outline-none min-[640px]:text-[1.875rem]"
            >
              {title}
            </h2>
          </div>

          <div
            className="mt-6 grid justify-center gap-3"
            style={{
              gridTemplateColumns: `repeat(${options.length}, minmax(0, 11.375rem))`,
            }}
          >
            {options.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={answers[questionKey] === value}
                onClick={() => answer(value)}
                className="onboarding-choice flex h-28 flex-col items-center gap-3 rounded-2xl px-2 pt-7 text-center text-sm font-medium leading-5 text-strong"
              >
                <Icon
                  size={22}
                  strokeWidth={1.75}
                  aria-hidden="true"
                  className="shrink-0"
                />
                <span className="text-balance">{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex justify-center">
          <button
            type="button"
            disabled={isAnswered}
            onClick={() => {
              playClick();
              setIndex(index - 1);
            }}
            className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-muted transition-colors hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
              index === 0 ? "invisible" : ""
            }`}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Voltar
          </button>
        </div>
      </div>
    </div>
  );
}
