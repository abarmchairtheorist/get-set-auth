/** What a research run does, in order. The Preparing page and How it works both show these. */
export const RUN_STEPS = [
  {
    name: "Read pages",
    heading: "Finding and reading official pages",
    text: "We look for the provider’s pages about OAuth setup and approval, and read them.",
  },
  {
    name: "Check facts",
    heading: "Checking each fact against its source",
    text: "The AI compares each fact with the page it came from, and narrows or drops any that go too far.",
  },
  {
    name: "Fill gaps",
    heading: "Looking again for missing answers",
    text: "We go back through the saved pages for anything still unanswered.",
  },
  {
    name: "Write guide",
    heading: "Writing the guide",
    text: "The AI turns the checked facts into setup steps, approval notes and blockers.",
  },
  {
    name: "Final check",
    heading: "Checking the guide",
    text: "We check the guide against its sources before you see it.",
  },
];
