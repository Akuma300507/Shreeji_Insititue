/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          red: "#B4131C",
          darkred: "#5F060A",
          lightred: "#FBE6E5",
          hover: "#921114",
        },
        surface: {
          white: "#FFFFFF",
          soft: "#F6F4F3",
          border: "#E6E2E0",
        },
        text: {
          heading: "#1B1414",
          body: "#514746",
          muted: "#8B8281",
        },
        status: {
          success: "#1B8249",
          gold: "#D3A425",
        },
      },
      fontFamily: {
        heading: ["Poppins", "sans-serif"],
        body: ["Inter", "sans-serif"],
      },
      borderRadius: {
        sm: "8px",
        md: "16px",
        lg: "24px",
        pill: "999px",
      },
      boxShadow: {
        card: "0 4px 16px rgba(27,20,20,0.06)",
        soft: "0 8px 24px rgba(180,19,28,0.08)",
        elevated: "0 16px 40px rgba(95,6,10,0.18)",
      },
      spacing: {
        18: "72px",
      },
    },
  },
  plugins: [],
};
