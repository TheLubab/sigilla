import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import logo from '@/assets/images/logo.png';
import { network } from '@/config';

const AuthButton = dynamic(() => import('./AuthButton').then((mod) => mod.AuthButton), {
  ssr: false,
  loading: () => <button disabled>Loading...</button>,
});

export function AppNavbar() {
  return (
    <header className="z-10 bg-base-900 text-base-50 flex items-center justify-between px-4 py-2">
      <div className="flex items-center gap-1">
        <Link href="/" className="flex items-center gap-1 rounded-md transition-opacity hover:opacity-80">
          <Image
            alt="Sigilla Logo"
            src={logo}
            placeholder="blur"
            sizes="64px"
            className="object-contain h-5 w-5"
          />
          <div className="text-xl font-bold tracking-tight">Sigilla</div>
        </Link>
        <div className="text-xs bg-base-600 px-1 py-0.5 rounded-md">{network}</div>
      </div>
      <div className="flex items-center gap-2">
        <AuthButton />
      </div>
    </header>
  );
}
