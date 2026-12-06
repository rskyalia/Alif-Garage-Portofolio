import GarageExperience from "@/components/garage/garage-experience";

export const metadata = {
  title: "Alif's Garage",
};

/**
 * Halaman utama — portofolio interaktif bertema garasi (3D).
 * Versi scroll panjang sebelumnya tetap tersedia di /classic.
 */
export default function Home() {
  return <GarageExperience />;
}
