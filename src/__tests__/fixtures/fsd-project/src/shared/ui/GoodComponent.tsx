import { useState } from "react";

export const initialCount = 0;

export function GoodComponent() {
    const [count] = useState(initialCount);
    return <span>{count}</span>;
}
