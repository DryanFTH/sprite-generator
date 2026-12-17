import { useLayoutEffect, useState } from 'react';

import { SpriteWorkspace } from './components/SpriteWorkspace';

function getInitialTheme() {
    const saved = window.localStorage.getItem('sprite-theme');

    if (saved === 'dark' || saved === 'light') return saved === 'dark';

    return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export default function App() {
    const [dark, setDark] = useState(getInitialTheme);

    useLayoutEffect(() => {
        document.documentElement.classList.toggle('dark', dark);
    }, [dark]);

    function toggleTheme() {
        const next = !dark;

        setDark(next);
        window.localStorage.setItem('sprite-theme', next ? 'dark' : 'light');
    }

    return <SpriteWorkspace dark={dark} onToggleTheme={toggleTheme} />;
}
