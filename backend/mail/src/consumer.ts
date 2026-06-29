import amqp from "amqplib";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

const MAX_RETRIES = 5;
const INITIAL_RETRY_DELAY_MS = 3000;

const sendMail = async (to: string, subject: string, body: string) => {
  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: process.env.USER,
      pass: process.env.PASSWORD,
    },
  });

  await transporter.sendMail({
    from: `"Chat App" <${process.env.USER}>`,
    to,
    subject,
    text: body,
  });
};

export const startSendOtpConsumer = async (attempt = 1): Promise<void> => {
  try {
    const connection = await amqp.connect({
      protocol: "amqp",
      hostname: process.env.Rabbitmq_Host,
      port: 5672,
      username: process.env.Rabbitmq_Username,
      password: process.env.Rabbitmq_Password,
    });

    connection.on("error", (err) => {
      console.log("RabbitMQ connection error:", err.message);
    });

    connection.on("close", () => {
      console.log("RabbitMQ connection closed – retrying in 10s...");
      setTimeout(() => startSendOtpConsumer(1), 10000);
    });

    const channel = await connection.createChannel();
    const queueName = "send-otp";
    await channel.assertQueue(queueName, { durable: true });

    console.log("✅ Mail Service consumer started, listening for OTP emails");

    channel.consume(queueName, async (msg) => {
      if (msg) {
        try {
          const { to, subject, body } = JSON.parse(msg.content.toString());
          await sendMail(to, subject, body);
          console.log(`📧 OTP mail sent to ${to}`);
          channel.ack(msg);
        } catch (error) {
          console.log("Failed to send OTP email:", error);
          channel.nack(msg, false, false); // discard bad messages
        }
      }
    });
  } catch (error: any) {
    console.log(`⚠️  RabbitMQ consumer attempt ${attempt}/${MAX_RETRIES} failed:`, error?.message || error);

    if (attempt < MAX_RETRIES) {
      const delay = INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt - 1);
      console.log(`Retrying mail consumer in ${delay / 1000}s...`);
      setTimeout(() => startSendOtpConsumer(attempt + 1), delay);
    } else {
      console.log("⚠️  Mail consumer gave up. OTPs will be sent directly from user service.");
    }
  }
};
