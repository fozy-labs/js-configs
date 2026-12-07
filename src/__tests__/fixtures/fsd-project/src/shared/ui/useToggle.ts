import { useState } from "react";

export function useToggle(enabled: boolean) {
    if (enabled) useState(false);
}
