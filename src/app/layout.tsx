import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Crab Designer Platform",
    template: "%s — Crab Designer Platform",
  },
  description:
    "Crab Designer Platform — The internal platform for projects, design work, team collaboration, notes, updates, research, decisions, and project tracking.",
  keywords: ["Crab Designer Platform", "Crab Inc", "design platform", "project management", "internal operating platform"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${inter.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#f6f6f6" />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141414" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem('crab_theme');
                  var theme = (stored === 'light' || stored === 'dark') ? stored
                    : (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
                  document.documentElement.setAttribute('data-theme', theme);
                } catch(e) {}
                // 1. Intercept console.error for browser extension hydration mismatches
                try {
                  var origErr = console.error;
                  console.error = function() {
                    var allArgs = '';
                    for (var i = 0; i < arguments.length; i++) {
                      var a = arguments[i];
                      allArgs += (typeof a === 'string' ? a : (a && a.message ? a.message : '')) + ' ';
                    }
                    if (
                      allArgs.indexOf('bis_skin_checked') !== -1 ||
                      allArgs.indexOf('bis_register') !== -1 ||
                      allArgs.indexOf('__processed_') !== -1
                    ) {
                      return;
                    }
                    return origErr.apply(console, arguments);
                  };
                } catch(e) {}

                // 2. Strip extension attributes via MutationObserver
                try {
                  var observer = new MutationObserver(function(mutations) {
                    for (var i = 0; i < mutations.length; i++) {
                      var m = mutations[i];
                      if (m.type === 'attributes') {
                        var name = m.attributeName;
                        if (name === 'bis_skin_checked' || name === 'bis_register' || (name && name.indexOf('__processed_') === 0)) {
                          m.target.removeAttribute(name);
                        }
                      }
                    }
                  });
                  if (document.documentElement) {
                    observer.observe(document.documentElement, {
                      attributes: true,
                      subtree: true,
                      attributeFilter: ['bis_skin_checked', 'bis_register']
                    });
                  }
                } catch(e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="h-full antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
