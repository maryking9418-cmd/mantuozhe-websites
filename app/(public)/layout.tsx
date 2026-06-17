import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { DataUpdateWatcher } from '@/components/DataUpdateWatcher';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <DataUpdateWatcher />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
