export const alumni = [
  { name: "Meera Iyer", course: "Web Development", company: "Infosys", role: "Frontend Developer" },
  { name: "Devansh Rao", course: "Data Science", company: "TCS", role: "Data Analyst" },
  { name: "Kavya Shah", course: "Digital Marketing", company: "Zomato", role: "Marketing Associate" },
  { name: "Arjun Mehta", course: "React JS", company: "Wipro", role: "React Developer" },
  { name: "Pooja Nair", course: "Graphic Design", company: "Freelance", role: "Brand Designer" },
  { name: "Vivaan Gupta", course: "Java Programming", company: "Accenture", role: "Software Engineer" },
];

// Extra data used on Course Cards and Course Detail pages
export const seatsLeft = {};

export const emiFor = (feesString) => {
  const numeric = parseInt(feesString.replace(/[^\d]/g, ""), 10);
  const emi = Math.round(numeric / 6 / 100) * 100; // rough 6-month EMI, rounded
  return `₹${emi.toLocaleString()}/mo`;
};

export const accreditations = [
  "ISO 9001:2015 Certified",
  "MSME Registered",
  "Govt. Recognized Institute",
  "Certified Instructors",
];
