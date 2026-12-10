import { useState, useEffect } from 'react';
import { BsSun, BsMoon } from 'react-icons/bs';

function ThemeSwitcher() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  return (
    <div className="d-flex align-items-center gap-2 ms-3">
      <BsSun
        size={18}
        style={{
          cursor: 'pointer',
          color: theme === 'light' ? '#e9b88b' : '#fafafa',
          transition: 'color 0.2s'
        }}
        onClick={() => setTheme('light')}
        title="Светлая тема"
      />
      <BsMoon
        size={16}
        style={{
          cursor: 'pointer',
          color: theme === 'dark' ? '#e9b88b' : '#fafafa',
          transition: 'color 0.2s'
        }}
        onClick={() => setTheme('dark')}
        title="Тёмная тема"
      />
    </div>
  );
}

export default ThemeSwitcher;