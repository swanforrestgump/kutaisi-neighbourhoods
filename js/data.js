const NEIGHBORHOODS = [
  {
    id: "gora",
    name: "გორა",
    lat: 42.27,
    lng: 42.688,
    color: "#e8a87c",
  },
  {
    id: "sapichkhia",
    name: "საფიჩხია",
    lat: 42.265,
    lng: 42.72,
    color: "#60a5fa",
  },
  { id: "nikea", name: "ნიკეა", lat: 42.248, lng: 42.698, color: "#f472b6" },
  {
    id: "chavchavadze",
    name: "ჭავჭავაძე",
    lat: 42.256,
    lng: 42.674,
    color: "#fbbf24",
  },
  { id: "center", name: "ცენტრი", lat: 42.268, lng: 42.702, color: "#f87171" },
  {
    id: "balakhvan",
    name: "ბალახვანი",
    lat: 42.26,
    lng: 42.71,
    color: "#2dd4bf",
  },
  {
    id: "mtsvane_kvavi",
    name: "მწვანე ყვავი",
    lat: 42.275,
    lng: 42.71,
    color: "#86efac",
  },
];

const CRITERIA = [
  { id: "parking", label: "პარკინგი", icon: "🅿️" },
  { id: "green", label: "მწვანე სივრცე", icon: "🌳" },
  { id: "pollution", label: "სისუფთავე", icon: "♻️" },
  { id: "transport", label: "ტრანსპორტი", icon: "🚌" },
  { id: "safety", label: "უსაფრთხოება", icon: "🛡️" },
  { id: "infrastructure", label: "ინფრასტრუქტურა", icon: "🏗️" },
];

async function apiGetAllReviews() {
  const res = await fetch("/api/reviews");
  return res.json();
}

async function apiGetNeighborhoodReviews(id) {
  const res = await fetch(`/api/reviews/${id}`);
  return res.json();
}

async function apiPostReview(data) {
  const res = await fetch("/api/reviews", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
}

async function apiGetAllStats() {
  const res = await fetch("/api/stats");
  return res.json();
}

async function apiGetNeighborhoodStats(id) {
  const res = await fetch(`/api/stats/${id}`);
  return res.json();
}

function getNeighborhood(id) {
  return NEIGHBORHOODS.find((n) => n.id === id);
}

function formatRating(val) {
  return parseFloat(val).toFixed(1);
}

function ratingColor(val) {
  if (val >= 4) return "var(--green)";
  if (val >= 2.5) return "var(--amber)";
  return "var(--red)";
}

const RATED_KEY = "kutaisi_rated_neighborhoods";

function getRatedList() {
  try {
    return JSON.parse(localStorage.getItem(RATED_KEY) || "[]");
  } catch {
    return [];
  }
}

function hasRated(neighborhoodId) {
  return getRatedList().includes(neighborhoodId);
}

function markRated(neighborhoodId) {
  const rated = getRatedList();
  if (!rated.includes(neighborhoodId)) {
    rated.push(neighborhoodId);
    localStorage.setItem(RATED_KEY, JSON.stringify(rated));
  }
}
