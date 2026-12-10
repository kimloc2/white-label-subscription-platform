// Slår Tailwind CSS til, så klasser som "bg-brand" bliver til rigtig CSS
const config = {
  plugins: { "@tailwindcss/postcss": {} },
};

// Gør konfigurationen synlig for Next.js
export default config;
