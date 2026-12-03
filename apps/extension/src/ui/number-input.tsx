import { useEffect, useState } from "react";
import { RiAddLine, RiSubtractLine } from "@remixicon/react";
import { cn } from "@/ui/cn";
import { InputGroup, InputGroupInput } from "@/ui/input-group";

type NumberInputProps = {
  value: number;
  onChange: (value: number) => void;
  decreaseLabel: string;
  increaseLabel: string;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  "aria-label"?: string;
};

const BUTTON_CLASS =
  "flex w-9 shrink-0 items-center justify-center text-muted transition-colors hover:bg-hover hover:text-ink disabled:pointer-events-none disabled:opacity-40";

const decimalsOf = (step: number): number => (String(step).split(".")[1] ?? "").length;

export const NumberInput =
  ({ value, onChange, decreaseLabel, increaseLabel, min = -Infinity, max = Infinity, step = 1, placeholder, ...props }: NumberInputProps) => {
    const [text, setText] = useState(String(value));

    useEffect(() => {
      setText((current) => (Number(current) === value ? current : String(value)));
    }, [value]);

    const move = (direction: 1 | -1) => {
      const next = Math.min(max, Math.max(min, Number((value + direction * step).toFixed(decimalsOf(step)))));
      setText(String(next));
      onChange(next);
    };

    return (
      <InputGroup>
        <button
          type="button"
          aria-label={decreaseLabel}
          title={decreaseLabel}
          disabled={value <= min}
          onClick={() => move(-1)}
          className={cn(BUTTON_CLASS, "border-r border-line")}
        >
          <RiSubtractLine className="size-4" />
        </button>
        <InputGroupInput
          {...props}
          inputMode="decimal"
          value={text}
          placeholder={placeholder}
          className="text-center tabular-nums"
          onChange={(event) => {
            setText(event.target.value);

            if (event.target.value.trim() !== "" && Number.isFinite(Number(event.target.value))) onChange(Number(event.target.value));
          }}
        />
        <button
          type="button"
          aria-label={increaseLabel}
          title={increaseLabel}
          disabled={value >= max}
          onClick={() => move(1)}
          className={cn(BUTTON_CLASS, "border-l border-line")}
        >
          <RiAddLine className="size-4" />
        </button>
      </InputGroup>
    );
  };