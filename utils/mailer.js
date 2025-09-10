const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false, // pakai TLS STARTTLS, bukan SSL langsung
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  },
  tls: {
    rejectUnauthorized: false // jaga2 kalau ada SSL error
  }
});

const sendEmail = async (to, subject, content, isHtml = false) => {
  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to,
      subject,
      [isHtml ? 'html' : 'text']: content
    });
    console.log('Email terkirim:', info.response);
    return info;
  } catch (err) {
    console.error('Gagal kirim email:', err);
    throw err;
  }
};

module.exports.sendEmail = sendEmail;
