// app/ui/Nav.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';

const pages = [
  { name: 'Chat', path: '/ui/chat' },
  { name: 'Completion', path: '/ui/completion' },
  { name: 'Stream', path: '/ui/stream' },
  { name: 'Pokemons', path: '/ui/structured-array' },
  { name: 'Recipies gen.', path: '/ui/structured-data' },
  { name: 'Text mood', path: '/ui/structured-enum' },
  { name: 'Upload Imgs/PDFs', path: '/ui/multi-modal-chat' },
  { name: 'Imgs gen.', path: '/ui/generate-image' },
  { name: 'Audio 2 text', path: '/ui/transcribe-audio' },
  { name: 'Text 2 audio', path: '/ui/generate-speech' },
];

export default function Nav() {
  const pathname = usePathname();

  return (
    <nav className="bg-gray-800 p-4">
      <ul className="flex space-x-4">
        {pages.map(({ name, path }) => (
          <li key={path}>
            <Link
              href={path}
              className={clsx(
                'text-white px-3 py-2 rounded-md text-sm font-medium',
                pathname === path
                  ? 'bg-gray-900'
                  : 'hover:bg-gray-700 hover:text-white'
              )}
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
