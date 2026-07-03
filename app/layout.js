import "./globals.css";

export const metadata = {
  title: "FightBase Import Manager",
  description: "CSV Import Tool für FightBase",
};

export default function RootLayout({ children }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
