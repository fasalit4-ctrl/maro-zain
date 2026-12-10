import { DishScrollCanvas } from '@/components/DishScrollCanvas';
import { Footer } from '@/components/Footer';
import { InfoSection } from '@/components/InfoSection';
import { MenuSection } from '@/components/MenuSection';
import { Navbar } from '@/components/Navbar';
import { OrderDrawerLazy } from '@/components/OrderDrawerLazy';
import { OrderSummaryBar } from '@/components/OrderSummaryBar';

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main id="top">
        <DishScrollCanvas />
        <MenuSection />
        <InfoSection />
      </main>
      <Footer />
      <OrderSummaryBar />
      <OrderDrawerLazy />
    </>
  );
}
