import amql from "amqplib";

let channel: amql.Channel | null = null;
let rabbitReady = false;

export const connectRabbitMQ = async () => {
  try {
    const connection = await amql.connect({
      protocol: "amqp",
      hostname: process.env.Rabbitmq_Host,
      port: 5672,
      username: process.env.Rabbitmq_Username,
      password: process.env.Rabbitmq_Password,
    });

    channel = await connection.createChannel();
    rabbitReady = true;

    connection.on("error", (err) => {
      console.log("RabbitMQ connection error:", err.message);
      rabbitReady = false;
      channel = null;
    });

    connection.on("close", () => {
      console.log("RabbitMQ connection closed");
      rabbitReady = false;
      channel = null;
    });

    console.log("✅ Connected to RabbitMQ");
  } catch (error: any) {
    console.log("⚠️  RabbitMQ unavailable – will use direct email instead:", error?.message || error);
    rabbitReady = false;
  }
};

export const isRabbitMQReady = () => rabbitReady;

export const publishToQueue = async (queueName: string, message: any): Promise<boolean> => {
  if (!channel || !rabbitReady) {
    return false;
  }

  try {
    await channel.assertQueue(queueName, { durable: true });
    channel.sendToQueue(queueName, Buffer.from(JSON.stringify(message)), {
      persistent: true,
    });
    return true;
  } catch (err: any) {
    console.log("Failed to publish to queue:", err?.message);
    return false;
  }
};
