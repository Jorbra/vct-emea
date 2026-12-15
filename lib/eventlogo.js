// The official logo of each event of the site (public/brand/events, from Liquipedia's tournament pages): an open Qualifier
// has its region's. These are the versions for dark grounds: the information card's band is dark red in both themes. Pure.
const FILE = {
  q1: "europe", q2: "europe", playoffs: "europe",
  trq1: "turkiye", trq2: "turkiye", tr: "turkiye",
  meq1: "mena", meq2: "mena", naq1: "mena", naq2: "mena", mena: "mena",
  kickoff: "kickoff", gc: "gc",
};

/** The address of an event's logo; the Kickoff's for an event without one. */
export const eventLogo = (event) => `/brand/events/${Object.hasOwn(FILE, event) ? FILE[event] : "kickoff"}.png`;
