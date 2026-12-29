import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Custom sizes must be registered, otherwise tailwind-merge reads `text-body-sm`
// as a color and drops it when a text color is also applied.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["h1", "h2", "h3", "h4", "body-lg", "body", "body-sm", "caption"],
      container: ["page"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
