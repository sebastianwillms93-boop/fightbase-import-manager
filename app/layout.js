import "./globals.css";

export const metadata = {
  title: "FightBase Import Manager",
  description: "Kostenloser CSV Import Manager für FightBase"
};

export default function RootLayout({ children }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
