import './globals.css';

export const metadata = {
  title: 'SnapMark — AI Past Paper Grader',
  description: 'AI-assisted exam answer-sheet grading web app'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
