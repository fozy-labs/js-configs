import { useEffect, useState } from "react";

export function BadComponent({ name }: { name: string }) {
    useEffect(() => {
        document.title = name;
    }, []);

    if (name) useState(0);

    return <span>{name}</span>;
}

export function formatName(name: string) {
    return name.trim();
}
