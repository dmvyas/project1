// Central API base for Suraksha MERN backend
export const url = "http://localhost:5000/api";
export const API_BASE_URL = url;

// Backward-compatible default export for existing imports
const Constants = Object.freeze({ url, API_BASE_URL });
export default Constants;
