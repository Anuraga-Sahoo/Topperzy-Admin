import "./globals.css"; 
import LayoutClient from "./layout-client";

export const metadata = {
  title: "Topperzy Admin Panel",
  description: "Secure, responsive administrator dashboard to manage students, leaderboard, mock results, and image uploads for Topperzy.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark">
      <body>
        <LayoutClient>{children}</LayoutClient>
      </body>
    </html>
  );
}


