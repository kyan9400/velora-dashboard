import "@fontsource-variable/manrope";
import "./globals.css";
export const metadata = {
  title: "Velora | Sales workspace",
  description: "Track deals, revenue goals and follow-ups in your browser.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
