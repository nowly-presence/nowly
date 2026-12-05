"use client";

import { createContext, useContext, useRef, useMemo } from "react";
import type { FC, ReactNode } from "react";
import { Avatar, AvatarFallback, cn } from "@nowly/ui";

type StepProps = {
  title: string;
  description?: string;
  children?: ReactNode;
  className?: string;
};

type StepsProps = {
  children: ReactNode;
  className?: string;
};

const StepsContext = createContext<{
  getStepNumber: () => number;
} | null>(null);

export const Steps: FC<StepsProps> = ({ children, className }) => {
  const stepCountRef = useRef(0);
  stepCountRef.current = 0;

  const contextValue = useMemo(() => ({
    getStepNumber: () => {
      stepCountRef.current += 1;
      return stepCountRef.current;
    }
  }), []);

  return (
    <StepsContext.Provider value={contextValue}>
      <div className={cn("relative my-6 flex flex-col gap-8", className)}>{children}</div>
    </StepsContext.Provider>
  );
};

export const Step: FC<StepProps> = ({ title, description, children, className }) => {
  const context = useContext(StepsContext);
  const stepNumberRef = useRef<number | null>(null);

  if (stepNumberRef.current === null) {
    stepNumberRef.current = context?.getStepNumber() ?? 1;
  }

  const stepNumber = stepNumberRef.current;

  return (
    <div className={cn("group/step relative", className)}>
      <div className="flex flex-col gap-0 sm:hidden">
        <div className="flex items-center gap-3">
          <Avatar className="size-8 shrink-0">
            <AvatarFallback className="text-sm">{stepNumber}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <h3 className="leading-tight font-semibold">{title}</h3>
          </div>
        </div>
        {description && <p className="text-muted-foreground pl-11 text-sm">{description}</p>}
        {children && <div className="w-full overflow-x-auto pt-4">{children}</div>}
      </div>

      <div className="hidden gap-4 sm:flex">
        <div className="flex shrink-0 flex-col items-center">
          <Avatar className="size-8 bg-accent/10 ring-1 ring-accent/30">
            <AvatarFallback className="bg-transparent text-sm font-medium text-accent">{stepNumber}</AvatarFallback>
          </Avatar>
          <span className="mt-2 w-px flex-1 bg-border group-last/step:hidden" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div>
            <h3 className="text-base font-medium">{title}</h3>
            {description && <p className="text-muted-foreground text-sm">{description}</p>}
          </div>
          {children && <div className="w-full overflow-x-auto">{children}</div>}
        </div>
      </div>
    </div>
  );
};