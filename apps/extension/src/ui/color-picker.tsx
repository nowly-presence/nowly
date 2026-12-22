import { useEffect, useRef, useState, type PointerEvent } from "react";
import { RiDropperLine } from "@remixicon/react";
import { cn } from "@/ui/cn";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/ui/input-group";

type Hsv = {
  h: number;
  s: number;
  v: number;
};

type ColorPickerProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label: string;
  hueLabel: string;
  pickLabel: string;
};

type EyeDropperConstructor = new () => {
  open: () => Promise<{
    sRGBHex: string;
  }>;
};

const eyeDropperConstructor = (): EyeDropperConstructor | null => {
  if (typeof window === "undefined") return null;

  const ctor = (
    window as Window & {
      EyeDropper?: EyeDropperConstructor;
    }
  ).EyeDropper;
  return typeof ctor === "function" ? ctor : null;
};

const HEX = /^#[0-9a-fA-F]{6}$/;
const HUE_MAX = 360;
const HUE_SECTOR = 60;
const BYTE_MAX = 255;
const AREA_FALLBACK: Hsv = {
  h: 200,
  s: 1,
  v: 1
};

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

const hexToHsv = (hex: string): Hsv => {
  const red = parseInt(hex.slice(1, 3), 16) / BYTE_MAX;
  const green = parseInt(hex.slice(3, 5), 16) / BYTE_MAX;
  const blue = parseInt(hex.slice(5, 7), 16) / BYTE_MAX;
  const max = Math.max(red, green, blue);
  const delta = max - Math.min(red, green, blue);
  let hue = 0;

  if (delta > 0) {
    if (max === red) hue = ((green - blue) / delta) % 6;
    else if (max === green) hue = (blue - red) / delta + 2;
    else hue = (red - green) / delta + 4;
  }

  return {
    h: (hue * HUE_SECTOR + HUE_MAX) % HUE_MAX,
    s: max === 0 ? 0 : delta / max,
    v: max
  };
};

const hsvToHex = ({ h, s, v }: Hsv): string => {
  const channel = (offset: number): string => {
    const k = (offset + h / HUE_SECTOR) % 6;
    const value = v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    return Math.round(value * BYTE_MAX)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`;
};

const useDrag = (onMove: (x: number, y: number) => void) => {
  const ref = useRef<HTMLDivElement>(null);
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();

    if (rect) onMove(clamp((event.clientX - rect.left) / rect.width), clamp((event.clientY - rect.top) / rect.height));
  };
  return {
    ref,
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      move(event);
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event);
    }
  };
};

export const ColorPicker = ({ value, onChange, placeholder, label, hueLabel, pickLabel }: ColorPickerProps) => {
  const [hsv, setHsv] = useState<Hsv>(HEX.test(value) ? hexToHsv(value) : AREA_FALLBACK);
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const [supportsPicker] = useState(() => eyeDropperConstructor() !== null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (HEX.test(value) && hsvToHex(hsv).toLowerCase() !== value.toLowerCase()) setHsv(hexToHsv(value));
  }, [value]);

  useEffect(() => {
    if (!open) return;

    const close = (event: Event) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", close, true);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close, true);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const apply = (next: Hsv) => {
    setHsv(next);
    onChange(hsvToHex(next));
  };
  const area = useDrag((x, y) =>
    apply({
      ...hsv,
      s: x,
      v: 1 - y
    })
  );
  const hue = useDrag((x) =>
    apply({
      ...hsv,
      h: Math.min(HUE_MAX - 1, x * HUE_MAX)
    })
  );
  const current = HEX.test(value) ? value : hsvToHex(hsv);

  const pickFromScreen = async () => {
    const EyeDropper = eyeDropperConstructor();

    if (!EyeDropper) return;

    setPicking(true);

    try {
      const result = await new EyeDropper().open();

      if (HEX.test(result.sRGBHex)) onChange(result.sRGBHex.toLowerCase());
    } catch {
      setPicking(false);
      return;
    }

    setPicking(false);
  };

  return (
    <div ref={root} className="relative">
      <InputGroup>
        <InputGroupAddon className="pr-0">
          <button
            type="button"
            aria-label={label}
            aria-expanded={open}
            onClick={() => setOpen((state) => !state)}
            className={cn(
              "size-5 shrink-0 cursor-pointer rounded-full border transition-colors",
              open ? "border-primary" : "border-line-strong hover:border-primary"
            )}
            style={{ backgroundColor: current }}
          />
        </InputGroupAddon>
        <InputGroupInput
          aria-label={label}
          value={value}
          onChange={(event) => onChange(event.target.value.trim())}
          placeholder={placeholder}
          spellCheck={false}
          maxLength={7}
        />
        {supportsPicker && (
          <InputGroupButton label={pickLabel} onClick={pickFromScreen} disabled={picking}>
            <RiDropperLine className="size-4" />
          </InputGroupButton>
        )}
      </InputGroup>
      {open && (
        <div className="absolute top-full left-0 z-30 mt-2 flex w-64 max-w-full flex-col gap-3 rounded-lg border border-line bg-surface p-3 shadow-lg">
          <div
            {...area}
            role="presentation"
            className="relative h-36 w-full cursor-crosshair touch-none rounded-md border border-line"
            style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsv.h} 100% 50%))` }}
          >
            <span
              aria-hidden
              className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-sm"
              style={{
                left: `${hsv.s * 100}%`,
                top: `${(1 - hsv.v) * 100}%`,
                backgroundColor: current
              }}
            />
          </div>
          <div
            {...hue}
            role="presentation"
            aria-label={hueLabel}
            className="relative h-3 w-full cursor-pointer touch-none rounded-full"
            style={{ background: "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)" }}
          >
            <span
              aria-hidden
              className="pointer-events-none absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-sm"
              style={{
                left: `${(hsv.h / HUE_MAX) * 100}%`,
                backgroundColor: `hsl(${hsv.h} 100% 50%)`
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};