import './globals.css';

export const metadata = {
  title: 'SnapMark — AI Past Paper Grader',
  description: 'AI-assisted exam answer-sheet grading web app'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('snapmark_theme_v1')==='dark'){document.body.classList.add('dark');}}catch(e){}"
          }}
        />
        {children}
      </body>
    </html>
  );
}
