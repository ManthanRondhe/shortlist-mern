export function examplesForToday() {
  const examples = [
    ["Linear", "Product Designer", "Interview", "Remote", 1],
    ["Figma", "Design Engineer", "Applied", "San Francisco", 0],
    ["Stripe", "Frontend Engineer", "Applied", "New York", 3],
    ["Notion", "UX Designer", "Saved", "Remote", null],
    ["Vercel", "Web Engineer", "Offer", "Remote", 2],
    ["Arcade", "Product Designer", "Saved", "London", null],
    ["Dropbox", "UI Engineer", "Closed", "Seattle", null],
    ["Orbit", "Design Engineer", "Applied", "Boston", 5],
  ];
  return examples.map(([company, role, stage, location, days]) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return {
      company,
      role,
      stage,
      location,
      notes: "",
      followUp: days === null ? "" : date.toLocaleDateString("sv-SE"),
    };
  });
}
