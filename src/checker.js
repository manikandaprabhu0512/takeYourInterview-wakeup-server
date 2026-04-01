import axios from "axios";

export async function isASGOnline() {
  try {
    const baseUrl = process.env.INTERVIEW_AWS_URL?.replace(/\/$/, "");
    const response = await axios.get(`${baseUrl}/api/health`, {
      timeout: 4000,
    });
    return response.status === 200;
  } catch {
    return false;
  }
}
