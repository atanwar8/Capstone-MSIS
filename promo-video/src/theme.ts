// The promo borrows the client deck's look (warm paper, near-black ink, one
// red accent, Public Sans) and shows the Ripple app itself in its own dark theme.
import { loadFont } from "@remotion/google-fonts/PublicSans";

export const { fontFamily: SANS } = loadFont("normal", {
  weights: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
});

export const C = {
  paper: "#F7F6F4",
  paperDeep: "#EFEDE9",
  ink: "#1F1D1C",
  grey: "#7A746E",
  line: "#E3E1DC",
  red: "#C8102E",
  card: "#FFFFFF",
  field: "#111111", // the app's input background, used to clear a field before "typing"
};

// Every name, date and figure in the app is synthetic; the outro says so.
export const SYNTHETIC_NOTE = "All names, dates and figures are synthetic demo data.";
export const MUSIC_CREDIT = "Music: \u201cNothing Burns Like the Cold\u201d (intro), Snoh Aalegra ft. Vince Staples";
