// Enables Tailwind CSS, so classes like "bg-brand" become real CSS
const config = {
  plugins: { "@tailwindcss/postcss": {} },
};

// Expose the configuration to Next.js
export default config;
