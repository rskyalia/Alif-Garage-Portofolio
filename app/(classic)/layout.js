import SmoothScroll    from "@/components/providers/smooth-scroll";
import ScrollProgress  from "@/components/ui/scroll-progress";
import GlobalAtmosphere from "@/components/background/global-atmosphere";

/**
 * Layout untuk situs klasik (/classic dan /projects/[slug]).
 * Efek atmosfer, scroll progress, dan Lenis smooth-scroll hanya dibutuhkan
 * oleh halaman scroll panjang — halaman utama (garasi 3D) tidak memakainya.
 */
export default function ClassicLayout({ children }) {
  return (
    <>
      <GlobalAtmosphere />
      <ScrollProgress />
      <SmoothScroll>{children}</SmoothScroll>
    </>
  );
}
