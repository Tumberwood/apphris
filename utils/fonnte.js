// utils/fonnte.js
const FONNTE_API_URL = "https://api.fonnte.com/send";
const FONNTE_API_KEY = "EBLcVu1Ug3fPwaa4y!dq";

const sendWhatsapp = async (data = {}) => {
  try {
    if (!FONNTE_API_KEY) {
      throw new Error("FONNTE_API_KEY belum diset di .env");
    }

    const res = await fetch(FONNTE_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": FONNTE_API_KEY
      },
      body: JSON.stringify({
        target: data.target,
        message: data.message,
        url: data.url,
        filename: data.filename
      })
    });

    const result = await res.json();
    return { success: true, data: result };
  } catch (err) {
    return { success: false, error: err.message };
  }
};

module.exports = { sendWhatsapp };
